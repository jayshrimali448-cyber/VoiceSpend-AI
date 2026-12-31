import { useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { deleteBudget, updateUserProfile, upsertBudget } from '../lib/firestore';
import { formatCurrency, getT } from '../i18n';
import { EXPENSE_CATEGORIES, type BudgetRecord, type Language, type TransactionRecord } from '../types';

interface Props {
  uid: string;
  language: Language;
  monthlyBudget: number;
  savingsTarget: number;
  budgets: BudgetRecord[];
  transactions: TransactionRecord[];
  onRefresh: () => Promise<void>;
}

export function BudgetsView({ uid, language, monthlyBudget, savingsTarget, budgets, transactions, onRefresh }: Props) {
  const t = getT(language);
  const monthKey = new Date().toISOString().slice(0, 7);
  const [overallInput, setOverallInput] = useState(String(monthlyBudget || 15000));
  const [savingsInput, setSavingsInput] = useState(String(savingsTarget || 5000));
  const [catKey, setCatKey] = useState('food');
  const [catLimit, setCatLimit] = useState('');
  const [saving, setSaving] = useState(false);

  const monthTx = useMemo(
    () => transactions.filter((x) => x.date.startsWith(monthKey)),
    [transactions, monthKey]
  );
  const monthSpent = useMemo(() => monthTx.reduce((s, r) => s + r.amount, 0), [monthTx]);
  const spentByCat = useMemo(() => {
    const map: Record<string, number> = {};
    for (const tx of monthTx) map[tx.category] = (map[tx.category] || 0) + tx.amount;
    return map;
  }, [monthTx]);

  async function saveOverall(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await updateUserProfile(uid, {
        monthlyBudget: Number(overallInput) || 0,
        savingsTarget: Number(savingsInput) || 0,
      });
      await onRefresh();
    } finally {
      setSaving(false);
    }
  }

  async function saveCategoryBudget(e: React.FormEvent) {
    e.preventDefault();
    const limit = Number(catLimit);
    if (!Number.isFinite(limit) || limit <= 0) return;
    setSaving(true);
    try {
      await upsertBudget(uid, { scope: 'category', category: catKey, limit, monthKey });
      setCatLimit('');
      await onRefresh();
    } finally {
      setSaving(false);
    }
  }

  const pct = monthlyBudget > 0 ? Math.round((monthSpent / monthlyBudget) * 100) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{t.nav.budgets}</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Set monthly limits, savings targets, and category caps with automatic 50%, 80%, and 100% alerts.
        </p>
      </div>

      {/* Overall Budget Card */}
      <form onSubmit={saveOverall} className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Monthly Budget &amp; Savings Target</h2>
          <span className="text-xs font-mono tabular-nums text-slate-500">{pct}% spent</span>
        </div>
        <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full ${pct >= 100 ? 'bg-red-600' : pct >= 80 ? 'bg-amber-500' : 'bg-blue-600'}`}
            style={{ width: `${Math.min(100, pct)}%` }}
          />
        </div>
        {pct >= 50 && (
          <p className={`text-xs font-medium ${pct >= 100 ? 'text-red-600' : pct >= 80 ? 'text-amber-600' : 'text-blue-600'}`}>
            Alert: {pct}% of your monthly budget ({formatCurrency(monthSpent, language)} of {formatCurrency(monthlyBudget, language)}) is used.
          </p>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div>
            <label className="block text-xs text-slate-500 mb-1">Monthly Spending Limit (₹)</label>
            <input
              type="number"
              min="0"
              value={overallInput}
              onChange={(e) => setOverallInput(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Monthly Savings Target (₹)</label>
            <input
              type="number"
              min="0"
              value={savingsInput}
              onChange={(e) => setSavingsInput(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono tabular-nums"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
          >
            {saving ? t.common.loading : t.common.save}
          </button>
        </div>
      </form>

      {/* Category Budgets */}
      <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] space-y-4">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Category-Wise Budgets</h2>
        <form onSubmit={saveCategoryBudget} className="flex flex-wrap gap-2">
          <select
            value={catKey}
            onChange={(e) => setCatKey(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          >
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>{t.categories[c]}</option>
            ))}
          </select>
          <input
            type="number"
            min="1"
            required
            placeholder="Limit (₹)"
            value={catLimit}
            onChange={(e) => setCatLimit(e.target.value)}
            className="w-36 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono"
          />
          <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-blue-600 text-white text-sm font-semibold cursor-pointer">
            Set Cap
          </button>
        </form>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {budgets.filter((b) => b.scope === 'category').length === 0 ? (
            <p className="text-sm text-slate-500 py-4">No category caps configured yet.</p>
          ) : (
            budgets
              .filter((b) => b.scope === 'category')
              .map((b) => {
                const spent = spentByCat[b.category || ''] || 0;
                const cp = b.limit > 0 ? Math.round((spent / b.limit) * 100) : 0;
                return (
                  <div key={b.id} className="py-3 space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-900 dark:text-white">
                        {t.categories[(b.category || 'others') as keyof typeof t.categories] || b.category}
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {formatCurrency(spent, language)} / {formatCurrency(b.limit, language)} ({cp}%)
                        </span>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteBudget(uid, b.id);
                            await onRefresh();
                          }}
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                          aria-label="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full ${cp >= 100 ? 'bg-red-600' : cp >= 80 ? 'bg-amber-500' : 'bg-blue-600'}`}
                        style={{ width: `${Math.min(100, cp)}%` }}
                      />
                    </div>
                  </div>
                );
              })
          )}
        </div>
      </div>
    </div>
  );
}
