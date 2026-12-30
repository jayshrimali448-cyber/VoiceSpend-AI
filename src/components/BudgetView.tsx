import { useState, type FormEvent } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { TRANSLATIONS, formatCurrency } from '../i18n/translations';
import { apiRequest } from '../lib/api';
import type { ExpenseCategory, Language, MonthlySummary, UserProfile } from '../types';

interface BudgetViewProps {
  language: Language;
  monthlyBudget: number;
  summary: MonthlySummary;
  onUserUpdated: (user: UserProfile) => void;
}

export function BudgetView({ language, monthlyBudget, summary, onUserUpdated }: BudgetViewProps) {
  const t = TRANSLATIONS[language];
  const [limitInput, setLimitInput] = useState(String(monthlyBudget));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const remaining = monthlyBudget - summary.total;
  const pct = monthlyBudget > 0 ? Math.round((summary.total / monthlyBudget) * 100) : 0;
  const isOver = remaining < 0;

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    const num = Number(limitInput);
    if (!Number.isFinite(num) || num < 0) {
      setError(t.expenseForm.invalidAmount);
      return;
    }
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      const res = await apiRequest<{ user: UserProfile }>('/api/settings', {
        method: 'PATCH',
        body: { monthlyBudget: Math.round(num) },
      });
      onUserUpdated(res.user);
      setSaved(true);
    } catch {
      setError(t.common.serverError);
    } finally {
      setSaving(false);
    }
  }

  const categoryRows = Object.entries(summary.byCategory).sort((a, b) => b[1] - a[1]);

  return (
    <div className="max-w-3xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">{t.budget.title}</h1>
        <p className="text-sm text-slate-400">{t.budget.subtitle}</p>
      </div>

      {/* Overview Card */}
      <section className="bg-navy-900 border border-slate-800 rounded-xl p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <p className="text-xs text-slate-400">{t.budget.spentSoFar}</p>
            <p className="text-2xl font-bold text-white tabular-nums">{formatCurrency(summary.total)}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-slate-400">{t.dashboard.monthlyBudget}</p>
            <p className="text-2xl font-bold text-white tabular-nums">{formatCurrency(monthlyBudget)}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-slate-400">
              {isOver ? t.budget.exceededBy : t.budget.remainingLabel}
            </p>
            <p className={`text-2xl font-bold tabular-nums ${isOver ? 'text-red-400' : 'text-emerald-400'}`}>
              {formatCurrency(Math.abs(remaining))}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300 font-medium">
              {isOver ? t.budget.statusOver : pct >= 80 ? t.budget.statusNear : t.budget.statusHealthy}
            </span>
            <span className="text-slate-400 tabular-nums">
              {pct}% {t.budget.percentUsed}
            </span>
          </div>
          <div className="w-full h-2.5 bg-navy-950 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${
                isOver ? 'bg-red-500' : pct >= 80 ? 'bg-amber-500' : 'bg-royal-500'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
            />
          </div>
        </div>

        <form onSubmit={handleSave} className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row sm:items-end gap-3">
          <div className="space-y-1.5 flex-1">
            <label htmlFor="budget-limit" className="block text-xs font-medium text-slate-300">
              {t.budget.monthlyLimitLabel}
            </label>
            <input
              id="budget-limit"
              type="number"
              min="0"
              step="100"
              value={limitInput}
              onChange={(e) => {
                setLimitInput(e.target.value);
                setSaved(false);
              }}
              className="w-full px-3.5 py-2 rounded-lg bg-navy-950 border border-slate-700 text-white text-sm tabular-nums focus:border-royal-500"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-lg bg-royal-600 hover:bg-royal-700 text-white text-sm font-medium flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <Check className="w-4 h-4" /> : null}
            <span>{saving ? t.budget.saving : t.budget.saveBudgetBtn}</span>
          </button>
        </form>

        {error && <p className="text-sm text-red-400">{error}</p>}
        {saved && <p className="text-sm text-emerald-400">{t.budget.savedSuccess}</p>}
      </section>

      {/* Category breakdown */}
      <section className="bg-navy-900 border border-slate-800 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-white">{t.budget.categoryTargets}</h2>
        {categoryRows.length === 0 ? (
          <p className="text-sm text-slate-400">{t.analytics.noData}</p>
        ) : (
          <div className="divide-y divide-slate-800/70">
            {categoryRows.map(([catKey, amount]) => {
              const cat = catKey as ExpenseCategory;
              const share = monthlyBudget > 0 ? Math.round((amount / monthlyBudget) * 100) : 0;
              return (
                <div key={catKey} className="py-3 flex items-center justify-between gap-4 text-sm">
                  <span className="text-slate-200">{t.categories[cat] ?? catKey}</span>
                  <div className="text-right tabular-nums">
                    <span className="font-semibold text-white">{formatCurrency(amount)}</span>
                    <span className="text-xs text-slate-400 ml-2">({share}%)</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
