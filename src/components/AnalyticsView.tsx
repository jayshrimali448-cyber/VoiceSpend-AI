import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TRANSLATIONS, formatCurrency } from '../i18n/translations';
import type { Expense, ExpenseCategory, Language, MonthlySummary } from '../types';

interface AnalyticsViewProps {
  language: Language;
  expenses: Expense[];
  summary: MonthlySummary;
}

const CHART_COLORS = ['#2563eb', '#8b5cf6', '#a855f7', '#38bdf8', '#6366f1', '#10b981', '#ec4899', '#14b8a6', '#94a3b8'];

export function AnalyticsView({ language, expenses, summary }: AnalyticsViewProps) {
  const t = TRANSLATIONS[language];

  const monthExpenses = useMemo(
    () => expenses.filter((e) => e.date.startsWith(summary.month)),
    [expenses, summary.month]
  );

  const dailyData = useMemo(() => {
    const map = new Map<string, number>();
    for (const exp of monthExpenses) {
      map.set(exp.date, (map.get(exp.date) ?? 0) + exp.amount);
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, amount]) => ({
        day: date.slice(8),
        amount: Math.round(amount * 100) / 100,
      }));
  }, [monthExpenses]);

  const categoryData = useMemo(() => {
    return Object.entries(summary.byCategory)
      .sort((a, b) => b[1] - a[1])
      .map(([key, value]) => ({
        name: t.categories[key as ExpenseCategory] ?? key,
        value: Math.round(value * 100) / 100,
      }));
  }, [summary.byCategory, t.categories]);

  const daysPassed = Math.max(1, new Date().getDate());
  const avgPerDay = Math.round(summary.total / daysPassed);
  const topCategoryName = categoryData.length > 0 ? categoryData[0].name : '—';

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">{t.analytics.title}</h1>
        <p className="text-sm text-slate-400">{t.analytics.subtitle}</p>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-navy-900 border border-slate-800 rounded-xl p-5 space-y-1">
          <p className="text-xs text-slate-400">{t.analytics.totalMonth}</p>
          <p className="text-2xl font-bold text-white tabular-nums">{formatCurrency(summary.total)}</p>
        </div>
        <div className="bg-navy-900 border border-slate-800 rounded-xl p-5 space-y-1">
          <p className="text-xs text-slate-400">{t.analytics.avgPerDay}</p>
          <p className="text-2xl font-bold text-white tabular-nums">{formatCurrency(avgPerDay)}</p>
        </div>
        <div className="bg-navy-900 border border-slate-800 rounded-xl p-5 space-y-1">
          <p className="text-xs text-slate-400">{t.analytics.topCategory}</p>
          <p className="text-xl font-bold text-white truncate">{topCategoryName}</p>
        </div>
        <div className="bg-navy-900 border border-slate-800 rounded-xl p-5 space-y-1">
          <p className="text-xs text-slate-400">{t.analytics.transactions}</p>
          <p className="text-2xl font-bold text-white tabular-nums">{summary.count}</p>
        </div>
      </div>

      {monthExpenses.length === 0 ? (
        <div className="bg-navy-900 border border-slate-800 rounded-xl p-12 text-center text-sm text-slate-400">
          {t.analytics.noData}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <section className="lg:col-span-7 bg-navy-900 border border-slate-800 rounded-xl p-6">
            <h2 className="text-base font-semibold text-white mb-4">{t.analytics.dailySpending}</h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} width={52} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0b1224',
                      border: '1px solid #1f2e52',
                      borderRadius: '8px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                    formatter={(value) => [formatCurrency(Number(value ?? 0)), t.dashboard.monthSpend]}
                  />
                  <Bar dataKey="amount" fill="#2563eb" radius={[6, 6, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="lg:col-span-5 bg-navy-900 border border-slate-800 rounded-xl p-6 flex flex-col">
            <h2 className="text-base font-semibold text-white mb-4">{t.analytics.categoryShare}</h2>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={2}
                  >
                    {categoryData.map((entry, idx) => (
                      <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0b1224',
                      border: '1px solid #1f2e52',
                      borderRadius: '8px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                    formatter={(value) => [formatCurrency(Number(value ?? 0)), '']}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4 space-y-2 text-xs">
              {categoryData.map((entry, idx) => (
                <div key={entry.name} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                    />
                    <span className="text-slate-300 truncate">{entry.name}</span>
                  </div>
                  <span className="text-white font-medium tabular-nums shrink-0">
                    {formatCurrency(entry.value)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
