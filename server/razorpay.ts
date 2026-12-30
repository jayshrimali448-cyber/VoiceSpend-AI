import crypto from 'crypto';

const RAZORPAY_API_BASE = 'https://api.razorpay.com/v1';

export interface RazorpayConfigStatus {
  configured: boolean;
  missingEnvVars: string[];
}

export function getRazorpayConfigStatus(): RazorpayConfigStatus {
  const missing: string[] = [];
  if (!process.env.RAZORPAY_KEY_ID) missing.push('RAZORPAY_KEY_ID');
  if (!process.env.RAZORPAY_KEY_SECRET) missing.push('RAZORPAY_KEY_SECRET');
  if (!process.env.RAZORPAY_PLAN_ID) missing.push('RAZORPAY_PLAN_ID');
  return {
    configured: missing.length === 0,
    missingEnvVars: missing,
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
}): Promise<{ id: string; status: string; short_url?: string }> {
  const status = getRazorpayConfigStatus();
  if (!status.configured) {
    const err = new Error('RAZORPAY_NOT_CONFIGURED');
    (err as Error & { missingEnvVars?: string[] }).missingEnvVars = status.missingEnvVars;
    throw err;
  }

  const response = await fetch(`${RAZORPAY_API_BASE}/subscriptions`, {
    method: 'POST',
    headers: {
      Authorization: getAuthHeader(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      plan_id: process.env.RAZORPAY_PLAN_ID,
      customer_notify: 1,
      total_count: 120,
      notes: {
        userId: params.userId,
        email: params.email,
        product: 'VoiceSpend AI Premium',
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
  };
}

export async function cancelRazorpaySubscription(subscriptionId: string): Promise<void> {
  const status = getRazorpayConfigStatus();
  if (!status.configured) return;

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
