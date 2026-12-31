import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Mic, Receipt } from 'lucide-react';
import { formatCurrency, formatDateLocalized, getT } from '../i18n';
import type {
  GroupRecord,
  IncomeRecord,
  Language,
  PageId,
  ReminderRecord,
  TransactionRecord,
} from '../types';

type DateRangeKey = 'today' | 'week' | 'month' | 'lastMonth' | 'year' | 'custom';

const PIE_COLORS = ['#ef4444', '#f97316', '#3b82f6', '#10b981', '#8b5cf6', '#eab308', '#06b6d4', '#ec4899'];

interface Props {
  language: Language;
  transactions: TransactionRecord[];
  income: IncomeRecord[];
  groups: GroupRecord[];
  reminders: ReminderRecord[];
  monthlyBudget: number;
  onNavigate: (page: PageId) => void;
}

export function MainDashboard({
  language,
  transactions,
  income,
  groups,
  reminders,
  monthlyBudget,
  onNavigate,
}: Props) {
  const t = getT(language);
  const [range, setRange] = useState<DateRangeKey>('month');
  const todayStr = new Date().toISOString().slice(0, 10);
  const [customStart, setCustomStart] = useState(`${todayStr.slice(0, 7)}-01`);
  const [customEnd, setCustomEnd] = useState(todayStr);

  const dateBounds = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const pad = (n: number) => String(n).padStart(2, '0');
    if (range === 'today') return { start: todayStr, end: todayStr };
    if (range === 'week') {
      const start = new Date(now);
      start.setDate(now.getDate() - 6);
      return { start: start.toISOString().slice(0, 10), end: todayStr };
    }
    if (range === 'month') {
      return { start: `${y}-${pad(m + 1)}-01`, end: todayStr };
    }
    if (range === 'lastMonth') {
      const prev = new Date(y, m - 1, 1);
      const last = new Date(y, m, 0);
      return {
        start: `${prev.getFullYear()}-${pad(prev.getMonth() + 1)}-01`,
        end: `${last.getFullYear()}-${pad(last.getMonth() + 1)}-${pad(last.getDate())}`,
      };
    }
    if (range === 'year') {
      return { start: `${y}-01-01`, end: `${y}-12-31` };
    }
    return { start: customStart, end: customEnd };
  }, [range, todayStr, customStart, customEnd]);

  const filteredTx = useMemo(
    () => transactions.filter((x) => x.date >= dateBounds.start && x.date <= dateBounds.end),
    [transactions, dateBounds]
  );
  const filteredInc = useMemo(
    () => income.filter((x) => x.date >= dateBounds.start && x.date <= dateBounds.end),
    [income, dateBounds]
  );

  const totalIncome = useMemo(() => filteredInc.reduce((s, r) => s + r.amount, 0), [filteredInc]);
  const totalExpenses = useMemo(() => filteredTx.reduce((s, r) => s + r.amount, 0), [filteredTx]);
  const allTimeIncome = useMemo(() => income.reduce((s, r) => s + r.amount, 0), [income]);
  const allTimeExpenses = useMemo(() => transactions.reduce((s, r) => s + r.amount, 0), [transactions]);
  const totalBalance = allTimeIncome - allTimeExpenses;
  const netSavings = totalIncome - totalExpenses;
  const remainingBudget = monthlyBudget - totalExpenses;
  const budgetPct = monthlyBudget > 0 ? Math.min(100, Math.round((totalExpenses / monthlyBudget) * 100)) : 0;

  const categoryData = useMemo(() => {
    const map: Record<string, number> = {};
    for (const tx of filteredTx) {
      map[tx.category] = (map[tx.category] || 0) + tx.amount;
    }
    return Object.entries(map)
      .map(([key, value]) => ({ name: t.categories[key as keyof typeof t.categories] || key, key, value: Math.round(value) }))
      .sort((a, b) => b.value - a.value);
  }, [filteredTx, t]);

  // Last 6 months series
  const monthlySeries = useMemo(() => {
    const out: Array<{ month: string; income: number; expense: number; savings: number }> = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-IN', { month: 'short' });
      const inc = income.filter((r) => r.date.startsWith(key)).reduce((s, r) => s + r.amount, 0);
      const exp = transactions.filter((r) => r.date.startsWith(key)).reduce((s, r) => s + r.amount, 0);
      out.push({ month: label, income: Math.round(inc), expense: Math.round(exp), savings: Math.round(inc - exp) });
    }
    return out;
  }, [income, transactions]);

  const upcomingReminders = useMemo(
    () => reminders.filter((r) => !r.paid).slice(0, 4),
    [reminders]
  );

  const topCategory = categoryData[0];

  const insights = useMemo(() => {
    const list: string[] = [];
    if (topCategory) {
      list.push(
        `Top spending category in this period is ${topCategory.name} (${formatCurrency(topCategory.value, language)}).`
      );
    }
    if (monthlyBudget > 0 && budgetPct >= 80) {
      list.push(
        budgetPct >= 100
          ? `Budget alert: You reached ${budgetPct}% of your ${formatCurrency(monthlyBudget, language)} budget.`
          : `Budget alert: ${budgetPct}% of your monthly budget has been used.`
      );
    }
    if (totalIncome > 0) {
      const savingsRate = Math.round(((totalIncome - totalExpenses) / totalIncome) * 100);
      list.push(`Current period savings rate is ${savingsRate}%.`);
    }
    if (list.length === 0) {
      list.push('Log your first income and expense entries to unlock live spending insights.');
    }
    return list;
  }, [topCategory, monthlyBudget, budgetPct, totalIncome, totalExpenses, language]);

  return (
    <div className="space-y-6">
      {/* Header + Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{t.dashboard.title}</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {formatDateLocalized(dateBounds.start, language)} — {formatDateLocalized(dateBounds.end, language)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
            {(
              [
                ['today', t.dashboard.rangeToday],
                ['week', t.dashboard.rangeWeek],
                ['month', t.dashboard.rangeMonth],
                ['lastMonth', t.dashboard.rangeLastMonth],
                ['year', t.dashboard.rangeYear],
                ['custom', t.dashboard.rangeCustom],
              ] as Array<[DateRangeKey, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setRange(key)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  range === key
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {range === 'custom' && (
            <div className="flex items-center gap-2 text-xs">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
              <span>–</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528]">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.dashboard.totalBalance}</p>
          <p className="mt-1.5 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {formatCurrency(totalBalance, language)}
          </p>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528]">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.dashboard.monthlyIncome}</p>
          <p className="mt-1.5 text-xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatCurrency(totalIncome, language)}
          </p>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528]">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.dashboard.monthlyExpenses}</p>
          <p className="mt-1.5 text-xl font-bold font-mono tabular-nums text-red-600 dark:text-red-400">
            {formatCurrency(totalExpenses, language)}
          </p>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528]">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.dashboard.totalSavings}</p>
          <p className="mt-1.5 text-xl font-bold font-mono tabular-nums text-blue-600 dark:text-blue-400">
            {formatCurrency(netSavings, language)}
          </p>
        </div>
        <div className="col-span-2 lg:col-span-1 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528]">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.dashboard.remainingBudget}</p>
          <p
            className={`mt-1.5 text-xl font-bold font-mono tabular-nums ${
              remainingBudget < 0 ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-white'
            }`}
          >
            {formatCurrency(remainingBudget, language)}
          </p>
        </div>
      </div>

      {/* Quick Action Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => onNavigate('voice')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
        >
          <Mic className="w-4 h-4" />
          {t.nav.voice}
        </button>
        <button
          type="button"
          onClick={() => onNavigate('scanner')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <Receipt className="w-4 h-4" />
          {t.nav.scanner}
        </button>
        <button
          type="button"
          onClick={() => onNavigate('expenses')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          {t.common.add} {t.nav.expenses}
        </button>
      </div>

      {/* Budget Progress */}
      <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{t.dashboard.budgetProgress}</h2>
          <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
            {formatCurrency(totalExpenses, language)} / {formatCurrency(monthlyBudget, language)} ({budgetPct}%)
          </span>
        </div>
        <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full transition-all ${
              budgetPct >= 100 ? 'bg-red-600' : budgetPct >= 80 ? 'bg-amber-500' : 'bg-blue-600'
            }`}
            style={{ width: `${Math.min(100, budgetPct)}%` }}
          />
        </div>
        {budgetPct >= 50 && (
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
            {budgetPct >= 100
              ? 'Warning: 100% of your budget limit has been reached.'
              : budgetPct >= 80
              ? 'Heads up: You have crossed 80% of your budget limit.'
              : 'Note: You have passed 50% of your budget limit.'}
          </p>
        )}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528]">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">{t.dashboard.incomeVsExpense}</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#94a3b8' }} />
                <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} />
                <Tooltip formatter={(val: unknown) => formatCurrency(Number(val), language)} />
                <Bar dataKey="income" name={t.dashboard.monthlyIncome} fill="#16a34a" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expense" name={t.dashboard.monthlyExpenses} fill="#dc2626" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528]">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">{t.dashboard.expenseCategories}</h2>
          {categoryData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-500">{t.common.noData}</div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={categoryData} dataKey="value" nameKey="name" innerRadius={52} outerRadius={84} paddingAngle={2}>
                    {categoryData.map((item, i) => (
                      <Cell key={item.key} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: unknown) => formatCurrency(Number(val), language)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528]">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">{t.dashboard.savingsTrend}</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#94a3b8' }} />
                <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} />
                <Tooltip formatter={(val: unknown) => formatCurrency(Number(val), language)} />
                <Line type="monotone" dataKey="savings" name={t.dashboard.totalSavings} stroke="#2563eb" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] space-y-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-2">{t.dashboard.aiInsights}</h2>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
              {insights.map((ins) => (
                <li key={ins} className="leading-relaxed">• {ins}</li>
              ))}
            </ul>
          </div>
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.dashboard.friendsSummary}</p>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">{groups.length} active group{groups.length === 1 ? '' : 's'}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('groups')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Open <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Row: Recent Transactions + Reminders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{t.dashboard.recentTransactions}</h2>
            <button
              type="button"
              onClick={() => onNavigate('expenses')}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              View all
            </button>
          </div>
          {filteredTx.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">{t.common.noData}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                    <th className="pb-2 pr-3 font-medium">{t.common.date}</th>
                    <th className="pb-2 pr-3 font-medium">{t.common.description}</th>
                    <th className="pb-2 pr-3 font-medium">{t.common.category}</th>
                    <th className="pb-2 text-right font-medium">{t.common.amount}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {filteredTx.slice(0, 8).map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-2.5 pr-3 text-xs text-slate-500 whitespace-nowrap tabular-nums">
                        {formatDateLocalized(tx.date, language)}
                      </td>
                      <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-slate-100">{tx.description}</td>
                      <td className="py-2.5 pr-3 text-xs text-slate-500 dark:text-slate-400">
                        {t.categories[tx.category] || tx.category} · {t.paymentMethods[tx.paymentMethod] || tx.paymentMethod}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-red-600 dark:text-red-400 whitespace-nowrap">
                        -{formatCurrency(tx.amount, language)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{t.dashboard.upcomingReminders}</h2>
            <button
              type="button"
              onClick={() => onNavigate('reminders')}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Manage
            </button>
          </div>
          {upcomingReminders.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">{t.common.noData}</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {upcomingReminders.map((rem) => (
                <div key={rem.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{rem.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      Due {formatDateLocalized(rem.dueDate, language)}
                    </p>
                  </div>
                  <p className="text-sm font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                    {formatCurrency(rem.amount, language)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
