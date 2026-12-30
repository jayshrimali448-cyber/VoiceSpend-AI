import { useMemo, useState } from 'react';
import { Download, Search, Trash2 } from 'lucide-react';
import { TRANSLATIONS, formatCurrency, formatDateLocalized } from '../i18n/translations';
import { ApiError, apiRequest } from '../lib/api';
import { CATEGORY_LIST, type Expense, type ExpenseCategory, type Language } from '../types';

interface HistoryViewProps {
  language: Language;
  expenses: Expense[];
  hasAccess: boolean;
  onExpenseDeleted: () => Promise<void>;
  onSubscriptionRequired: () => void;
}

export function HistoryView({
  language,
  expenses,
  hasAccess,
  onExpenseDeleted,
  onSubscriptionRequired,
}: HistoryViewProps) {
  const t = TRANSLATIONS[language];
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ExpenseCategory>('all');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses.filter((exp) => {
      if (categoryFilter !== 'all' && exp.category !== categoryFilter) return false;
      if (q && !exp.description.toLowerCase().includes(q) && !t.categories[exp.category].toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [expenses, search, categoryFilter, t.categories]);

  const filteredTotal = useMemo(() => filtered.reduce((sum, e) => sum + e.amount, 0), [filtered]);

  async function handleDelete(id: string) {
    setDeletingId(id);
    setError('');
    try {
      await apiRequest(`/api/expenses/${encodeURIComponent(id)}`, { method: 'DELETE' });
      setConfirmId(null);
      await onExpenseDeleted();
    } catch (err) {
      if (err instanceof ApiError && (err.status === 402 || err.code === 'SUBSCRIPTION_REQUIRED')) {
        onSubscriptionRequired();
        return;
      }
      setError(t.common.serverError);
    } finally {
      setDeletingId(null);
    }
  }

  function handleExportCsv() {
    const header = ['Date', 'Description', 'Category', 'Amount (INR)', 'Source'];
    const escape = (val: string) => {
      const safe = /^[=+\-@\t\r]/.test(val) ? `'${val}` : val;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const rows = filtered.map((e) => [
      e.date,
      escape(e.description),
      escape(t.categories[e.category]),
      String(e.amount),
      e.rawSpeech ? 'Voice' : 'Manual',
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'voicespend-expenses.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">{t.history.title}</h1>
          <p className="text-sm text-slate-400">{t.history.subtitle}</p>
        </div>

        {filtered.length > 0 && (
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-4 py-2 rounded-lg bg-navy-850 hover:bg-navy-800 border border-slate-700 text-slate-100 text-sm font-medium flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{t.history.exportCsv}</span>
          </button>
        )}
      </div>

      {!hasAccess && (
        <div className="p-4 rounded-xl bg-navy-900 border border-slate-700 text-sm text-slate-200">
          {t.history.readOnlyNotice}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.history.searchPlaceholder}
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-navy-900 border border-slate-800 text-white placeholder-slate-500 text-sm focus:border-royal-500"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | ExpenseCategory)}
            aria-label={t.expenseForm.categoryLabel}
            className="px-3 py-2 rounded-lg bg-navy-900 border border-slate-800 text-white text-sm focus:border-royal-500"
          >
            <option value="all">{t.history.allCategories}</option>
            {CATEGORY_LIST.map((cat) => (
              <option key={cat} value={cat}>
                {t.categories[cat]}
              </option>
            ))}
          </select>
        </div>

        <p className="text-sm text-slate-300 tabular-nums shrink-0">
          {t.history.totalFiltered}: <span className="font-semibold text-white">{formatCurrency(filteredTotal)}</span>
        </p>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      )}

      {/* Table */}
      <div className="bg-navy-900 border border-slate-800 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-400">{t.history.empty}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-xs font-medium text-slate-400">
                  <th className="py-3 px-4">{t.history.colDate}</th>
                  <th className="py-3 px-4">{t.history.colDescription}</th>
                  <th className="py-3 px-4">{t.history.colCategory}</th>
                  <th className="py-3 px-4 text-right">{t.history.colAmount}</th>
                  {hasAccess && <th className="py-3 px-4 text-right">{t.history.colActions}</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-sm">
                {filtered.map((exp) => (
                  <tr key={exp.id} className="hover:bg-navy-850/60 transition-colors">
                    <td className="py-3 px-4 text-slate-300 tabular-nums whitespace-nowrap">
                      {formatDateLocalized(exp.date, language)}
                    </td>
                    <td className="py-3 px-4 text-white">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="truncate">{exp.description}</span>
                        {exp.rawSpeech && (
                          <span className="text-xs text-violet-400 shrink-0">· {t.history.voiceBadge}</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-300 whitespace-nowrap">{t.categories[exp.category]}</td>
                    <td className="py-3 px-4 text-right font-semibold text-white tabular-nums whitespace-nowrap">
                      {formatCurrency(exp.amount)}
                    </td>
                    {hasAccess && (
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {confirmId === exp.id ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={deletingId === exp.id}
                              onClick={() => handleDelete(exp.id)}
                              className="text-xs font-medium text-red-400 hover:text-red-300 cursor-pointer"
                            >
                              {t.history.deleteBtn}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmId(null)}
                              className="text-xs text-slate-400 hover:text-white cursor-pointer"
                            >
                              {t.expenseForm.cancel}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            aria-label={t.history.deleteBtn}
                            onClick={() => setConfirmId(exp.id)}
                            className="p-1.5 rounded-md text-slate-400 hover:text-red-400 hover:bg-navy-800 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    )}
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
