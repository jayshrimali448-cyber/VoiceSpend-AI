import { useState } from 'react';
import { Check, Printer, X } from 'lucide-react';
import { apiRequest, ApiError } from '../lib/api';
import { formatCurrency, getT } from '../i18n';
import type { BillingStatusResponse, Language, PaymentLogRecord, PlanId } from '../types';

interface Props {
  tab: 'plans' | 'payments';
  language: Language;
  billing: BillingStatusResponse | null;
  onRefreshBilling: () => Promise<void>;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export function BillingView({ tab, language, billing, onRefreshBilling }: Props) {
  const t = getT(language);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [busyPlan, setBusyPlan] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [invoice, setInvoice] = useState<PaymentLogRecord | null>(null);

  async function subscribe(planId: Exclude<PlanId, 'free'>) {
    setErr(null);
    setMsg(null);
    if (!termsAccepted) {
      setErr('Please accept the recurring payment terms before continuing.');
      return;
    }
    setBusyPlan(planId);
    try {
      const order = await apiRequest<{
        subscriptionId: string;
        keyId: string;
        plan: { name: string; priceInr: number };
        userEmail: string;
        userName: string;
      }>('/api/subscription/create', {
        body: { planId, termsAccepted: true },
      });

      if (!window.Razorpay) {
        setErr('Razorpay Checkout script failed to load. Please check your connection and try again.');
        return;
      }

      const rzp = new window.Razorpay({
        key: order.keyId,
        subscription_id: order.subscriptionId,
        name: 'VoiceSpend AI',
        description: `${order.plan.name} — ₹${order.plan.priceInr}`,
        prefill: { name: order.userName, email: order.userEmail },
        theme: { color: '#2563eb' },
        handler: async (resp: {
          razorpay_payment_id: string;
          razorpay_subscription_id: string;
          razorpay_signature: string;
        }) => {
          try {
            await apiRequest('/api/subscription/verify', {
              body: { planId, ...resp },
            });
            setMsg(`Subscription activated for ${order.plan.name}!`);
            await onRefreshBilling();
          } catch {
            setErr('Payment verification failed on server. Your card was not activated until confirmed.');
          }
        },
      });
      rzp.open();
    } catch (error) {
      if (error instanceof ApiError && error.code === 'RAZORPAY_NOT_CONFIGURED') {
        setErr('Razorpay credentials are not configured yet on the server. See setup instructions below.');
      } else {
        setErr('Could not start Razorpay checkout. Please try again.');
      }
    } finally {
      setBusyPlan(null);
    }
  }

  async function cancelSub() {
    setErr(null);
    setMsg(null);
    setBusyPlan('cancel');
    try {
      await apiRequest('/api/subscription/cancel', { method: 'POST' });
      setMsg('Subscription cancelled. Pro access remains active until the end of your paid period.');
      await onRefreshBilling();
    } catch {
      setErr('Could not cancel subscription right now.');
    } finally {
      setBusyPlan(null);
    }
  }

  if (tab === 'payments') {
    const payments = billing?.payments || [];
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{t.nav.payments}</h1>
          <p className="text-xs text-slate-500 mt-1">Verified billing transactions and downloadable invoices.</p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] overflow-hidden">
          {payments.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">{t.common.noData}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60">
                    <th className="py-3 px-4 font-medium">Date</th>
                    <th className="py-3 px-4 font-medium">Plan</th>
                    <th className="py-3 px-4 font-medium">Payment Ref</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 text-right font-medium">Amount</th>
                    <th className="py-3 px-4 text-right font-medium">Invoice</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {p.createdAt.slice(0, 10)}
                      </td>
                      <td className="py-3 px-4 font-medium capitalize">{p.planId.replace('_', ' ')}</td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-500">{p.razorpayPaymentId}</td>
                      <td className={`py-3 px-4 text-xs font-semibold ${p.status === 'captured' ? 'text-emerald-600' : 'text-red-600'}`}>
                        {p.status}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                        {formatCurrency(p.amount, language)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {p.status === 'captured' && p.invoiceNumber ? (
                          <button
                            type="button"
                            onClick={() => setInvoice(p)}
                            className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                          >
                            View Invoice
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {invoice && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
            <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0d1528] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">Invoice {invoice.invoiceNumber}</h2>
                <button type="button" onClick={() => setInvoice(null)} className="p-1 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="text-sm space-y-1.5 border-t border-b border-slate-200 dark:border-slate-800 py-4">
                <p>Billed to: <strong>{invoice.userName}</strong> ({invoice.email})</p>
                <p>Plan: <span className="capitalize">{invoice.planId.replace('_', ' ')}</span></p>
                <p>Method: {invoice.method}</p>
                <p>Date: {invoice.createdAt.slice(0, 10)}</p>
                <p>Reference: <span className="font-mono text-xs">{invoice.razorpayPaymentId}</span></p>
                <p className="pt-2 text-base font-bold font-mono">Total Paid: {formatCurrency(invoice.amount, language)}</p>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="w-full inline-flex items-center justify-center gap-2 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold cursor-pointer no-print"
              >
                <Printer className="w-4 h-4" /> Print / Save PDF
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  const effectivePlan = billing?.effectivePlan || 'free';
  const rzp = billing?.razorpay;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{t.nav.plans}</h1>
          <p className="text-xs text-slate-500 mt-1">
            Current plan: <strong className="capitalize">{effectivePlan.replace('_', ' ')}</strong>
            {billing?.account.expiresAt ? ` · Valid until ${billing.account.expiresAt.slice(0, 10)}` : ''}
            {billing?.account.status === 'cancelled' ? ' (Cancelled — access retained until end date)' : ''}
          </p>
        </div>
        {effectivePlan !== 'free' && billing?.account.status === 'active' && (
          <button
            type="button"
            disabled={busyPlan === 'cancel'}
            onClick={cancelSub}
            className="px-4 py-2 rounded-lg border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 text-xs font-semibold cursor-pointer"
          >
            Cancel Subscription
          </button>
        )}
      </div>

      {!rzp?.configured && (
        <div className="p-4 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200 space-y-1.5">
          <p className="font-semibold">Razorpay Setup Required for Live Payments</p>
          <p>Add these server environment variables in Settings → Secrets to enable real UPI/card recurring payments:</p>
          <p className="font-mono">
            {(rzp?.missingEnvVars || ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'RAZORPAY_PLAN_ID_MONTHLY', 'RAZORPAY_PLAN_ID_QUARTERLY', 'RAZORPAY_PLAN_ID_YEARLY']).join(', ')}
          </p>
        </div>
      )}

      <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
        <input
          type="checkbox"
          checked={termsAccepted}
          onChange={(e) => setTermsAccepted(e.target.checked)}
          className="mt-0.5"
        />
        <span>
          I understand this is a recurring subscription in INR billed via Razorpay (UPI, cards, net banking). No payment is charged without my confirmation, and I can cancel anytime.
        </span>
      </label>

      {err && <p className="text-sm text-red-600 dark:text-red-400">{err}</p>}
      {msg && <p className="text-sm text-emerald-600 dark:text-emerald-400">{msg}</p>}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {(billing?.catalog || []).map((plan) => {
          const isCurrent = effectivePlan === plan.id;
          return (
            <div
              key={plan.id}
              className={`p-5 rounded-xl border flex flex-col justify-between ${
                isCurrent
                  ? 'border-blue-600 bg-blue-600/[0.04]'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528]'
              }`}
            >
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{plan.name}</h3>
                <p className="mt-2 flex items-baseline gap-1">
                  <span className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                    ₹{plan.priceInr}
                  </span>
                  <span className="text-xs text-slate-500">{plan.intervalLabel}</span>
                </p>
                <ul className="mt-5 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                  <li className="flex gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> {plan.maxExpensesPerMonth ?? 'Unlimited'} expenses/mo</li>
                  <li className="flex gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> {plan.maxGroups ?? 'Unlimited'} friends groups</li>
                  <li className="flex gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> {plan.maxVoicePerMonth ?? 'Unlimited'} voice entries/mo</li>
                  <li className="flex gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> {plan.languagesCount} Indian languages</li>
                  {plan.aiAdvisor && <li className="flex gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> AI Advisor &amp; Bill Scanner</li>}
                  {plan.exportsPdfExcel && <li className="flex gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> Excel &amp; PDF exports</li>}
                </ul>
              </div>
              <div className="mt-6">
                {isCurrent ? (
                  <p className="text-center py-2 text-xs font-semibold text-blue-600 dark:text-blue-400">Current Plan</p>
                ) : plan.id === 'free' ? (
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest('/api/subscription/downgrade', { method: 'POST' });
                      await onRefreshBilling();
                    }}
                    className="w-full py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    Switch to Free
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busyPlan === plan.id}
                    onClick={() => void subscribe(plan.id as Exclude<PlanId, 'free'>)}
                    className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {busyPlan === plan.id ? t.common.loading : `Subscribe — ₹${plan.priceInr}`}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
