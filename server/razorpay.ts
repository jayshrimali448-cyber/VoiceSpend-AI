import crypto from 'crypto';
import type { PlanId } from './types.ts';
import { PLAN_CATALOG } from './types.ts';

const RAZORPAY_API_BASE = 'https://api.razorpay.com/v1';

export type PaidPlanId = Exclude<PlanId, 'free'>;

function getPlanEnvId(planId: PaidPlanId): string | undefined {
  if (planId === 'pro_monthly') {
    return process.env.RAZORPAY_PLAN_ID_MONTHLY || process.env.RAZORPAY_PLAN_ID;
  }
  if (planId === 'pro_quarterly') {
    return process.env.RAZORPAY_PLAN_ID_QUARTERLY;
  }
  if (planId === 'pro_yearly') {
    return process.env.RAZORPAY_PLAN_ID_YEARLY;
  }
  return undefined;
}

export interface RazorpayConfigStatus {
  configured: boolean;
  keyConfigured: boolean;
  testMode: boolean;
  missingEnvVars: string[];
  configuredPlans: Record<PaidPlanId, boolean>;
}

export function getRazorpayConfigStatus(): RazorpayConfigStatus {
  const missing: string[] = [];
  if (!process.env.RAZORPAY_KEY_ID) missing.push('RAZORPAY_KEY_ID');
  if (!process.env.RAZORPAY_KEY_SECRET) missing.push('RAZORPAY_KEY_SECRET');

  const configuredPlans: Record<PaidPlanId, boolean> = {
    pro_monthly: Boolean(getPlanEnvId('pro_monthly')),
    pro_quarterly: Boolean(getPlanEnvId('pro_quarterly')),
    pro_yearly: Boolean(getPlanEnvId('pro_yearly')),
  };

  if (!configuredPlans.pro_monthly) missing.push('RAZORPAY_PLAN_ID_MONTHLY');
  if (!configuredPlans.pro_quarterly) missing.push('RAZORPAY_PLAN_ID_QUARTERLY');
  if (!configuredPlans.pro_yearly) missing.push('RAZORPAY_PLAN_ID_YEARLY');

  const keyId = process.env.RAZORPAY_KEY_ID || '';
  return {
    configured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET && Object.values(configuredPlans).some(Boolean)),
    keyConfigured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
    testMode: keyId.startsWith('rzp_test_'),
    missingEnvVars: missing,
    configuredPlans,
  };
}

function getAuthHeader(): string {
  const keyId = process.env.RAZORPAY_KEY_ID ?? '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET ?? '';
  return `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`;
}

export async function createRazorpaySubscription(params: {
  userId: string;
  email: string;
  name: string;
  planId: PaidPlanId;
}): Promise<{ id: string; status: string; short_url?: string }> {
  const razorpayPlanId = getPlanEnvId(params.planId);
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET || !razorpayPlanId) {
    throw new Error('RAZORPAY_NOT_CONFIGURED');
  }

  const plan = PLAN_CATALOG[params.planId];
  const response = await fetch(`${RAZORPAY_API_BASE}/subscriptions`, {
    method: 'POST',
    headers: {
      Authorization: getAuthHeader(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      plan_id: razorpayPlanId,
      customer_notify: 1,
      total_count: params.planId === 'pro_yearly' ? 10 : params.planId === 'pro_quarterly' ? 40 : 120,
      notes: {
        userId: params.userId,
        email: params.email,
        planId: params.planId,
        product: `VoiceSpend AI ${plan.name}`,
      },
    }),
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => '');
    throw new Error(`RAZORPAY_CREATE_FAILED: ${response.status} ${errBody.slice(0, 200)}`);
  }

  return (await response.json()) as { id: string; status: string; short_url?: string };
}

export function verifyRazorpayPaymentSignature(params: {
  razorpayPaymentId: string;
  razorpaySubscriptionId: string;
  razorpaySignature: string;
}): boolean {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;
  const payload = `${params.razorpayPaymentId}|${params.razorpaySubscriptionId}`;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  try {
    const expectedBuf = Buffer.from(expected, 'hex');
    const providedBuf = Buffer.from(params.razorpaySignature, 'hex');
    if (expectedBuf.length !== providedBuf.length) return false;
    return crypto.timingSafeEqual(expectedBuf, providedBuf);
  } catch {
    return false;
  }
}

export async function fetchRazorpayPayment(paymentId: string): Promise<{
  id: string;
  status: string;
  amount: number;
  currency: string;
  method?: string;
  error_description?: string;
}> {
  const response = await fetch(`${RAZORPAY_API_BASE}/payments/${encodeURIComponent(paymentId)}`, {
    method: 'GET',
    headers: { Authorization: getAuthHeader() },
  });
  if (!response.ok) {
    throw new Error(`RAZORPAY_PAYMENT_FETCH_FAILED: ${response.status}`);
  }
  return (await response.json()) as {
    id: string;
    status: string;
    amount: number;
    currency: string;
    method?: string;
    error_description?: string;
  };
}

export async function cancelRazorpaySubscription(subscriptionId: string): Promise<void> {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) return;
  const response = await fetch(
    `${RAZORPAY_API_BASE}/subscriptions/${encodeURIComponent(subscriptionId)}/cancel`,
    {
      method: 'POST',
      headers: {
        Authorization: getAuthHeader(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ cancel_at_cycle_end: 1 }),
    }
  );
  if (!response.ok) {
    const errBody = await response.text().catch(() => '');
    throw new Error(`RAZORPAY_CANCEL_FAILED: ${response.status} ${errBody.slice(0, 200)}`);
  }
}

export function verifyRazorpayWebhookSignature(rawBody: Buffer, signatureHeader: string): boolean {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret || !signatureHeader) return false;
  const expected = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');
  try {
    const expectedBuf = Buffer.from(expected, 'hex');
    const providedBuf = Buffer.from(signatureHeader, 'hex');
    if (expectedBuf.length !== providedBuf.length) return false;
    return crypto.timingSafeEqual(expectedBuf, providedBuf);
  } catch {
    return false;
  }
}
