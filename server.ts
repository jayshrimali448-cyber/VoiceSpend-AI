import dotenv from 'dotenv';
dotenv.config();

import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import {
  activatePaidSubscription,
  adminUpdateAccount,
  createSupportTicket,
  deleteBillingDataForUser,
  downgradeAccountToFree,
  ensureBillingAccount,
  findAccountByRazorpaySubId,
  getAdminOverview,
  getEffectivePlanId,
  incrementVoiceUsage,
  listAllAccounts,
  listAllPayments,
  listAllTickets,
  listUserPayments,
  markAccountCancelled,
  markAccountHalted,
  recordFailedPayment,
  setPendingSubscription,
  updateTicketStatus,
} from './server/db.ts';
import { verifyFirebaseIdToken, type VerifiedFirebaseUser } from './server/firebaseAuth.ts';
import {
  parseMultilingualVoiceCommand,
  runMoneyAdvisor,
  scanBillReceipt,
  transcribeAudioClip,
  type FinancialSnapshot,
} from './server/gemini.ts';
import {
  cancelRazorpaySubscription,
  createRazorpaySubscription,
  fetchRazorpayPayment,
  getRazorpayConfigStatus,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
  type PaidPlanId,
} from './server/razorpay.ts';
import { PLAN_CATALOG, type PlanId } from './server/types.ts';

interface AuthRequest extends Request {
  firebaseUser?: VerifiedFirebaseUser;
}

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const app = express();
app.set('trust proxy', 1);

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
          subscription?: { entity?: { id?: string; current_end?: number; notes?: { planId?: string } } };
          payment?: { entity?: { id?: string; amount?: number; currency?: string; method?: string; error_description?: string } };
        };
      };

      const subEntity = event.payload?.subscription?.entity;
      const payEntity = event.payload?.payment?.entity;
      const subId = subEntity?.id;
      if (!subId) {
        res.json({ received: true });
        return;
      }

      const account = findAccountByRazorpaySubId(subId);
      if (!account) {
        res.json({ received: true });
        return;
      }

      const planIdRaw = subEntity?.notes?.planId || account.pendingPlanId || account.planId;
      const planId: PlanId =
        planIdRaw === 'pro_monthly' || planIdRaw === 'pro_quarterly' || planIdRaw === 'pro_yearly'
          ? planIdRaw
          : 'pro_monthly';

      if (event.event === 'subscription.charged' && payEntity?.id) {
        await activatePaidSubscription({
          uid: account.uid,
          planId,
          razorpayPaymentId: payEntity.id,
          razorpaySubscriptionId: subId,
          method: payEntity.method || 'UPI / Razorpay',
          periodEndMs: subEntity?.current_end ? subEntity.current_end * 1000 : undefined,
          amount: payEntity.amount ? Math.round(payEntity.amount / 100) : PLAN_CATALOG[planId].priceInr,
          currency: payEntity.currency || 'INR',
        });
      } else if (event.event === 'payment.failed' && payEntity?.id) {
        await recordFailedPayment({
          uid: account.uid,
          planId,
          razorpayPaymentId: payEntity.id,
          razorpaySubscriptionId: subId,
          errorReason: payEntity.error_description || 'Payment failed',
        });
      } else if (event.event === 'subscription.cancelled') {
        await markAccountCancelled(account.uid);
      } else if (event.event === 'subscription.halted') {
        await markAccountHalted(account.uid);
      }

      res.json({ received: true });
    } catch (err) {
      console.error('Webhook processing error:', err);
      res.status(500).json({ error: 'Webhook handler error' });
    }
  }
);

app.use(express.json({ limit: '8mb' }));

// Per-IP rate limiting for sensitive endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxPerMin: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = `${req.ip || 'unknown'}:${req.path}`;
    const now = Date.now();
    const entry = rateBuckets.get(ip);
    if (!entry || entry.resetAt < now) {
      rateBuckets.set(ip, { count: 1, resetAt: now + 60_000 });
      next();
      return;
    }
    if (entry.count >= maxPerMin) {
      res.status(429).json({ error: 'TOO_MANY_REQUESTS' });
      return;
    }
    entry.count += 1;
    next();
  };
}

async function requireFirebaseAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    res.status(401).json({ error: 'UNAUTHORIZED' });
    return;
  }
  try {
    const user = await verifyFirebaseIdToken(match[1].trim());
    req.firebaseUser = user;
    next();
  } catch {
    res.status(401).json({ error: 'INVALID_TOKEN' });
  }
}

function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.firebaseUser?.isAdmin) {
    res.status(403).json({ error: 'ADMIN_REQUIRED' });
    return;
  }
  next();
}

// Validation schemas
const languageSchema = z.enum(['mr', 'hi', 'en', 'gu', 'ta', 'te', 'kn', 'bn', 'ml', 'pa']);
const paidPlanSchema = z.enum(['pro_monthly', 'pro_quarterly', 'pro_yearly']);
const planSchema = z.enum(['free', 'pro_monthly', 'pro_quarterly', 'pro_yearly']);

const snapshotSchema = z.object({
  monthLabel: z.string().max(40),
  monthlyIncome: z.number().finite().min(0),
  monthlyExpenses: z.number().finite().min(0),
  lastMonthExpenses: z.number().finite().min(0),
  totalSavings: z.number().finite(),
  monthlyBudget: z.number().finite().min(0),
  remainingBudget: z.number().finite(),
  byCategory: z.record(z.string(), z.number().finite()),
  recentExpenses: z
    .array(
      z.object({
        description: z.string().max(200),
        amount: z.number().finite(),
        category: z.string().max(40),
        date: z.string().max(20),
        paymentMethod: z.string().max(40),
      })
    )
    .max(30)
    .default([]),
  recentIncome: z
    .array(
      z.object({
        description: z.string().max(200),
        amount: z.number().finite(),
        source: z.string().max(40),
        date: z.string().max(20),
      })
    )
    .max(20)
    .default([]),
  upcomingReminders: z
    .array(
      z.object({
        title: z.string().max(120),
        amount: z.number().finite(),
        dueDate: z.string().max(20),
      })
    )
    .max(20)
    .default([]),
  goalsSummary: z
    .array(
      z.object({
        title: z.string().max(120),
        currentAmount: z.number().finite(),
        targetAmount: z.number().finite(),
        targetDate: z.string().max(20),
      })
    )
    .max(20)
    .default([]),
});

// ================= PUBLIC ROUTES =================

app.get('/api/plans', (_req, res) => {
  res.json({
    plans: Object.values(PLAN_CATALOG),
    razorpay: getRazorpayConfigStatus(),
  });
});

app.post('/api/contact', rateLimit(10), async (req: Request, res: Response) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(160),
    subject: z.string().trim().min(2).max(160),
    message: z.string().trim().min(5).max(2000),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'INVALID_INPUT' });
    return;
  }
  const ticket = await createSupportTicket({ uid: null, ...parsed.data });
  res.status(201).json({ ok: true, id: ticket.id });
});

// ================= AUTH & SUBSCRIPTION =================

app.get('/api/subscription/status', requireFirebaseAuth, async (req: AuthRequest, res: Response) => {
  const user = req.firebaseUser!;
  const account = await ensureBillingAccount({
    uid: user.uid,
    email: user.email,
    name: user.name,
  });
  const effectivePlan = getEffectivePlanId(account);
  res.json({
    isAdmin: user.isAdmin,
    effectivePlan,
    planDetails: PLAN_CATALOG[effectivePlan],
    account: {
      uid: account.uid,
      planId: account.planId,
      status: account.status,
      startedAt: account.startedAt,
      expiresAt: account.expiresAt,
      voiceCount: account.voiceCount,
      voiceLimit: PLAN_CATALOG[effectivePlan].maxVoicePerMonth,
      suspended: account.suspended,
    },
    payments: listUserPayments(user.uid),
    razorpay: getRazorpayConfigStatus(),
    catalog: Object.values(PLAN_CATALOG),
  });
});

app.post('/api/subscription/create', requireFirebaseAuth, rateLimit(10), async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    planId: paidPlanSchema,
    termsAccepted: z.literal(true),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'INVALID_INPUT' });
    return;
  }

  const user = req.firebaseUser!;
  await ensureBillingAccount({ uid: user.uid, email: user.email, name: user.name });
  const config = getRazorpayConfigStatus();
  if (!config.keyConfigured || !config.configuredPlans[parsed.data.planId as PaidPlanId]) {
    res.status(503).json({
      error: 'RAZORPAY_NOT_CONFIGURED',
      missingEnvVars: config.missingEnvVars,
    });
    return;
  }

  try {
    const subscription = await createRazorpaySubscription({
      userId: user.uid,
      email: user.email,
      name: user.name,
      planId: parsed.data.planId,
    });
    await setPendingSubscription(user.uid, subscription.id, parsed.data.planId);
    res.json({
      subscriptionId: subscription.id,
      keyId: process.env.RAZORPAY_KEY_ID,
      plan: PLAN_CATALOG[parsed.data.planId],
      currency: 'INR',
      userEmail: user.email,
      userName: user.name,
    });
  } catch (err) {
    console.error('Razorpay create error:', err);
    res.status(502).json({ error: 'RAZORPAY_CREATE_FAILED' });
  }
});

app.post('/api/subscription/verify', requireFirebaseAuth, rateLimit(15), async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    planId: paidPlanSchema,
    razorpay_payment_id: z.string().trim().min(4).max(120),
    razorpay_subscription_id: z.string().trim().min(4).max(120),
    razorpay_signature: z.string().trim().min(16).max(256),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'INVALID_INPUT' });
    return;
  }

  const user = req.firebaseUser!;
  const account = await ensureBillingAccount({ uid: user.uid, email: user.email, name: user.name });
  if (account.razorpaySubscriptionId !== parsed.data.razorpay_subscription_id) {
    res.status(403).json({ error: 'SUBSCRIPTION_MISMATCH' });
    return;
  }

  const valid = verifyRazorpayPaymentSignature({
    razorpayPaymentId: parsed.data.razorpay_payment_id,
    razorpaySubscriptionId: parsed.data.razorpay_subscription_id,
    razorpaySignature: parsed.data.razorpay_signature,
  });

  if (!valid) {
    await recordFailedPayment({
      uid: user.uid,
      planId: parsed.data.planId,
      razorpayPaymentId: parsed.data.razorpay_payment_id,
      razorpaySubscriptionId: parsed.data.razorpay_subscription_id,
      errorReason: 'Invalid HMAC payment signature',
    });
    res.status(400).json({ error: 'INVALID_PAYMENT_SIGNATURE' });
    return;
  }

  try {
    const payment = await fetchRazorpayPayment(parsed.data.razorpay_payment_id);
    if (payment.status !== 'captured' && payment.status !== 'authorized') {
      await recordFailedPayment({
        uid: user.uid,
        planId: parsed.data.planId,
        razorpayPaymentId: payment.id,
        razorpaySubscriptionId: parsed.data.razorpay_subscription_id,
        errorReason: payment.error_description || `Payment status: ${payment.status}`,
      });
      res.status(400).json({ error: 'PAYMENT_NOT_CAPTURED' });
      return;
    }

    const result = await activatePaidSubscription({
      uid: user.uid,
      planId: parsed.data.planId,
      razorpayPaymentId: payment.id,
      razorpaySubscriptionId: parsed.data.razorpay_subscription_id,
      method: payment.method || 'UPI / Razorpay',
      amount: Math.round(payment.amount / 100),
      currency: payment.currency || 'INR',
    });

    res.json({
      verified: true,
      effectivePlan: getEffectivePlanId(result.account),
      payment: result.payment,
      payments: listUserPayments(user.uid),
    });
  } catch (err) {
    console.error('Payment verify error:', err);
    res.status(502).json({ error: 'PAYMENT_VERIFICATION_FAILED' });
  }
});

app.post('/api/subscription/cancel', requireFirebaseAuth, async (req: AuthRequest, res: Response) => {
  const user = req.firebaseUser!;
  const account = await ensureBillingAccount({ uid: user.uid, email: user.email, name: user.name });
  if (getEffectivePlanId(account) === 'free') {
    res.status(400).json({ error: 'NO_ACTIVE_SUBSCRIPTION' });
    return;
  }
  try {
    if (account.razorpaySubscriptionId) {
      await cancelRazorpaySubscription(account.razorpaySubscriptionId);
    }
    const updated = await markAccountCancelled(user.uid);
    res.json({ ok: true, status: updated?.status, expiresAt: updated?.expiresAt });
  } catch (err) {
    console.error('Cancel error:', err);
    res.status(502).json({ error: 'CANCEL_FAILED' });
  }
});

app.post('/api/subscription/downgrade', requireFirebaseAuth, async (req: AuthRequest, res: Response) => {
  const user = req.firebaseUser!;
  const account = await ensureBillingAccount({ uid: user.uid, email: user.email, name: user.name });
  if (account.razorpaySubscriptionId) {
    try {
      await cancelRazorpaySubscription(account.razorpaySubscriptionId);
    } catch {
      // Keep proceeding to downgrade locally after notifying user
    }
  }
  await downgradeAccountToFree(user.uid);
  res.json({ ok: true, effectivePlan: 'free' });
});

app.delete('/api/account/billing', requireFirebaseAuth, async (req: AuthRequest, res: Response) => {
  await deleteBillingDataForUser(req.firebaseUser!.uid);
  res.json({ ok: true });
});

// ================= AI ENDPOINTS (SERVER-SIDE GEMINI) =================

app.post('/api/ai/parse-voice', requireFirebaseAuth, rateLimit(30), async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    text: z.string().trim().min(1).max(800),
    language: languageSchema,
    autoDetectLanguage: z.boolean().optional(),
    snapshot: snapshotSchema.optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'INVALID_INPUT' });
    return;
  }

  const user = req.firebaseUser!;
  const account = await ensureBillingAccount({ uid: user.uid, email: user.email, name: user.name });
  if (account.suspended) {
    res.status(403).json({ error: 'ACCOUNT_SUSPENDED' });
    return;
  }

  const effectivePlan = getEffectivePlanId(account);
  const limit = PLAN_CATALOG[effectivePlan].maxVoicePerMonth;
  if (limit !== null && account.voiceCount >= limit) {
    res.status(402).json({ error: 'VOICE_LIMIT_REACHED', limit });
    return;
  }

  try {
    const result = await parseMultilingualVoiceCommand({
      text: parsed.data.text,
      language: parsed.data.language,
      autoDetectLanguage: parsed.data.autoDetectLanguage ?? true,
      todayIso: new Date().toISOString().slice(0, 10),
      snapshot: parsed.data.snapshot as FinancialSnapshot | undefined,
    });
    const voiceCount = await incrementVoiceUsage(user.uid);
    res.json({ ...result, voiceCount, voiceLimit: limit });
  } catch (err) {
    console.error('AI parse error:', err);
    if (err instanceof Error && err.message === 'GEMINI_API_KEY_MISSING') {
      res.status(503).json({ error: 'AI_NOT_CONFIGURED' });
      return;
    }
    res.status(502).json({ error: 'AI_ERROR' });
  }
});

app.post('/api/ai/transcribe-audio', requireFirebaseAuth, rateLimit(20), async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    base64Data: z.string().min(100).max(7_000_000),
    mimeType: z.string().min(5).max(100),
    language: languageSchema,
    autoDetectLanguage: z.boolean().optional(),
    snapshot: snapshotSchema.optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'INVALID_AUDIO' });
    return;
  }

  const cleanMime = parsed.data.mimeType.split(';')[0].trim().toLowerCase();
  if (!cleanMime.startsWith('audio/')) {
    res.status(400).json({ error: 'INVALID_AUDIO_TYPE' });
    return;
  }

  const user = req.firebaseUser!;
  const account = await ensureBillingAccount({ uid: user.uid, email: user.email, name: user.name });
  if (account.suspended) {
    res.status(403).json({ error: 'ACCOUNT_SUSPENDED' });
    return;
  }

  const effectivePlan = getEffectivePlanId(account);
  const limit = PLAN_CATALOG[effectivePlan].maxVoicePerMonth;
  if (limit !== null && account.voiceCount >= limit) {
    res.status(402).json({ error: 'VOICE_LIMIT_REACHED', limit });
    return;
  }

  try {
    const transcript = await transcribeAudioClip({
      base64Data: parsed.data.base64Data,
      mimeType: parsed.data.mimeType,
      preferredLanguage: parsed.data.autoDetectLanguage ? undefined : parsed.data.language,
    });
    if (!transcript) {
      res.status(422).json({ error: 'NO_SPEECH_DETECTED' });
      return;
    }

    const result = await parseMultilingualVoiceCommand({
      text: transcript,
      language: parsed.data.language,
      autoDetectLanguage: parsed.data.autoDetectLanguage ?? true,
      todayIso: new Date().toISOString().slice(0, 10),
      snapshot: parsed.data.snapshot as FinancialSnapshot | undefined,
    });
    const voiceCount = await incrementVoiceUsage(user.uid);
    res.json({ transcript, ...result, voiceCount, voiceLimit: limit });
  } catch (err) {
    console.error('Audio transcription error:', err);
    if (err instanceof Error && err.message === 'GEMINI_API_KEY_MISSING') {
      res.status(503).json({ error: 'AI_NOT_CONFIGURED' });
      return;
    }
    res.status(502).json({ error: 'AI_TRANSCRIBE_ERROR' });
  }
});

app.post('/api/ai/scan-bill', requireFirebaseAuth, rateLimit(15), async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    base64Data: z.string().min(100).max(7_500_000),
    mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
    language: languageSchema,
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'INVALID_FILE' });
    return;
  }

  const user = req.firebaseUser!;
  const account = await ensureBillingAccount({ uid: user.uid, email: user.email, name: user.name });
  if (account.suspended) {
    res.status(403).json({ error: 'ACCOUNT_SUSPENDED' });
    return;
  }

  const effectivePlan = getEffectivePlanId(account);
  if (!PLAN_CATALOG[effectivePlan].aiBillScanner && !user.isAdmin) {
    res.status(402).json({ error: 'PRO_REQUIRED', feature: 'aiBillScanner' });
    return;
  }

  try {
    const extracted = await scanBillReceipt({
      base64Data: parsed.data.base64Data,
      mimeType: parsed.data.mimeType,
      language: parsed.data.language,
      todayIso: new Date().toISOString().slice(0, 10),
    });
    res.json(extracted);
  } catch (err) {
    console.error('Bill scanner error:', err);
    if (err instanceof Error && err.message === 'GEMINI_API_KEY_MISSING') {
      res.status(503).json({ error: 'AI_NOT_CONFIGURED' });
      return;
    }
    res.status(502).json({ error: 'AI_ERROR' });
  }
});

app.post('/api/ai/chat', requireFirebaseAuth, rateLimit(25), async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    message: z.string().trim().min(1).max(800),
    language: languageSchema,
    snapshot: snapshotSchema,
    history: z
      .array(
        z.object({
          role: z.enum(['user', 'assistant']),
          text: z.string().max(1200),
        })
      )
      .max(12)
      .default([]),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'INVALID_INPUT' });
    return;
  }

  const user = req.firebaseUser!;
  const account = await ensureBillingAccount({ uid: user.uid, email: user.email, name: user.name });
  if (account.suspended) {
    res.status(403).json({ error: 'ACCOUNT_SUSPENDED' });
    return;
  }

  const effectivePlan = getEffectivePlanId(account);
  if (!PLAN_CATALOG[effectivePlan].aiAdvisor && !user.isAdmin) {
    res.status(402).json({ error: 'PRO_REQUIRED', feature: 'aiAdvisor' });
    return;
  }

  try {
    const reply = await runMoneyAdvisor({
      message: parsed.data.message,
      history: parsed.data.history,
      language: parsed.data.language,
      todayIso: new Date().toISOString().slice(0, 10),
      snapshot: parsed.data.snapshot as FinancialSnapshot,
    });
    res.json({ reply });
  } catch (err) {
    console.error('AI advisor error:', err);
    if (err instanceof Error && err.message === 'GEMINI_API_KEY_MISSING') {
      res.status(503).json({ error: 'AI_NOT_CONFIGURED' });
      return;
    }
    res.status(502).json({ error: 'AI_ERROR' });
  }
});

// ================= ADMIN ROUTES (SERVER-VERIFIED ONLY) =================

app.get('/api/admin/overview', requireFirebaseAuth, requireAdmin, (_req, res) => {
  res.json(getAdminOverview());
});

app.get('/api/admin/users', requireFirebaseAuth, requireAdmin, (req, res) => {
  const search = typeof req.query.q === 'string' ? req.query.q : undefined;
  res.json({ users: listAllAccounts(search) });
});

app.patch('/api/admin/users/:uid', requireFirebaseAuth, requireAdmin, async (req, res) => {
  const schema = z.object({
    planId: planSchema.optional(),
    status: z.enum(['active', 'cancelled', 'expired', 'halted']).optional(),
    suspended: z.boolean().optional(),
    durationDays: z.number().int().min(1).max(1095).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'INVALID_INPUT' });
    return;
  }
  const updated = await adminUpdateAccount(String(req.params.uid), parsed.data);
  if (!updated) {
    res.status(404).json({ error: 'NOT_FOUND' });
    return;
  }
  res.json({ user: updated });
});

app.get('/api/admin/payments', requireFirebaseAuth, requireAdmin, (_req, res) => {
  res.json({ payments: listAllPayments() });
});

app.get('/api/admin/tickets', requireFirebaseAuth, requireAdmin, (_req, res) => {
  res.json({ tickets: listAllTickets() });
});

app.patch('/api/admin/tickets/:id', requireFirebaseAuth, requireAdmin, async (req, res) => {
  const schema = z.object({ status: z.enum(['open', 'resolved']) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'INVALID_INPUT' });
    return;
  }
  const updated = await updateTicketStatus(String(req.params.id), parsed.data.status);
  if (!updated) {
    res.status(404).json({ error: 'NOT_FOUND' });
    return;
  }
  res.json({ ticket: updated });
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
