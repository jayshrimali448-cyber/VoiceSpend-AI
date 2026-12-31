import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  BillingAccountRecord,
  BillingStatus,
  BillingStoreData,
  PaymentLogRecord,
  PlanId,
  SupportTicketRecord,
} from './types.ts';
import { PLAN_CATALOG } from './types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'voicespend-billing.json');

const EMPTY_STORE: BillingStoreData = {
  accounts: {},
  payments: [],
  tickets: [],
};

let cache: BillingStoreData | null = null;
let writeChain: Promise<void> = Promise.resolve();

function loadStore(): BillingStoreData {
  if (cache) return cache;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
      cache = structuredClone(EMPTY_STORE);
      return cache;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<BillingStoreData>;
    cache = {
      accounts: parsed.accounts && typeof parsed.accounts === 'object' ? parsed.accounts : {},
      payments: Array.isArray(parsed.payments) ? parsed.payments : [],
      tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
    };
    return cache;
  } catch (err) {
    console.error('Billing store load error:', err);
    cache = structuredClone(EMPTY_STORE);
    return cache;
  }
}

function persistStore(): Promise<void> {
  const snapshot = JSON.stringify(loadStore(), null, 2);
  writeChain = writeChain.then(async () => {
    if (!fs.existsSync(DATA_DIR)) {
      await fs.promises.mkdir(DATA_DIR, { recursive: true });
    }
    const tmp = `${STORE_PATH}.${crypto.randomBytes(4).toString('hex')}.tmp`;
    await fs.promises.writeFile(tmp, snapshot, 'utf8');
    await fs.promises.rename(tmp, STORE_PATH);
  });
  return writeChain;
}

export function currentMonthKey(): string {
  return new Date().toISOString().slice(0, 7);
}

export function getEffectivePlanId(account: BillingAccountRecord): PlanId {
  if (account.planId === 'free') return 'free';
  if (account.suspended || account.status === 'halted' || account.status === 'expired') return 'free';
  if (!account.expiresAt) return account.planId;
  const expMs = new Date(account.expiresAt).getTime();
  if (Number.isNaN(expMs) || expMs <= Date.now()) {
    return 'free';
  }
  return account.planId;
}

export async function ensureBillingAccount(user: {
  uid: string;
  email: string;
  name: string;
}): Promise<BillingAccountRecord> {
  const store = loadStore();
  const now = new Date().toISOString();
  const monthKey = currentMonthKey();
  const existing = store.accounts[user.uid];

  if (!existing) {
    const created: BillingAccountRecord = {
      uid: user.uid,
      email: user.email,
      name: user.name,
      planId: 'free',
      status: 'active',
      startedAt: null,
      expiresAt: null,
      razorpaySubscriptionId: null,
      pendingPlanId: null,
      voiceMonthKey: monthKey,
      voiceCount: 0,
      suspended: false,
      createdAt: now,
      lastSeenAt: now,
    };
    store.accounts[user.uid] = created;
    await persistStore();
    return created;
  }

  let dirty = false;
  if (existing.voiceMonthKey !== monthKey) {
    existing.voiceMonthKey = monthKey;
    existing.voiceCount = 0;
    dirty = true;
  }
  if (user.email && existing.email !== user.email) {
    existing.email = user.email;
    dirty = true;
  }
  if (user.name && existing.name !== user.name) {
    existing.name = user.name;
    dirty = true;
  }
  if (existing.planId !== 'free' && existing.expiresAt && new Date(existing.expiresAt).getTime() <= Date.now() && existing.status !== 'expired') {
    existing.status = 'expired';
    dirty = true;
  }
  existing.lastSeenAt = now;
  dirty = true;
  if (dirty) await persistStore();
  return existing;
}

export function findAccountByRazorpaySubId(subId: string): BillingAccountRecord | undefined {
  const store = loadStore();
  return Object.values(store.accounts).find((a) => a.razorpaySubscriptionId === subId);
}

export async function setPendingSubscription(uid: string, subId: string, planId: PlanId): Promise<void> {
  const store = loadStore();
  const acc = store.accounts[uid];
  if (!acc) return;
  acc.razorpaySubscriptionId = subId;
  acc.pendingPlanId = planId;
  await persistStore();
}

export async function incrementVoiceUsage(uid: string): Promise<number> {
  const store = loadStore();
  const acc = store.accounts[uid];
  if (!acc) return 0;
  const monthKey = currentMonthKey();
  if (acc.voiceMonthKey !== monthKey) {
    acc.voiceMonthKey = monthKey;
    acc.voiceCount = 0;
  }
  acc.voiceCount += 1;
  await persistStore();
  return acc.voiceCount;
}

function generateInvoiceNumber(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `VS-${datePart}-${rand}`;
}

export async function activatePaidSubscription(params: {
  uid: string;
  planId: PlanId;
  razorpayPaymentId: string;
  razorpaySubscriptionId: string | null;
  method: string;
  amount: number;
  currency: string;
  periodEndMs?: number;
}): Promise<{ account: BillingAccountRecord; payment: PaymentLogRecord }> {
  const store = loadStore();
  const acc = store.accounts[params.uid];
  if (!acc) throw new Error('ACCOUNT_NOT_FOUND');

  const alreadyRecorded = store.payments.find(
    (p) => p.razorpayPaymentId === params.razorpayPaymentId && p.status === 'captured'
  );
  if (alreadyRecorded) {
    return { account: acc, payment: alreadyRecorded };
  }

  const now = Date.now();
  const plan = PLAN_CATALOG[params.planId];
  const durationMs = Math.max(plan.durationDays, 30) * 24 * 60 * 60 * 1000;
  const expiresAt = new Date(params.periodEndMs && params.periodEndMs > now ? params.periodEndMs : now + durationMs).toISOString();

  acc.planId = params.planId;
  acc.status = 'active';
  acc.startedAt = new Date(now).toISOString();
  acc.expiresAt = expiresAt;
  acc.pendingPlanId = null;
  if (params.razorpaySubscriptionId) {
    acc.razorpaySubscriptionId = params.razorpaySubscriptionId;
  }

  const payment: PaymentLogRecord = {
    id: crypto.randomUUID(),
    uid: acc.uid,
    email: acc.email,
    userName: acc.name,
    planId: params.planId,
    amount: params.amount,
    currency: params.currency,
    status: 'captured',
    method: params.method,
    razorpayPaymentId: params.razorpayPaymentId,
    razorpaySubscriptionId: params.razorpaySubscriptionId,
    invoiceNumber: generateInvoiceNumber(),
    errorReason: null,
    createdAt: new Date(now).toISOString(),
  };
  store.payments.unshift(payment);
  await persistStore();
  return { account: acc, payment };
}

export async function recordFailedPayment(params: {
  uid: string;
  planId: PlanId;
  razorpayPaymentId: string;
  razorpaySubscriptionId: string | null;
  errorReason: string;
}): Promise<PaymentLogRecord | null> {
  const store = loadStore();
  const acc = store.accounts[params.uid];
  if (!acc) return null;
  const plan = PLAN_CATALOG[params.planId];
  const payment: PaymentLogRecord = {
    id: crypto.randomUUID(),
    uid: acc.uid,
    email: acc.email,
    userName: acc.name,
    planId: params.planId,
    amount: plan.priceInr,
    currency: 'INR',
    status: 'failed',
    method: 'Razorpay',
    razorpayPaymentId: params.razorpayPaymentId,
    razorpaySubscriptionId: params.razorpaySubscriptionId,
    invoiceNumber: '',
    errorReason: params.errorReason.slice(0, 200),
    createdAt: new Date().toISOString(),
  };
  store.payments.unshift(payment);
  await persistStore();
  return payment;
}

export async function markAccountCancelled(uid: string): Promise<BillingAccountRecord | null> {
  const store = loadStore();
  const acc = store.accounts[uid];
  if (!acc) return null;
  acc.status = 'cancelled';
  await persistStore();
  return acc;
}

export async function markAccountHalted(uid: string): Promise<BillingAccountRecord | null> {
  const store = loadStore();
  const acc = store.accounts[uid];
  if (!acc) return null;
  acc.status = 'halted';
  await persistStore();
  return acc;
}

export async function downgradeAccountToFree(uid: string): Promise<BillingAccountRecord | null> {
  const store = loadStore();
  const acc = store.accounts[uid];
  if (!acc) return null;
  acc.planId = 'free';
  acc.status = 'active';
  acc.expiresAt = null;
  acc.razorpaySubscriptionId = null;
  acc.pendingPlanId = null;
  await persistStore();
  return acc;
}

export function listUserPayments(uid: string): PaymentLogRecord[] {
  return loadStore().payments.filter((p) => p.uid === uid);
}

export async function createSupportTicket(params: {
  uid: string | null;
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<SupportTicketRecord> {
  const store = loadStore();
  const ticket: SupportTicketRecord = {
    id: crypto.randomUUID(),
    uid: params.uid,
    name: params.name,
    email: params.email,
    subject: params.subject,
    message: params.message,
    status: 'open',
    createdAt: new Date().toISOString(),
  };
  store.tickets.unshift(ticket);
  await persistStore();
  return ticket;
}

export function getAdminOverview() {
  const store = loadStore();
  const accounts = Object.values(store.accounts);
  const now = new Date();
  const monthPrefix = now.toISOString().slice(0, 7);
  const yearPrefix = now.toISOString().slice(0, 4);

  const activeSubscribers = accounts.filter((a) => getEffectivePlanId(a) !== 'free').length;
  const freeUsers = accounts.length - activeSubscribers;
  const captured = store.payments.filter((p) => p.status === 'captured');
  const failed = store.payments.filter((p) => p.status === 'failed');

  const monthlyRevenue = captured
    .filter((p) => p.createdAt.startsWith(monthPrefix))
    .reduce((sum, p) => sum + p.amount, 0);
  const yearlyRevenue = captured
    .filter((p) => p.createdAt.startsWith(yearPrefix))
    .reduce((sum, p) => sum + p.amount, 0);
  const totalRevenue = captured.reduce((sum, p) => sum + p.amount, 0);

  const planBreakdown: Record<PlanId, number> = {
    free: 0,
    pro_monthly: 0,
    pro_quarterly: 0,
    pro_yearly: 0,
  };
  for (const acc of accounts) {
    planBreakdown[getEffectivePlanId(acc)] += 1;
  }

  return {
    totalUsers: accounts.length,
    activeSubscribers,
    freeUsers,
    monthlyRevenue,
    yearlyRevenue,
    totalRevenue,
    totalPayments: store.payments.length,
    failedPayments: failed.length,
    openTickets: store.tickets.filter((t) => t.status === 'open').length,
    planBreakdown,
  };
}

export function listAllAccounts(search?: string): Array<BillingAccountRecord & { effectivePlan: PlanId }> {
  const q = (search || '').trim().toLowerCase();
  return Object.values(loadStore().accounts)
    .filter((a) => !q || a.email.toLowerCase().includes(q) || a.name.toLowerCase().includes(q))
    .sort((a, b) => b.lastSeenAt.localeCompare(a.lastSeenAt))
    .map((a) => ({ ...a, effectivePlan: getEffectivePlanId(a) }));
}

export async function adminUpdateAccount(
  uid: string,
  patch: { planId?: PlanId; status?: BillingStatus; suspended?: boolean; durationDays?: number }
): Promise<BillingAccountRecord | null> {
  const store = loadStore();
  const acc = store.accounts[uid];
  if (!acc) return null;
  if (patch.planId) {
    acc.planId = patch.planId;
    if (patch.planId === 'free') {
      acc.expiresAt = null;
      acc.status = 'active';
    } else {
      const days = patch.durationDays || PLAN_CATALOG[patch.planId].durationDays || 30;
      acc.startedAt = new Date().toISOString();
      acc.expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
      acc.status = 'active';
    }
  }
  if (patch.status) acc.status = patch.status;
  if (typeof patch.suspended === 'boolean') acc.suspended = patch.suspended;
  await persistStore();
  return acc;
}

export function listAllPayments(): PaymentLogRecord[] {
  return loadStore().payments.slice(0, 200);
}

export function listAllTickets(): SupportTicketRecord[] {
  return loadStore().tickets.slice(0, 200);
}

export async function updateTicketStatus(id: string, status: 'open' | 'resolved'): Promise<SupportTicketRecord | null> {
  const store = loadStore();
  const t = store.tickets.find((item) => item.id === id);
  if (!t) return null;
  t.status = status;
  await persistStore();
  return t;
}

export async function deleteBillingDataForUser(uid: string): Promise<void> {
  const store = loadStore();
  delete store.accounts[uid];
  store.payments = store.payments.filter((p) => p.uid !== uid);
  store.tickets = store.tickets.filter((t) => t.uid !== uid);
  await persistStore();
}
