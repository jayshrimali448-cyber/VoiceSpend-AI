import { useCallback, useEffect, useState } from 'react';
import { Check, Loader2, Lock, ShieldCheck } from 'lucide-react';
import { TRANSLATIONS, formatCurrency, formatDateLocalized } from '../i18n/translations';
import { ApiError, apiRequest } from '../lib/api';
import type { Language, SubscriptionStatusResponse, UserProfile } from '../types';

interface RazorpayHandlerResponse {
  razorpay_payment_id: string;
  razorpay_subscription_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, cb: () => void) => void;
}

interface RazorpayOptions {
  key: string;
  subscription_id: string;
  name: string;
  description: string;
  prefill: { name: string; email: string };
  theme: { color: string };
  handler: (response: RazorpayHandlerResponse) => void;
  modal: { ondismiss: () => void };
}

interface SubscriptionViewProps {
  language: Language;
  user: UserProfile;
  onUserUpdated: (user: UserProfile) => void;
  onViewHistory: () => void;
}

export function SubscriptionView({
  language,
  user,
  onUserUpdated,
  onViewHistory,
}: SubscriptionViewProps) {
  const t = TRANSLATIONS[language];
  const [statusData, setStatusData] = useState<SubscriptionStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [consentChecked, setConsentChecked] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<SubscriptionStatusResponse>('/api/subscription/status');
      setStatusData(res);
    } catch {
      setError(t.common.serverError);
    } finally {
      setLoading(false);
    }
  }, [t.common.serverError]);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  async function handleSubscribe() {
    setError('');
    setNotice('');

    if (!consentChecked) {
      setError(t.subscription.consentRequiredErr);
      return;
    }

    setProcessing(true);
    try {
      const createRes = await apiRequest<{
        subscriptionId: string;
        keyId: string;
        amountInr: number;
        currency: string;
        userEmail: string;
        userName: string;
      }>('/api/subscription/create', {
        method: 'POST',
        body: { termsAccepted: true },
      });

      const RazorpayCtor = (window as unknown as { Razorpay?: new (opts: RazorpayOptions) => RazorpayInstance })
        .Razorpay;
      if (!RazorpayCtor) {
        setError(t.subscription.paymentFailed);
        setProcessing(false);
        return;
      }

      const rzp = new RazorpayCtor({
        key: createRes.keyId,
        subscription_id: createRes.subscriptionId,
        name: 'VoiceSpend AI',
        description: `${t.subscription.cardTitle} — ₹49 / Month`,
        prefill: {
          name: createRes.userName,
          email: createRes.userEmail,
        },
        theme: { color: '#2563eb' },
        handler: async (paymentResp) => {
          try {
            const verifyRes = await apiRequest<{
              verified: boolean;
              user: UserProfile;
            }>('/api/subscription/verify', {
              method: 'POST',
              body: paymentResp,
            });
            onUserUpdated(verifyRes.user);
            setNotice(t.subscription.verifiedSuccess);
            await loadStatus();
          } catch {
            setError(t.subscription.paymentFailed);
          } finally {
            setProcessing(false);
          }
        },
        modal: {
          ondismiss: () => {
            setProcessing(false);
            setError(t.subscription.cancelledByUser);
          },
        },
      });

      rzp.on('payment.failed', () => {
        setProcessing(false);
        setError(t.subscription.paymentFailed);
      });

      rzp.open();
    } catch (err) {
      setProcessing(false);
      if (err instanceof ApiError && err.code === 'RAZORPAY_NOT_CONFIGURED') {
        await loadStatus();
        setError(t.subscription.setupRequiredTitle);
      } else {
        setError(t.subscription.paymentFailed);
      }
    }
  }

  async function handleCancel() {
    setCancelling(true);
    setError('');
    setNotice('');
    try {
      const res = await apiRequest<{ ok: boolean; user: UserProfile }>('/api/subscription/cancel', {
        method: 'POST',
      });
      onUserUpdated(res.user);
      setShowCancelConfirm(false);
      setNotice(t.subscription.cancelSuccess);
      await loadStatus();
    } catch {
      setError(t.common.serverError);
    } finally {
      setCancelling(false);
    }
  }

  // Defensive guard: never render pricing or card during an active free trial
  if (user.access.inTrial) {
    return null;
  }

  const access = statusData?.access ?? user.access;
  const isActive = access.state === 'active';
  const isCancelledActive = access.state === 'cancelled_active';
  const isExpired = access.state === 'expired';
  const statusLabel = isActive
    ? t.subscription.statusActive
    : isCancelledActive
    ? t.subscription.statusCancelledActive
    : t.subscription.statusExpired;

  if (loading && !statusData) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-400 gap-2 text-sm">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>{t.common.loading}</span>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header banner when trial expired */}
      {isExpired && (
        <div className="space-y-2 text-center max-w-2xl mx-auto">
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight [text-wrap:balance]">
            {t.subscription.expiredMessage}
          </h1>
          <p className="text-sm text-slate-400">{t.subscription.expiredSubtitle}</p>
        </div>
      )}

      {!isExpired && (
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">{t.nav.subscription}</h1>
          <p className="text-sm text-slate-400">{t.subscription.recordsSafeNotice}</p>
        </div>
      )}

      {notice && (
        <div role="status" className="p-4 rounded-xl bg-emerald-950/50 border border-emerald-500/40 text-sm text-emerald-300 flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div role="alert" className="p-4 rounded-xl bg-red-950/40 border border-red-500/40 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Active / Cancelled Management Panel */}
      {(isActive || isCancelledActive) && (
        <section className="bg-navy-900 border border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
            <div className="space-y-1">
              <p className="text-xs text-slate-400">{t.subscription.statusTitle}</p>
              <p className={`text-lg font-semibold ${isActive ? 'text-emerald-400' : 'text-amber-400'}`}>
                {statusLabel}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs text-slate-400">{t.subscription.cardTitle}</p>
              <p className="text-lg font-bold text-white tabular-nums">
                {t.subscription.priceMain} {t.subscription.priceUnit}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div className="space-y-1">
              <p className="text-xs text-slate-400">{t.subscription.startedOnLabel}</p>
              <p className="text-white tabular-nums">
                {formatDateLocalized(access.subscriptionStartDate, language)}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-slate-400">
                {isActive ? t.subscription.nextBillingLabel : t.subscription.accessUntilLabel}
              </p>
              <p className="text-white tabular-nums">
                {formatDateLocalized(access.subscriptionEndDate, language)}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-slate-400">{t.subscription.paymentRefLabel}</p>
              <p className="text-white font-mono text-xs truncate">
                {access.paymentReference || '—'}
              </p>
            </div>
          </div>

          {isActive && !showCancelConfirm && (
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setShowCancelConfirm(true)}
                className="px-4 py-2 rounded-lg bg-navy-850 hover:bg-red-950/60 border border-slate-700 hover:border-red-500/40 text-slate-200 hover:text-red-300 text-sm font-medium cursor-pointer"
              >
                {t.subscription.cancelBtn}
              </button>
            </div>
          )}

          {showCancelConfirm && (
            <div className="p-4 rounded-lg bg-navy-950 border border-amber-500/40 space-y-3">
              <h3 className="text-sm font-semibold text-white">{t.subscription.cancelConfirmTitle}</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{t.subscription.cancelConfirmText}</p>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCancelConfirm(false)}
                  className="px-3.5 py-1.5 rounded-lg bg-navy-850 border border-slate-700 text-slate-200 text-xs font-medium cursor-pointer"
                >
                  {t.subscription.keepPlanBtn}
                </button>
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={handleCancel}
                  className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                >
                  {cancelling && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{t.subscription.cancelConfirmBtn}</span>
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Premium Subscription Card — shown when expired or cancelled */}
      {!isActive && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <section className="lg:col-span-6 rounded-2xl bg-gradient-to-br from-navy-900 via-[#111938] to-[#1e1640] border border-violet-500/35 p-7 flex flex-col justify-between space-y-6">
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-white">{t.subscription.cardTitle}</h2>
                <ShieldCheck className="w-6 h-6 text-violet-400 shrink-0" />
              </div>

              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-bold text-white tabular-nums">{t.subscription.priceMain}</span>
                <span className="text-sm text-slate-300">{t.subscription.priceUnit}</span>
              </div>

              <ul className="space-y-3 pt-2 border-t border-slate-700/60">
                {t.subscription.features.map((feat) => (
                  <li key={feat} className="flex items-center gap-2.5 text-sm text-slate-100">
                    <Check className="w-4 h-4 text-royal-500 shrink-0" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3 pt-2">
              <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer leading-relaxed">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => {
                    setConsentChecked(e.target.checked);
                    setError('');
                  }}
                  className="mt-0.5 accent-royal-600 rounded cursor-pointer"
                />
                <span>{t.subscription.consentCheckbox}</span>
              </label>

              <button
                type="button"
                disabled={processing}
                onClick={handleSubscribe}
                className="w-full py-3 px-4 rounded-lg bg-royal-600 hover:bg-royal-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
              >
                {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                <span>{processing ? t.subscription.processing : t.subscription.subscribeBtn}</span>
              </button>

              <p className="text-xs text-slate-400 text-center">{t.subscription.paymentMethodsNote}</p>
            </div>
          </section>

          <section className="lg:col-span-6 bg-navy-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <h3 className="text-base font-semibold text-white">{t.subscription.recurringDisclosureTitle}</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                {t.subscription.recurringDisclosureText}
              </p>
              <p className="text-xs text-slate-400">{t.subscription.noAutoChargeNote}</p>
            </div>

            {/* Razorpay setup instructions when credentials are not configured on the server */}
            {statusData && !statusData.configured && (
              <div className="p-4 rounded-xl bg-navy-950 border border-amber-500/40 space-y-2.5 text-xs">
                <p className="font-semibold text-amber-400">{t.subscription.setupRequiredTitle}</p>
                <p className="text-slate-300">{t.subscription.setupRequiredDesc}</p>
                <ol className="list-decimal list-inside space-y-1 text-slate-300">
                  <li>{t.subscription.setupStep1}</li>
                  <li>{t.subscription.setupStep2}</li>
                  <li>{t.subscription.setupStep3}</li>
                </ol>
                {statusData.missingEnvVars.length > 0 && (
                  <p className="text-slate-400 pt-1">
                    {t.subscription.missingVarsLabel}{' '}
                    <span className="font-mono text-amber-300">
                      {statusData.missingEnvVars.join(', ')}
                    </span>
                  </p>
                )}
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-800">
              <p className="text-xs text-slate-400">{t.subscription.recordsSafeNotice}</p>
              <button
                type="button"
                onClick={onViewHistory}
                className="text-xs font-medium text-royal-500 hover:text-blue-400 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.nav.history}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Payment History */}
      <section className="bg-navy-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-800">
          <h2 className="text-base font-semibold text-white">{t.subscription.paymentHistoryTitle}</h2>
        </div>

        {!statusData || statusData.payments.length === 0 ? (
          <p className="p-6 text-sm text-slate-400">{t.subscription.noPayments}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs font-medium text-slate-400">
                  <th className="py-3 px-4">{t.subscription.colDate}</th>
                  <th className="py-3 px-4">{t.subscription.colMethod}</th>
                  <th className="py-3 px-4">{t.subscription.colReference}</th>
                  <th className="py-3 px-4">{t.subscription.colStatus}</th>
                  <th className="py-3 px-4 text-right">{t.subscription.colAmount}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {statusData.payments.map((pay) => (
                  <tr key={pay.id}>
                    <td className="py-3 px-4 text-slate-300 tabular-nums whitespace-nowrap">
                      {formatDateLocalized(pay.createdAt, language)}
                    </td>
                    <td className="py-3 px-4 text-slate-300 uppercase text-xs">{pay.method}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-400">{pay.razorpayPaymentId}</td>
                    <td className="py-3 px-4 text-xs text-emerald-400">{pay.status}</td>
                    <td className="py-3 px-4 text-right font-semibold text-white tabular-nums">
                      {formatCurrency(pay.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
