import { useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { addReminder, deleteReminder, updateReminderPaid } from '../lib/firestore';
import { formatCurrency, formatDateLocalized, getT } from '../i18n';
import { REMINDER_CATEGORIES, type Language, type ReminderCategory, type ReminderRecord } from '../types';

interface Props {
  uid: string;
  language: Language;
  reminders: ReminderRecord[];
  onRefresh: () => Promise<void>;
}

export function RemindersView({ uid, language, reminders, onRefresh }: Props) {
  const t = getT(language);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ReminderCategory>('electricity');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [recurring, setRecurring] = useState(true);
  const [frequency, setFrequency] = useState<'monthly' | 'quarterly' | 'yearly' | 'once'>('monthly');
  const [busy, setBusy] = useState(false);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await addReminder(uid, {
        title,
        category,
        amount: Number(amount) || 0,
        dueDate,
        recurring,
        frequency: recurring ? frequency : 'once',
        paid: false,
      });
      setTitle('');
      setAmount('');
      await onRefresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{t.nav.reminders}</h1>
        <p className="text-xs text-slate-500 mt-1">Track due dates for electricity, recharge, internet, rent, EMI, insurance, and subscriptions.</p>
      </div>

      <form onSubmit={handleAdd} className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            placeholder="Reminder title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ReminderCategory)}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          >
            {REMINDER_CATEGORIES.map((c) => (
              <option key={c} value={c}>{t.reminderCategories[c]}</option>
            ))}
          </select>
          <input
            type="number"
            min="0"
            placeholder="Amount ₹"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono"
          />
          <input
            type="date"
            required
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-sm">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={recurring} onChange={(e) => setRecurring(e.target.checked)} />
              <span>Recurring bill</span>
            </label>
            {recurring && (
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as 'monthly' | 'quarterly' | 'yearly')}
                className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              >
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
              </select>
            )}
          </div>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Reminder
          </button>
        </div>
      </form>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] divide-y divide-slate-100 dark:divide-slate-800">
        {reminders.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">{t.common.noData}</p>
        ) : (
          reminders.map((r) => (
            <div key={r.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className={`text-sm font-semibold ${r.paid ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'}`}>
                  {r.title}
                </p>
                <p className="text-xs text-slate-500 tabular-nums">
                  {t.reminderCategories[r.category]} · Due {formatDateLocalized(r.dueDate, language)}
                  {r.recurring ? ` · ${r.frequency}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono tabular-nums font-bold text-sm text-slate-900 dark:text-white">
                  {formatCurrency(r.amount, language)}
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await updateReminderPaid(uid, r.id, !r.paid);
                    await onRefresh();
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    r.paid
                      ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                      : 'border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" /> {r.paid ? 'Paid' : 'Mark Paid'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteReminder(uid, r.id);
                    await onRefresh();
                  }}
                  className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                  aria-label="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
