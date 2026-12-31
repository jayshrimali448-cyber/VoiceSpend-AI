import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { addIncome, deleteIncome } from '../lib/firestore';
import { formatCurrency, formatDateLocalized, getT } from '../i18n';
import {
  INCOME_SOURCES,
  PAYMENT_METHODS,
  type IncomeRecord,
  type IncomeSource,
  type Language,
  type PaymentMethod,
} from '../types';

interface Props {
  uid: string;
  language: Language;
  income: IncomeRecord[];
  onRefresh: () => Promise<void>;
}

export function IncomeView({ uid, language, income, onRefresh }: Props) {
  const t = getT(language);
  const todayIso = new Date().toISOString().slice(0, 10);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<{
    amount: string;
    source: IncomeSource;
    description: string;
    date: string;
    recurring: boolean;
    frequency: 'monthly' | 'weekly' | 'yearly' | 'once';
    paymentMethod: PaymentMethod;
    notes: string;
  }>({
    amount: '',
    source: 'salary',
    description: '',
    date: todayIso,
    recurring: false,
    frequency: 'monthly',
    paymentMethod: 'bank_transfer',
    notes: '',
  });

  const totalIncome = useMemo(() => income.reduce((s, r) => s + r.amount, 0), [income]);
  const bySource = useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of income) {
      map[r.source] = (map[r.source] || 0) + r.amount;
    }
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [income]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const amt = Number(form.amount);
    if (!Number.isFinite(amt) || amt <= 0) return;
    setSaving(true);
    try {
      await addIncome(uid, {
        amount: amt,
        source: form.source,
        description: form.description || t.incomeSources[form.source],
        date: form.date,
        recurring: form.recurring,
        frequency: form.recurring ? form.frequency : 'once',
        paymentMethod: form.paymentMethod,
        notes: form.notes,
      });
      setShowForm(false);
      setForm({ ...form, amount: '', description: '', notes: '' });
      await onRefresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{t.nav.income}</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
            Total recorded: <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{formatCurrency(totalIncome, language)}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {t.common.add} Income
        </button>
      </div>

      {/* Analytics by Source */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {INCOME_SOURCES.map((src) => {
          const val = bySource.find(([k]) => k === src)?.[1] || 0;
          return (
            <div key={src} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528]">
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.incomeSources[src]}</p>
              <p className="mt-1 text-base font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                {formatCurrency(val, language)}
              </p>
            </div>
          );
        })}
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="p-5 rounded-xl border border-emerald-500/40 bg-white dark:bg-[#0d1528] space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs text-slate-500 mb-1">{t.common.amount}</label>
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Source</label>
              <select
                value={form.source}
                onChange={(e) => setForm({ ...form, source: e.target.value as IncomeSource })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              >
                {INCOME_SOURCES.map((s) => (
                  <option key={s} value={s}>{t.incomeSources[s]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">{t.common.paymentMethod}</label>
              <select
                value={form.paymentMethod}
                onChange={(e) => setForm({ ...form, paymentMethod: e.target.value as PaymentMethod })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>{t.paymentMethods[pm]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">{t.common.date}</label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder={t.common.description}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
            <div className="flex items-center gap-3 text-sm">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.recurring}
                  onChange={(e) => setForm({ ...form, recurring: e.target.checked })}
                />
                <span>Recurring income</span>
              </label>
              {form.recurring && (
                <select
                  value={form.frequency}
                  onChange={(e) => setForm({ ...form, frequency: e.target.value as 'monthly' | 'weekly' | 'yearly' })}
                  className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                >
                  <option value="monthly">Monthly</option>
                  <option value="weekly">Weekly</option>
                  <option value="yearly">Yearly</option>
                </select>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
            >
              {saving ? t.common.loading : t.common.save}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm cursor-pointer">
              {t.common.cancel}
            </button>
          </div>
        </form>
      )}

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] overflow-hidden">
        {income.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">{t.common.noData}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60">
                  <th className="py-3 px-4 font-medium">{t.common.date}</th>
                  <th className="py-3 px-4 font-medium">{t.common.description}</th>
                  <th className="py-3 px-4 font-medium">Source</th>
                  <th className="py-3 px-4 text-right font-medium">{t.common.amount}</th>
                  <th className="py-3 px-4 text-right font-medium">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {income.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {formatDateLocalized(item.date, language)}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900 dark:text-slate-100">{item.description}</p>
                      {item.recurring && (
                        <p className="text-xs text-slate-500">Recurring · {item.frequency}</p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">{t.incomeSources[item.source]}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                      +{formatCurrency(item.amount, language)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteIncome(uid, item.id);
                          await onRefresh();
                        }}
                        className="p-1.5 text-slate-500 hover:text-red-600 cursor-pointer"
                        aria-label="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
