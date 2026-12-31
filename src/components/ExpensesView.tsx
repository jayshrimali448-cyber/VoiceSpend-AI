import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { addTransaction, deleteTransaction, updateTransaction } from '../lib/firestore';
import { exportRowsToCsv } from '../lib/exports';
import { formatCurrency, formatDateLocalized, getT } from '../i18n';
import {
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  type ExpenseCategory,
  type Language,
  type PageId,
  type PaymentMethod,
  type PlanId,
  type TransactionRecord,
} from '../types';

interface Props {
  uid: string;
  language: Language;
  planId: PlanId;
  transactions: TransactionRecord[];
  initialSearch?: string;
  onRefresh: () => Promise<void>;
  onNavigate: (page: PageId) => void;
}

export function ExpensesView({ uid, language, planId, transactions, initialSearch = '', onRefresh, onNavigate }: Props) {
  const t = getT(language);
  const todayIso = new Date().toISOString().slice(0, 10);
  const monthKey = todayIso.slice(0, 7);

  const [search, setSearch] = useState(initialSearch);
  const [catFilter, setCatFilter] = useState<string>('all');
  const [pmFilter, setPmFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState<{
    amount: string;
    category: ExpenseCategory;
    paymentMethod: PaymentMethod;
    description: string;
    date: string;
    notes: string;
    tagsText: string;
    receiptName: string;
  }>({
    amount: '',
    category: 'food',
    paymentMethod: 'upi',
    description: '',
    date: todayIso,
    notes: '',
    tagsText: '',
    receiptName: '',
  });

  const monthCount = useMemo(
    () => transactions.filter((x) => x.date.startsWith(monthKey)).length,
    [transactions, monthKey]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (catFilter !== 'all' && tx.category !== catFilter) return false;
      if (pmFilter !== 'all' && tx.paymentMethod !== pmFilter) return false;
      if (dateFrom && tx.date < dateFrom) return false;
      if (dateTo && tx.date > dateTo) return false;
      if (!q) return true;
      return (
        tx.description.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q) ||
        (tx.notes || '').toLowerCase().includes(q) ||
        (tx.tags || []).some((tg) => tg.toLowerCase().includes(q))
      );
    });
  }, [transactions, search, catFilter, pmFilter, dateFrom, dateTo]);

  const filteredTotal = useMemo(() => filtered.reduce((s, r) => s + r.amount, 0), [filtered]);

  function openAdd() {
    setEditingId(null);
    setError(null);
    setForm({
      amount: '',
      category: 'food',
      paymentMethod: 'upi',
      description: '',
      date: todayIso,
      notes: '',
      tagsText: '',
      receiptName: '',
    });
    setShowForm(true);
  }

  function openEdit(tx: TransactionRecord) {
    setEditingId(tx.id);
    setError(null);
    setForm({
      amount: String(tx.amount),
      category: tx.category,
      paymentMethod: tx.paymentMethod,
      description: tx.description,
      date: tx.date,
      notes: tx.notes || '',
      tagsText: (tx.tags || []).join(', '),
      receiptName: tx.receiptName || '',
    });
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!editingId && planId === 'free' && monthCount >= 30) {
      setError('Free plan limit reached (30 expenses/month). Upgrade to Pro for unlimited entries.');
      return;
    }
    const amt = Number(form.amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError('Enter a valid amount greater than 0.');
      return;
    }
    const tags = form.tagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);

    setSaving(true);
    try {
      if (editingId) {
        await updateTransaction(uid, editingId, {
          amount: amt,
          category: form.category,
          paymentMethod: form.paymentMethod,
          description: form.description,
          date: form.date,
          notes: form.notes,
          tags,
          receiptName: form.receiptName,
        });
      } else {
        await addTransaction(uid, {
          amount: amt,
          category: form.category,
          paymentMethod: form.paymentMethod,
          description: form.description,
          date: form.date,
          notes: form.notes,
          tags,
          receiptName: form.receiptName,
          language,
        });
      }
      setShowForm(false);
      await onRefresh();
    } catch {
      setError('Could not save expense. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteTransaction(uid, id);
      await onRefresh();
    } catch {
      setError('Could not delete expense.');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{t.nav.expenses}</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {filtered.length} entries · {formatCurrency(filteredTotal, language)}
            {planId === 'free' ? ` · ${monthCount}/30 this month (Free plan)` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportRowsToCsv(
                `voicespend-expenses-${todayIso}.csv`,
                filtered.map((tx) => ({
                  Date: tx.date,
                  Description: tx.description,
                  Category: tx.category,
                  PaymentMethod: tx.paymentMethod,
                  AmountINR: tx.amount,
                  Tags: (tx.tags || []).join('; '),
                  Notes: tx.notes || '',
                }))
              )
            }
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium cursor-pointer"
          >
            {t.common.exportCsv}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('scanner')}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium cursor-pointer"
          >
            {t.nav.scanner}
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t.common.add}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528]">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder={t.common.search}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
        >
          <option value="all">All categories</option>
          {EXPENSE_CATEGORIES.map((c) => (
            <option key={c} value={c}>{t.categories[c]}</option>
          ))}
        </select>
        <select
          value={pmFilter}
          onChange={(e) => setPmFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
        >
          <option value="all">All payment methods</option>
          {PAYMENT_METHODS.map((pm) => (
            <option key={pm} value={pm}>{t.paymentMethods[pm]}</option>
          ))}
        </select>
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
        />
        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
        />
      </div>

      {/* Add / Edit Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="p-5 rounded-xl border border-blue-500/40 bg-white dark:bg-[#0d1528] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {editingId ? t.common.edit : t.common.add} Expense
            </h2>
            <button type="button" onClick={() => setShowForm(false)} className="text-xs text-slate-500 cursor-pointer">
              {t.common.close}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs text-slate-500 mb-1">{t.common.amount}</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">{t.common.category}</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as ExpenseCategory })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{t.categories[c]}</option>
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
            <div>
              <label className="block text-xs text-slate-500 mb-1">{t.common.description}</label>
              <input
                type="text"
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">{t.common.tags} (comma separated)</label>
              <input
                type="text"
                value={form.tagsText}
                onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
                placeholder="office, lunch"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-500 mb-1">{t.common.notes}</label>
              <input
                type="text"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Attach receipt file name (optional)</label>
              <input
                type="file"
                accept="image/*,application/pdf"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) setForm({ ...form, receiptName: file.name });
                }}
                className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-100 dark:file:bg-slate-800 file:text-slate-700 dark:file:text-slate-200"
              />
              {form.receiptName && <p className="text-xs text-slate-500 mt-1">Attached: {form.receiptName}</p>}
            </div>
          </div>
          {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {saving ? t.common.loading : t.common.save}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm cursor-pointer"
            >
              {t.common.cancel}
            </button>
          </div>
        </form>
      )}

      {/* Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] overflow-hidden">
        {filtered.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">{t.common.noData}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60">
                  <th className="py-3 px-4 font-medium">{t.common.date}</th>
                  <th className="py-3 px-4 font-medium">{t.common.description}</th>
                  <th className="py-3 px-4 font-medium">{t.common.category}</th>
                  <th className="py-3 px-4 font-medium">{t.common.paymentMethod}</th>
                  <th className="py-3 px-4 text-right font-medium">{t.common.amount}</th>
                  <th className="py-3 px-4 text-right font-medium">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {filtered.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                    <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap tabular-nums">
                      {formatDateLocalized(tx.date, language)}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900 dark:text-slate-100">{tx.description}</p>
                      {(tx.notes || tx.receiptName || (tx.tags && tx.tags.length > 0)) && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {[tx.notes, tx.tags?.join(' · '), tx.receiptName ? `Receipt: ${tx.receiptName}` : '']
                            .filter(Boolean)
                            .join(' / ')}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">{t.categories[tx.category]}</td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">{t.paymentMethods[tx.paymentMethod]}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-red-600 dark:text-red-400 whitespace-nowrap">
                      -{formatCurrency(tx.amount, language)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(tx)}
                        className="p-1.5 text-slate-500 hover:text-blue-600 cursor-pointer"
                        aria-label="Edit"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(tx.id)}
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
