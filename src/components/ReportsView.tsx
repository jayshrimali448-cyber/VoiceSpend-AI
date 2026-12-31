import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download, Printer } from 'lucide-react';
import { exportRowsToCsv, exportSheetsToExcel, printReportPdf } from '../lib/exports';
import { formatCurrency, getT } from '../i18n';
import type { IncomeRecord, Language, PageId, PlanId, TransactionRecord } from '../types';

type Period = 'daily' | 'weekly' | 'monthly' | 'yearly';

interface Props {
  language: Language;
  planId: PlanId;
  isAdmin: boolean;
  transactions: TransactionRecord[];
  income: IncomeRecord[];
  onNavigate: (page: PageId) => void;
}

export function ReportsView({ language, planId, isAdmin, transactions, income, onNavigate }: Props) {
  const t = getT(language);
  const [period, setPeriod] = useState<Period>('monthly');
  const canExportPro = planId !== 'free' || isAdmin;
  const todayStr = new Date().toISOString().slice(0, 10);

  const bounds = useMemo(() => {
    const now = new Date();
    if (period === 'daily') return { start: todayStr, end: todayStr };
    if (period === 'weekly') {
      const s = new Date(now);
      s.setDate(now.getDate() - 6);
      return { start: s.toISOString().slice(0, 10), end: todayStr };
    }
    if (period === 'monthly') {
      return { start: `${todayStr.slice(0, 7)}-01`, end: todayStr };
    }
    return { start: `${todayStr.slice(0, 4)}-01-01`, end: `${todayStr.slice(0, 4)}-12-31` };
  }, [period, todayStr]);

  const txList = useMemo(
    () => transactions.filter((x) => x.date >= bounds.start && x.date <= bounds.end),
    [transactions, bounds]
  );
  const incList = useMemo(
    () => income.filter((x) => x.date >= bounds.start && x.date <= bounds.end),
    [income, bounds]
  );

  const totalInc = incList.reduce((s, r) => s + r.amount, 0);
  const totalExp = txList.reduce((s, r) => s + r.amount, 0);
  const savings = totalInc - totalExp;

  const byCat = useMemo(() => {
    const map: Record<string, number> = {};
    for (const tx of txList) map[tx.category] = (map[tx.category] || 0) + tx.amount;
    return Object.entries(map)
      .map(([k, v]) => ({ category: t.categories[k as keyof typeof t.categories] || k, amount: Math.round(v) }))
      .sort((a, b) => b.amount - a.amount);
  }, [txList, t]);

  function handleExcel() {
    exportSheetsToExcel(`voicespend-report-${period}-${todayStr}.xlsx`, [
      {
        name: 'Summary',
        rows: [
          { Metric: 'Period Start', Value: bounds.start },
          { Metric: 'Period End', Value: bounds.end },
          { Metric: 'Total Income (INR)', Value: totalInc },
          { Metric: 'Total Expenses (INR)', Value: totalExp },
          { Metric: 'Net Savings (INR)', Value: savings },
        ],
      },
      {
        name: 'Expenses',
        rows: txList.map((tx) => ({
          Date: tx.date,
          Description: tx.description,
          Category: tx.category,
          PaymentMethod: tx.paymentMethod,
          Amount: tx.amount,
          Notes: tx.notes || '',
        })),
      },
      {
        name: 'Income',
        rows: incList.map((r) => ({
          Date: r.date,
          Description: r.description,
          Source: r.source,
          Amount: r.amount,
        })),
      },
    ]);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{t.nav.reports}</h1>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {bounds.start} — {bounds.end}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={() =>
              exportRowsToCsv(
                `voicespend-expenses-${period}.csv`,
                txList.map((tx) => ({
                  Date: tx.date,
                  Description: tx.description,
                  Category: tx.category,
                  PaymentMethod: tx.paymentMethod,
                  Amount: tx.amount,
                }))
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> {t.common.exportCsv}
          </button>
          {canExportPro ? (
            <>
              <button
                type="button"
                onClick={handleExcel}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> {t.common.exportExcel}
              </button>
              <button
                type="button"
                onClick={printReportPdf}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> {t.common.exportPdf}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('plans')}
              className="px-3 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer"
            >
              Upgrade for Excel / PDF
            </button>
          )}
        </div>
      </div>

      <div className="inline-flex gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 no-print">
        {(['daily', 'weekly', 'monthly', 'yearly'] as Period[]).map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setPeriod(p)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize cursor-pointer ${
              period === p ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {p}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528]">
          <p className="text-xs text-slate-500">Income</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatCurrency(totalInc, language)}
          </p>
        </div>
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528]">
          <p className="text-xs text-slate-500">Expenses</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-red-600 dark:text-red-400">
            {formatCurrency(totalExp, language)}
          </p>
        </div>
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528]">
          <p className="text-xs text-slate-500">Savings</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-blue-600 dark:text-blue-400">
            {formatCurrency(savings, language)}
          </p>
        </div>
      </div>

      <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528]">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">Category-Wise Breakdown</h2>
        {byCat.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">{t.common.noData}</p>
        ) : (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byCat}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                <XAxis dataKey="category" tick={{ fontSize: 12, fill: '#94a3b8' }} />
                <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} />
                <Tooltip formatter={(val: unknown) => formatCurrency(Number(val), language)} />
                <Bar dataKey="amount" fill="#dc2626" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
