import { ArrowRight, Mic, Plus } from 'lucide-react';
import { TRANSLATIONS, formatCurrency, formatDateLocalized } from '../i18n/translations';
import type { AppView, Expense, ExpenseCategory, Language, MonthlySummary } from '../types';

interface DashboardViewProps {
  language: Language;
  userName: string;
  monthlyBudget: number;
  summary: MonthlySummary;
  expenses: Expense[];
  hasAccess: boolean;
  onNavigate: (view: AppView) => void;
}

const BAR_COLORS: Record<ExpenseCategory, string> = {
  food: 'bg-royal-500',
  transport: 'bg-violet-500',
  groceries: 'bg-purple-500',
  bills: 'bg-blue-400',
  shopping: 'bg-indigo-400',
  health: 'bg-emerald-500',
  entertainment: 'bg-fuchsia-500',
  education: 'bg-cyan-400',
  other: 'bg-slate-400',
};

export function DashboardView({
  language,
  userName,
  monthlyBudget,
  summary,
  expenses,
  hasAccess,
  onNavigate,
}: DashboardViewProps) {
  const t = TRANSLATIONS[language];
  const remaining = monthlyBudget - summary.total;
  const pct = monthlyBudget > 0 ? Math.min(100, Math.round((summary.total / monthlyBudget) * 100)) : 0;
  const isOver = remaining < 0;

  const categoryEntries = Object.entries(summary.byCategory)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const recentExpenses = expenses.slice(0, 6);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {t.dashboard.welcome}, {userName}
          </h1>
          <p className="text-sm text-slate-400">{summary.month}</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('add')}
            className="px-4 py-2 rounded-lg bg-navy-850 hover:bg-navy-800 border border-slate-700 text-slate-100 text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.dashboard.quickAdd}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('voice')}
            className="px-4 py-2 rounded-lg bg-royal-600 hover:bg-royal-700 text-white text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Mic className="w-4 h-4" />
            <span>{t.nav.voice}</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-navy-900 border border-slate-800 rounded-xl p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-400">{t.dashboard.monthSpend}</p>
          <p className="text-2xl font-bold text-white tabular-nums">{formatCurrency(summary.total)}</p>
          <p className="text-xs text-slate-400 tabular-nums">
            {pct}% {t.dashboard.budgetUsed}
          </p>
        </div>

        <div className="bg-navy-900 border border-slate-800 rounded-xl p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-400">{t.dashboard.monthlyBudget}</p>
          <p className="text-2xl font-bold text-white tabular-nums">{formatCurrency(monthlyBudget)}</p>
          <div className="w-full h-1.5 bg-navy-950 rounded-full overflow-hidden mt-2">
            <div
              className={`h-full rounded-full transition-transform ${
                isOver ? 'bg-red-500' : pct >= 80 ? 'bg-amber-500' : 'bg-royal-500'
              }`}
              style={{ width: `${Math.min(100, pct)}%` }}
            />
          </div>
        </div>

        <div className="bg-navy-900 border border-slate-800 rounded-xl p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-400">
            {isOver ? t.dashboard.overBudget : t.dashboard.remaining}
          </p>
          <p className={`text-2xl font-bold tabular-nums ${isOver ? 'text-red-400' : 'text-emerald-400'}`}>
            {formatCurrency(Math.abs(remaining))}
          </p>
          <p className="text-xs text-slate-400">
            {isOver ? t.budget.statusOver : pct >= 80 ? t.budget.statusNear : t.budget.statusHealthy}
          </p>
        </div>

        <div className="bg-navy-900 border border-slate-800 rounded-xl p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-400">{t.dashboard.expenseCount}</p>
          <p className="text-2xl font-bold text-white tabular-nums">{summary.count}</p>
          <p className="text-xs text-slate-400">{summary.month}</p>
        </div>
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Recent Expenses */}
        <section className="lg:col-span-7 bg-navy-900 border border-slate-800 rounded-xl p-6 flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-5">
            <h2 className="text-lg font-semibold text-white">{t.dashboard.recentTitle}</h2>
            {expenses.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="text-xs font-medium text-royal-500 hover:text-blue-400 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{t.dashboard.viewAll}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {recentExpenses.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10 space-y-4">
              <div className="w-12 h-12 rounded-full bg-navy-850 border border-slate-700 flex items-center justify-center">
                <Mic className="w-5 h-5 text-royal-500" />
              </div>
              <div className="space-y-1 max-w-sm">
                <p className="text-sm font-medium text-white">{t.dashboard.emptyTitle}</p>
                <p className="text-xs text-slate-400">{t.dashboard.emptyDesc}</p>
              </div>
              {hasAccess && (
                <button
                  type="button"
                  onClick={() => onNavigate('voice')}
                  className="px-4 py-2 rounded-lg bg-royal-600 hover:bg-royal-700 text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  {t.dashboard.logFirst}
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-800/80">
              {recentExpenses.map((exp) => (
                <div key={exp.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{exp.description}</p>
                    <p className="text-xs text-slate-400 flex items-center gap-1.5">
                      <span>{t.categories[exp.category]}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatDateLocalized(exp.date, language)}</span>
                      {exp.rawSpeech && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{t.history.voiceBadge}</span>
                        </>
                      )}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-white tabular-nums shrink-0">
                    {formatCurrency(exp.amount)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Quick Voice CTA + Category Breakdown */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <section className="bg-navy-900 border border-slate-800 rounded-xl p-6 flex items-center justify-between gap-5">
            <div className="space-y-1.5 min-w-0">
              <h2 className="text-base font-semibold text-white">{t.dashboard.quickVoice}</h2>
              <p className="text-xs text-slate-400 leading-relaxed">{t.dashboard.quickVoiceDesc}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('voice')}
              aria-label={t.voice.tapToSpeak}
              className="w-16 h-16 rounded-full bg-royal-600 hover:bg-royal-700 text-white flex items-center justify-center shrink-0 transition-transform duration-150 hover:scale-105 cursor-pointer"
            >
              <Mic className="w-7 h-7" />
            </button>
          </section>

          <section className="bg-navy-900 border border-slate-800 rounded-xl p-6 flex-1">
            <h2 className="text-base font-semibold text-white mb-4">{t.dashboard.categoryBreakdown}</h2>
            {categoryEntries.length === 0 ? (
              <p className="text-xs text-slate-400">{t.analytics.noData}</p>
            ) : (
              <div className="space-y-3.5">
                {categoryEntries.map(([catKey, amount]) => {
                  const category = catKey as ExpenseCategory;
                  const share = summary.total > 0 ? Math.round((amount / summary.total) * 100) : 0;
                  return (
                    <div key={catKey} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-200 font-medium">{t.categories[category] ?? catKey}</span>
                        <span className="text-slate-400 tabular-nums">
                          {formatCurrency(amount)} · {share}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-navy-950 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${BAR_COLORS[category] ?? 'bg-royal-500'}`}
                          style={{ width: `${Math.max(4, share)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
