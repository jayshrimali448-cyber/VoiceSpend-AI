import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  AccessState,
  ExpenseCategory,
  ExpenseRecord,
  Language,
  PaymentRecord,
  PublicUser,
  StoreData,
  UserRecord,
} from './types.ts';

export const TRIAL_DURATION_MS = 30 * 24 * 60 * 60 * 1000;
export const MONTHLY_PERIOD_MS = 30 * 24 * 60 * 60 * 1000;
export const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
export const PLAN_AMOUNT_INR = 49;

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'voicespend-store.json');

const EMPTY_STORE: StoreData = {
  users: [],
  expenses: [],
  payments: [],
  sessions: [],
};

let storeCache: StoreData | null = null;
let writeQueue: Promise<void> = Promise.resolve();

function loadStore(): StoreData {
  if (storeCache) return storeCache;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    }
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<StoreData>;
      storeCache = {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
        payments: Array.isArray(parsed.payments) ? parsed.payments : [],
        sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      };
      return storeCache;
    }
  } catch (err) {
    console.error('Failed to read store file, initializing fresh store:', err);
  }
  storeCache = {
    users: [],
    expenses: [],
    payments: [],
    sessions: [],
  };
  return storeCache;
}

function persistStore(data: StoreData): Promise<void> {
  storeCache = data;
  writeQueue = writeQueue.then(async () => {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
      }
      const tempPath = `${STORE_PATH}.${crypto.randomUUID()}.tmp`;
      const serialized = JSON.stringify(data, null, 2);
      fs.writeFileSync(tempPath, serialized, { encoding: 'utf8', mode: 0o600 });
      fs.renameSync(tempPath, STORE_PATH);
    } catch (err) {
      console.error('Failed to persist store:', err);
    }
  });
  return writeQueue;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const keyBuf = Buffer.from(keyHex, 'hex');
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
  } catch {
    return false;
  }
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * Compute trial & subscription access strictly using SERVER time.
 * Clients cannot tamper with trialStartDate, trialEndDate, or subscriptionStatus.
 */
export function computeAccessState(user: UserRecord, nowMs: number = Date.now()): AccessState {
  const serverTime = new Date(nowMs).toISOString();
  const trialEndMs = Date.parse(user.trialEndDate);
  const subEndMs = user.subscriptionEndDate ? Date.parse(user.subscriptionEndDate) : 0;

  if (user.subscriptionStatus === 'active' && subEndMs > nowMs) {
    const daysRemaining = Math.max(0, Math.ceil((subEndMs - nowMs) / (24 * 60 * 60 * 1000)));
    return {
      state: 'active',
      inTrial: false,
      hasAccess: true,
      trialStartDate: user.trialStartDate,
      trialEndDate: user.trialEndDate,
      subscriptionStatus: 'active',
      subscriptionStartDate: user.subscriptionStartDate,
      subscriptionEndDate: user.subscriptionEndDate,
      paymentReference: user.paymentReference,
      cancelAtPeriodEnd: false,
      serverTime,
      daysRemaining,
    };
  }

  if (user.subscriptionStatus === 'cancelled' && subEndMs > nowMs) {
    const daysRemaining = Math.max(0, Math.ceil((subEndMs - nowMs) / (24 * 60 * 60 * 1000)));
    return {
      state: 'cancelled_active',
      inTrial: false,
      hasAccess: true,
      trialStartDate: user.trialStartDate,
      trialEndDate: user.trialEndDate,
      subscriptionStatus: 'cancelled',
      subscriptionStartDate: user.subscriptionStartDate,
      subscriptionEndDate: user.subscriptionEndDate,
      paymentReference: user.paymentReference,
      cancelAtPeriodEnd: true,
      serverTime,
      daysRemaining,
    };
  }

  if (Number.isFinite(trialEndMs) && nowMs < trialEndMs && !user.paymentReference) {
    const daysRemaining = Math.max(0, Math.ceil((trialEndMs - nowMs) / (24 * 60 * 60 * 1000)));
    return {
      state: 'trial',
      inTrial: true,
      hasAccess: true,
      trialStartDate: user.trialStartDate,
      trialEndDate: user.trialEndDate,
      subscriptionStatus: 'trial',
      subscriptionStartDate: null,
      subscriptionEndDate: null,
      paymentReference: null,
      cancelAtPeriodEnd: false,
      serverTime,
      daysRemaining,
    };
  }

  return {
    state: 'expired',
    inTrial: false,
    hasAccess: false,
    trialStartDate: user.trialStartDate,
    trialEndDate: user.trialEndDate,
    subscriptionStatus: user.subscriptionStatus === 'cancelled' ? 'cancelled' : 'expired',
    subscriptionStartDate: user.subscriptionStartDate,
    subscriptionEndDate: user.subscriptionEndDate,
    paymentReference: user.paymentReference,
    cancelAtPeriodEnd: user.cancelAtPeriodEnd,
    serverTime,
    daysRemaining: 0,
  };
}

export function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
    settings: {
      language: user.settings.language,
      monthlyBudget: user.settings.monthlyBudget,
    },
    access: computeAccessState(user),
  };
}

export function findUserByEmail(email: string): UserRecord | undefined {
  const normalized = email.trim().toLowerCase();
  return loadStore().users.find((u) => u.email === normalized);
}

export function findUserById(id: string): UserRecord | undefined {
  return loadStore().users.find((u) => u.id === id);
}

export function findUserByRazorpaySubId(subId: string): UserRecord | undefined {
  return loadStore().users.find((u) => u.razorpaySubscriptionId === subId);
}

export async function createUser(params: {
  name: string;
  email: string;
  password: string;
  language: Language;
}): Promise<UserRecord> {
  const store = loadStore();
  const normalizedEmail = params.email.trim().toLowerCase();
  if (store.users.some((u) => u.email === normalizedEmail)) {
    throw new Error('EMAIL_EXISTS');
  }
  const nowMs = Date.now();
  const trialStartDate = new Date(nowMs).toISOString();
  const trialEndDate = new Date(nowMs + TRIAL_DURATION_MS).toISOString();

  const user: UserRecord = {
    id: crypto.randomUUID(),
    name: params.name.trim(),
    email: normalizedEmail,
    passwordHash: hashPassword(params.password),
    createdAt: trialStartDate,
    trialStartDate,
    trialEndDate,
    subscriptionStatus: 'trial',
    subscriptionStartDate: null,
    subscriptionEndDate: null,
    paymentReference: null,
    razorpaySubscriptionId: null,
    cancelAtPeriodEnd: false,
    settings: {
      language: params.language,
      monthlyBudget: 15000,
    },
  };
  store.users.push(user);
  await persistStore(store);
  return user;
}

export async function createSession(userId: string): Promise<string> {
  const store = loadStore();
  const nowMs = Date.now();
  // Prune expired sessions
  store.sessions = store.sessions.filter((s) => Date.parse(s.expiresAt) > nowMs);
  const rawToken = crypto.randomBytes(32).toString('base64url');
  store.sessions.push({
    tokenHash: hashToken(rawToken),
    userId,
    createdAt: new Date(nowMs).toISOString(),
    expiresAt: new Date(nowMs + SESSION_DURATION_MS).toISOString(),
  });
  await persistStore(store);
  return rawToken;
}

export function getUserBySessionToken(rawToken: string): UserRecord | undefined {
  const store = loadStore();
  const hash = hashToken(rawToken);
  const nowMs = Date.now();
  const session = store.sessions.find((s) => s.tokenHash === hash);
  if (!session) return undefined;
  if (Date.parse(session.expiresAt) <= nowMs) return undefined;
  return store.users.find((u) => u.id === session.userId);
}

export async function deleteSession(rawToken: string): Promise<void> {
  const store = loadStore();
  const hash = hashToken(rawToken);
  store.sessions = store.sessions.filter((s) => s.tokenHash !== hash);
  await persistStore(store);
}

export async function updateUserSettings(
  userId: string,
  updates: Partial<{ language: Language; monthlyBudget: number; name: string }>
): Promise<UserRecord | undefined> {
  const store = loadStore();
  const user = store.users.find((u) => u.id === userId);
  if (!user) return undefined;
  // Strictly allow only safe preference fields — never trial/subscription fields!
  if (updates.language) user.settings.language = updates.language;
  if (typeof updates.monthlyBudget === 'number' && Number.isFinite(updates.monthlyBudget) && updates.monthlyBudget >= 0) {
    user.settings.monthlyBudget = Math.round(updates.monthlyBudget);
  }
  if (typeof updates.name === 'string' && updates.name.trim().length > 0) {
    user.name = updates.name.trim().slice(0, 80);
  }
  await persistStore(store);
  return user;
}

export async function setPendingRazorpaySubscription(userId: string, subscriptionId: string): Promise<void> {
  const store = loadStore();
  const user = store.users.find((u) => u.id === userId);
  if (!user) return;
  user.razorpaySubscriptionId = subscriptionId;
  await persistStore(store);
}

export async function activateVerifiedSubscription(params: {
  userId: string;
  razorpayPaymentId: string;
  razorpaySubscriptionId: string;
  method: string;
  periodEndMs?: number;
  amount?: number;
  currency?: string;
}): Promise<UserRecord | undefined> {
  const store = loadStore();
  const user = store.users.find((u) => u.id === params.userId);
  if (!user) return undefined;

  const alreadyRecorded = store.payments.some((p) => p.razorpayPaymentId === params.razorpayPaymentId);
  const nowMs = Date.now();
  const startIso = new Date(nowMs).toISOString();
  const computedEndMs =
    params.periodEndMs && params.periodEndMs > nowMs
      ? params.periodEndMs
      : Math.max(nowMs, user.subscriptionEndDate ? Date.parse(user.subscriptionEndDate) : 0) + MONTHLY_PERIOD_MS;

  user.subscriptionStatus = 'active';
  if (!user.subscriptionStartDate) {
    user.subscriptionStartDate = startIso;
  }
  user.subscriptionEndDate = new Date(computedEndMs).toISOString();
  user.paymentReference = params.razorpayPaymentId;
  user.razorpaySubscriptionId = params.razorpaySubscriptionId;
  user.cancelAtPeriodEnd = false;

  if (!alreadyRecorded) {
    store.payments.unshift({
      id: crypto.randomUUID(),
      userId: user.id,
      amount: params.amount ?? PLAN_AMOUNT_INR,
      currency: params.currency ?? 'INR',
      status: 'captured',
      razorpayPaymentId: params.razorpayPaymentId,
      razorpaySubscriptionId: params.razorpaySubscriptionId,
      method: params.method || 'UPI / Razorpay',
      description: 'VoiceSpend AI Premium — Monthly Subscription',
      createdAt: startIso,
    });
  }

  await persistStore(store);
  return user;
}

export async function markSubscriptionCancelled(userId: string): Promise<UserRecord | undefined> {
  const store = loadStore();
  const user = store.users.find((u) => u.id === userId);
  if (!user) return undefined;
  user.subscriptionStatus = 'cancelled';
  user.cancelAtPeriodEnd = true;
  await persistStore(store);
  return user;
}

export async function markSubscriptionHalted(userId: string): Promise<UserRecord | undefined> {
  const store = loadStore();
  const user = store.users.find((u) => u.id === userId);
  if (!user) return undefined;
  user.subscriptionStatus = 'past_due';
  await persistStore(store);
  return user;
}

export function listExpenses(userId: string): ExpenseRecord[] {
  return loadStore()
    .expenses.filter((e) => e.userId === userId)
    .sort((a, b) => {
      const dateCmp = b.date.localeCompare(a.date);
      if (dateCmp !== 0) return dateCmp;
      return b.createdAt.localeCompare(a.createdAt);
    });
}

export async function addExpense(params: {
  userId: string;
  amount: number;
  category: ExpenseCategory;
  description: string;
  rawSpeech: string | null;
  language: Language;
  date: string;
}): Promise<ExpenseRecord> {
  const store = loadStore();
  const record: ExpenseRecord = {
    id: crypto.randomUUID(),
    userId: params.userId,
    amount: Math.round(params.amount * 100) / 100,
    category: params.category,
    description: params.description.trim().slice(0, 200),
    rawSpeech: params.rawSpeech ? params.rawSpeech.trim().slice(0, 500) : null,
    language: params.language,
    date: params.date,
    createdAt: new Date().toISOString(),
  };
  store.expenses.push(record);
  await persistStore(store);
  return record;
}

export async function deleteExpense(userId: string, expenseId: string): Promise<boolean> {
  const store = loadStore();
  const before = store.expenses.length;
  store.expenses = store.expenses.filter((e) => !(e.id === expenseId && e.userId === userId));
  if (store.expenses.length === before) return false;
  await persistStore(store);
  return true;
}

export function listPayments(userId: string): PaymentRecord[] {
  return loadStore()
    .payments.filter((p) => p.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getMonthlySummary(userId: string, yearMonth?: string) {
  const now = new Date();
  const targetMonth =
    yearMonth && /^\d{4}-\d{2}$/.test(yearMonth)
      ? yearMonth
      : `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const monthExpenses = listExpenses(userId).filter((e) => e.date.startsWith(targetMonth));
  const total = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
  const byCategory: Record<string, number> = {};
  for (const exp of monthExpenses) {
    byCategory[exp.category] = (byCategory[exp.category] ?? 0) + exp.amount;
  }

  return {
    month: targetMonth,
    total: Math.round(total * 100) / 100,
    count: monthExpenses.length,
    byCategory,
    recent: monthExpenses.slice(0, 12),
  };
}

// Keep unused reference silence guard off
void EMPTY_STORE;
