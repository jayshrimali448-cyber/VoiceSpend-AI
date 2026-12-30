import dotenv from 'dotenv';
dotenv.config();

import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import {
  PLAN_AMOUNT_INR,
  activateVerifiedSubscription,
  addExpense,
  computeAccessState,
  createSession,
  createUser,
  deleteExpense,
  deleteSession,
  findUserByEmail,
  findUserByRazorpaySubId,
  getMonthlySummary,
  getUserBySessionToken,
  listExpenses,
  listPayments,
  markSubscriptionCancelled,
  markSubscriptionHalted,
  setPendingRazorpaySubscription,
  toPublicUser,
  updateUserSettings,
  verifyPassword,
} from './server/db.ts';
import { parseMultilingualVoiceCommand, runExpenseChat } from './server/gemini.ts';
import {
  cancelRazorpaySubscription,
  createRazorpaySubscription,
  fetchRazorpayPayment,
  getRazorpayConfigStatus,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from './server/razorpay.ts';
import type { UserRecord } from './server/types.ts';

interface AuthRequest extends Request {
  user?: UserRecord;
  sessionToken?: string;
}

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const app = express();
app.set('trust proxy', 1);

// Basic security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Razorpay webhook MUST receive raw body BEFORE express.json()
app.post(
  '/api/subscription/webhook',
  express.raw({ type: 'application/json', limit: '256kb' }),
  async (req: Request, res: Response) => {
    try {
      const signature = String(req.headers['x-razorpay-signature'] || '');
      const rawBody = req.body as Buffer;
      if (!Buffer.isBuffer(rawBody) || !verifyRazorpayWebhookSignature(rawBody, signature)) {
        res.status(400).json({ error: 'Invalid webhook signature' });
        return;
      }

      const event = JSON.parse(rawBody.toString('utf8')) as {
        event?: string;
        payload?: {
          subscription?: { entity?: { id?: string; current_end?: number; status?: string } };
          payment?: { entity?: { id?: string; amount?: number; currency?: string; method?: string } };
        };
      };

      const subEntity = event.payload?.subscription?.entity;
      const payEntity = event.payload?.payment?.entity;
      const subId = subEntity?.id;
      if (!subId) {
        res.json({ received: true });
        return;
      }

      const user = findUserByRazorpaySubId(subId);
      if (!user) {
        res.json({ received: true });
        return;
      }

      if (event.event === 'subscription.charged' && payEntity?.id) {
        await activateVerifiedSubscription({
          userId: user.id,
          razorpayPaymentId: payEntity.id,
          razorpaySubscriptionId: subId,
          method: payEntity.method || 'UPI / Razorpay',
          periodEndMs: subEntity?.current_end ? subEntity.current_end * 1000 : undefined,
          amount: payEntity.amount ? Math.round(payEntity.amount / 100) : PLAN_AMOUNT_INR,
          currency: payEntity.currency || 'INR',
        });
      } else if (event.event === 'subscription.cancelled') {
        await markSubscriptionCancelled(user.id);
      } else if (event.event === 'subscription.halted') {
        await markSubscriptionHalted(user.id);
      }

      res.json({ received: true });
    } catch (err) {
      console.error('Webhook processing error:', err);
      res.status(500).json({ error: 'Webhook handler error' });
    }
  }
);

app.use(express.json({ limit: '1mb' }));

// Simple per-IP in-memory rate limiter for auth routes
const authAttempts = new Map<string, { count: number; resetAt: number }>();
function authRateLimit(req: Request, res: Response, next: NextFunction) {
  const ip = req.ip || 'unknown';
  const now = Date.now();
  const entry = authAttempts.get(ip);
  if (!entry || entry.resetAt < now) {
    authAttempts.set(ip, { count: 1, resetAt: now + 60_000 });
    next();
    return;
  }
  if (entry.count >= 25) {
    res.status(429).json({ error: 'TOO_MANY_REQUESTS' });
    return;
  }
  entry.count += 1;
  next();
}

function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    res.status(401).json({ error: 'UNAUTHORIZED' });
    return;
  }
  const token = match[1].trim();
  const user = getUserBySessionToken(token);
  if (!user) {
    res.status(401).json({ error: 'UNAUTHORIZED' });
    return;
  }
  req.user = user;
  req.sessionToken = token;
  next();
}

function requireActiveAccess(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    res.status(401).json({ error: 'UNAUTHORIZED' });
    return;
  }
  const access = computeAccessState(req.user);
  if (!access.hasAccess) {
    res.status(402).json({
      error: 'SUBSCRIPTION_REQUIRED',
      access,
    });
    return;
  }
  next();
}

// Validation schemas
const languageSchema = z.enum(['en', 'mr', 'hi']);
const categorySchema = z.enum([
  'food',
  'transport',
  'groceries',
  'bills',
  'shopping',
  'health',
  'entertainment',
  'education',
  'other',
]);

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(160),
  password: z.string().min(6).max(128),
  language: languageSchema.optional().default('en'),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(1).max(128),
});

const settingsSchema = z.object({
  language: languageSchema.optional(),
  monthlyBudget: z.number().finite().min(0).max(10_000_000).optional(),
  name: z.string().trim().min(2).max(80).optional(),
});

const createExpenseSchema = z.object({
  amount: z.number().finite().positive().max(10_000_000),
  category: categorySchema,
  description: z.string().trim().min(1).max(200),
  rawSpeech: z.string().trim().max(500).nullable().optional(),
  language: languageSchema.optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const voiceParseSchema = z.object({
  text: z.string().trim().min(1).max(500),
  language: languageSchema.optional(),
});

const aiChatSchema = z.object({
  message: z.string().trim().min(1).max(600),
  language: languageSchema.optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(1000),
      })
    )
    .max(12)
    .optional()
    .default([]),
});

const createSubSchema = z.object({
  termsAccepted: z.literal(true),
});

const verifySubSchema = z.object({
  razorpay_payment_id: z.string().trim().min(4).max(120),
  razorpay_subscription_id: z.string().trim().min(4).max(120),
  razorpay_signature: z.string().trim().min(16).max(256),
});

// ================= AUTH ROUTES =================

app.post('/api/auth/register', authRateLimit, async (req: Request, res: Response) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'INVALID_INPUT' });
    return;
  }
  try {
    const user = await createUser(parsed.data);
    const token = await createSession(user.id);
    res.status(201).json({ token, user: toPublicUser(user) });
  } catch (err) {
    if (err instanceof Error && err.message === 'EMAIL_EXISTS') {
      res.status(409).json({ error: 'EMAIL_EXISTS' });
      return;
    }
    console.error('Register error:', err);
    res.status(500).json({ error: 'SERVER_ERROR' });
  }
});

app.post('/api/auth/login', authRateLimit, async (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'INVALID_INPUT' });
    return;
  }
  const user = findUserByEmail(parsed.data.email);
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    res.status(401).json({ error: 'INVALID_CREDENTIALS' });
    return;
  }
  const token = await createSession(user.id);
  res.json({ token, user: toPublicUser(user) });
});

app.post('/api/auth/logout', requireAuth, async (req: AuthRequest, res: Response) => {
  if (req.sessionToken) {
    await deleteSession(req.sessionToken);
  }
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req: AuthRequest, res: Response) => {
  res.json({ user: toPublicUser(req.user!) });
});

// ================= USER SETTINGS =================

app.patch('/api/settings', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = settingsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'INVALID_INPUT' });
    return;
  }
  const updated = await updateUserSettings(req.user!.id, parsed.data);
  if (!updated) {
    res.status(404).json({ error: 'NOT_FOUND' });
    return;
  }
  res.json({ user: toPublicUser(updated) });
});

// ================= EXPENSES =================
// Reading expense history stays allowed even after trial expires so records remain safe.

app.get('/api/expenses', requireAuth, (req: AuthRequest, res: Response) => {
  const expenses = listExpenses(req.user!.id);
  const summary = getMonthlySummary(req.user!.id, typeof req.query.month === 'string' ? req.query.month : undefined);
  res.json({ expenses, summary, access: computeAccessState(req.user!) });
});

app.post('/api/expenses', requireAuth, requireActiveAccess, async (req: AuthRequest, res: Response) => {
  const parsed = createExpenseSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'INVALID_INPUT' });
    return;
  }
  const expense = await addExpense({
    userId: req.user!.id,
    amount: parsed.data.amount,
    category: parsed.data.category,
    description: parsed.data.description,
    rawSpeech: parsed.data.rawSpeech ?? null,
    language: parsed.data.language ?? req.user!.settings.language,
    date: parsed.data.date,
  });
  res.status(201).json({
    expense,
    summary: getMonthlySummary(req.user!.id),
  });
});

app.delete('/api/expenses/:id', requireAuth, requireActiveAccess, async (req: AuthRequest, res: Response) => {
  const deleted = await deleteExpense(req.user!.id, String(req.params.id));
  if (!deleted) {
    res.status(404).json({ error: 'NOT_FOUND' });
    return;
  }
  res.json({ ok: true, summary: getMonthlySummary(req.user!.id) });
});

// ================= AI VOICE & CHAT (GATED AFTER TRIAL) =================

app.post('/api/ai/parse-voice', requireAuth, requireActiveAccess, async (req: AuthRequest, res: Response) => {
  const parsed = voiceParseSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'INVALID_INPUT' });
    return;
  }
  try {
    const language = parsed.data.language ?? req.user!.settings.language;
    const todayIso = new Date().toISOString().slice(0, 10);
    const summary = getMonthlySummary(req.user!.id);
    const result = await parseMultilingualVoiceCommand({
      text: parsed.data.text,
      language,
      todayIso,
      monthlySummary: summary,
      monthlyBudget: req.user!.settings.monthlyBudget,
    });
    res.json(result);
  } catch (err) {
    console.error('AI parse error:', err);
    if (err instanceof Error && err.message === 'GEMINI_API_KEY_MISSING') {
      res.status(503).json({ error: 'AI_NOT_CONFIGURED' });
      return;
    }
    res.status(502).json({ error: 'AI_ERROR' });
  }
});

app.post('/api/ai/chat', requireAuth, requireActiveAccess, async (req: AuthRequest, res: Response) => {
  const parsed = aiChatSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'INVALID_INPUT' });
    return;
  }
  try {
    const language = parsed.data.language ?? req.user!.settings.language;
    const todayIso = new Date().toISOString().slice(0, 10);
    const summary = getMonthlySummary(req.user!.id);
    const reply = await runExpenseChat({
      message: parsed.data.message,
      history: parsed.data.history,
      language,
      todayIso,
      monthlySummary: summary,
      monthlyBudget: req.user!.settings.monthlyBudget,
    });
    res.json({ reply });
  } catch (err) {
    console.error('AI chat error:', err);
    if (err instanceof Error && err.message === 'GEMINI_API_KEY_MISSING') {
      res.status(503).json({ error: 'AI_NOT_CONFIGURED' });
      return;
    }
    res.status(502).json({ error: 'AI_ERROR' });
  }
});

// ================= SUBSCRIPTION & RAZORPAY =================

app.get('/api/subscription/status', requireAuth, (req: AuthRequest, res: Response) => {
  const config = getRazorpayConfigStatus();
  const access = computeAccessState(req.user!);
  const payments = listPayments(req.user!.id);
  res.json({
    configured: config.configured,
    missingEnvVars: config.missingEnvVars,
    planAmountInr: PLAN_AMOUNT_INR,
    currency: 'INR',
    access,
    payments,
  });
});

app.post('/api/subscription/create', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = createSubSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'TERMS_REQUIRED' });
    return;
  }

  const config = getRazorpayConfigStatus();
  if (!config.configured) {
    res.status(503).json({
      error: 'RAZORPAY_NOT_CONFIGURED',
      missingEnvVars: config.missingEnvVars,
    });
    return;
  }

  try {
    const subscription = await createRazorpaySubscription({
      userId: req.user!.id,
      email: req.user!.email,
      name: req.user!.name,
    });
    await setPendingRazorpaySubscription(req.user!.id, subscription.id);
    res.json({
      subscriptionId: subscription.id,
      keyId: process.env.RAZORPAY_KEY_ID,
      amountInr: PLAN_AMOUNT_INR,
      currency: 'INR',
      userEmail: req.user!.email,
      userName: req.user!.name,
    });
  } catch (err) {
    console.error('Razorpay create subscription error:', err);
    res.status(502).json({ error: 'RAZORPAY_CREATE_FAILED' });
  }
});

app.post('/api/subscription/verify', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = verifySubSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'INVALID_INPUT' });
    return;
  }

  const config = getRazorpayConfigStatus();
  if (!config.configured) {
    res.status(503).json({ error: 'RAZORPAY_NOT_CONFIGURED' });
    return;
  }

  // Ensure the subscription belongs to the authenticated user
  if (req.user!.razorpaySubscriptionId !== parsed.data.razorpay_subscription_id) {
    res.status(403).json({ error: 'SUBSCRIPTION_MISMATCH' });
    return;
  }

  const validSig = verifyRazorpayPaymentSignature({
    razorpayPaymentId: parsed.data.razorpay_payment_id,
    razorpaySubscriptionId: parsed.data.razorpay_subscription_id,
    razorpaySignature: parsed.data.razorpay_signature,
  });

  if (!validSig) {
    res.status(400).json({ error: 'INVALID_PAYMENT_SIGNATURE' });
    return;
  }

  try {
    const payment = await fetchRazorpayPayment(parsed.data.razorpay_payment_id);
    if (payment.status !== 'captured' && payment.status !== 'authorized') {
      res.status(400).json({ error: 'PAYMENT_NOT_CAPTURED' });
      return;
    }

    const updated = await activateVerifiedSubscription({
      userId: req.user!.id,
      razorpayPaymentId: payment.id,
      razorpaySubscriptionId: parsed.data.razorpay_subscription_id,
      method: payment.method || 'UPI / Razorpay',
      amount: Math.round(payment.amount / 100),
      currency: payment.currency || 'INR',
    });

    res.json({
      verified: true,
      user: toPublicUser(updated!),
      payments: listPayments(req.user!.id),
    });
  } catch (err) {
    console.error('Payment verification error:', err);
    res.status(502).json({ error: 'PAYMENT_VERIFICATION_FAILED' });
  }
});

app.post('/api/subscription/cancel', requireAuth, async (req: AuthRequest, res: Response) => {
  const access = computeAccessState(req.user!);
  if (access.state !== 'active') {
    res.status(400).json({ error: 'NO_ACTIVE_SUBSCRIPTION' });
    return;
  }

  try {
    if (req.user!.razorpaySubscriptionId) {
      await cancelRazorpaySubscription(req.user!.razorpaySubscriptionId);
    }
    const updated = await markSubscriptionCancelled(req.user!.id);
    res.json({
      ok: true,
      user: toPublicUser(updated!),
      payments: listPayments(req.user!.id),
    });
  } catch (err) {
    console.error('Cancel subscription error:', err);
    res.status(502).json({ error: 'CANCEL_FAILED' });
  }
});

// ================= VITE / STATIC FRONTEND =================

async function startServer() {
  if (!isProduction) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VoiceSpend AI server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
