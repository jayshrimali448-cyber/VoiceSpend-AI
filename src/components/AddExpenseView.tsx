import { useState, type FormEvent } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import { ApiError, apiRequest } from '../lib/api';
import { CATEGORY_LIST, type ExpenseCategory, type Language } from '../types';

interface AddExpenseViewProps {
  language: Language;
  onExpenseSaved: () => Promise<void>;
  onSubscriptionRequired: () => void;
  onCancel: () => void;
}

export function AddExpenseView({
  language,
  onExpenseSaved,
  onSubscriptionRequired,
  onCancel,
}: AddExpenseViewProps) {
  const t = TRANSLATIONS[language];
  const today = new Date().toISOString().slice(0, 10);

  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('food');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(today);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');

    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) {
      setError(t.expenseForm.invalidAmount);
      return;
    }
    if (!description.trim()) {
      setError(t.expenseForm.missingDesc);
      return;
    }

    setSaving(true);
    try {
      await apiRequest('/api/expenses', {
        method: 'POST',
        body: {
          amount: num,
          category,
          description: description.trim(),
          rawSpeech: null,
          language,
          date,
        },
      });
      await onExpenseSaved();
      setAmount('');
      setDescription('');
      setSuccess(t.expenseForm.success);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 402 || err.code === 'SUBSCRIPTION_REQUIRED')) {
        onSubscriptionRequired();
        return;
      }
      setError(err instanceof ApiError && err.code === 'NETWORK_ERROR' ? t.common.networkError : t.common.serverError);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">{t.expenseForm.title}</h1>
        <p className="text-sm text-slate-400">{t.expenseForm.subtitle}</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-navy-900 border border-slate-800 rounded-xl p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="exp-amount" className="block text-sm font-medium text-slate-200">
              {t.expenseForm.amountLabel}
            </label>
            <input
              id="exp-amount"
              type="number"
              required
              min="0.01"
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={t.expenseForm.amountPlaceholder}
              className="w-full px-3.5 py-2.5 rounded-lg bg-navy-950 border border-slate-700 text-white placeholder-slate-500 text-sm tabular-nums focus:border-royal-500"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="exp-category" className="block text-sm font-medium text-slate-200">
              {t.expenseForm.categoryLabel}
            </label>
            <select
              id="exp-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-navy-950 border border-slate-700 text-white text-sm focus:border-royal-500"
            >
              {CATEGORY_LIST.map((cat) => (
                <option key={cat} value={cat}>
                  {t.categories[cat]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="exp-desc" className="block text-sm font-medium text-slate-200">
            {t.expenseForm.descriptionLabel}
          </label>
          <input
            id="exp-desc"
            type="text"
            required
            maxLength={200}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t.expenseForm.descriptionPlaceholder}
            className="w-full px-3.5 py-2.5 rounded-lg bg-navy-950 border border-slate-700 text-white placeholder-slate-500 text-sm focus:border-royal-500"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="exp-date" className="block text-sm font-medium text-slate-200">
            {t.expenseForm.dateLabel}
          </label>
          <input
            id="exp-date"
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg bg-navy-950 border border-slate-700 text-white text-sm focus:border-royal-500"
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-red-400">
            {error}
          </p>
        )}

        {success && (
          <p role="status" className="text-sm text-emerald-400 flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{success}</span>
          </p>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg bg-navy-850 hover:bg-navy-800 border border-slate-700 text-slate-200 text-sm font-medium cursor-pointer"
          >
            {t.expenseForm.cancel}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-lg bg-royal-600 hover:bg-royal-700 text-white text-sm font-medium flex items-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{saving ? t.expenseForm.saving : t.expenseForm.submitBtn}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
