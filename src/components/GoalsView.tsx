import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { addSavingsGoal, deleteSavingsGoal, updateSavingsGoal } from '../lib/firestore';
import { formatCurrency, formatDateLocalized, getT } from '../i18n';
import type { Language, SavingsGoalRecord } from '../types';

interface Props {
  uid: string;
  language: Language;
  goals: SavingsGoalRecord[];
  onRefresh: () => Promise<void>;
}

export function GoalsView({ uid, language, goals, onRefresh }: Props) {
  const t = getT(language);
  const [title, setTitle] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [targetDate, setTargetDate] = useState(
    new Date(Date.now() + 180 * 86400000).toISOString().slice(0, 10)
  );
  const [busy, setBusy] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await addSavingsGoal(uid, {
        title,
        targetAmount: Number(targetAmount) || 1000,
        currentAmount: Number(currentAmount) || 0,
        targetDate,
      });
      setTitle('');
      setTargetAmount('');
      setCurrentAmount('0');
      await onRefresh();
    } finally {
      setBusy(false);
    }
  }

  async function addContribution(goal: SavingsGoalRecord, delta: number) {
    await updateSavingsGoal(uid, goal.id, {
      currentAmount: Math.max(0, goal.currentAmount + delta),
    });
    await onRefresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{t.nav.goals}</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Track progress toward emergency funds, travel, gadgets, or tuition goals.</p>
      </div>

      <form onSubmit={handleCreate} className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <input
          type="text"
          required
          placeholder="Goal title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
        />
        <input
          type="number"
          required
          min="1"
          placeholder="Target ₹"
          value={targetAmount}
          onChange={(e) => setTargetAmount(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono"
        />
        <input
          type="number"
          min="0"
          placeholder="Saved so far ₹"
          value={currentAmount}
          onChange={(e) => setCurrentAmount(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono"
        />
        <input
          type="date"
          required
          value={targetDate}
          onChange={(e) => setTargetDate(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
        />
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add Goal
        </button>
      </form>

      {goals.length === 0 ? (
        <p className="p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] text-center text-sm text-slate-500">
          {t.common.noData}
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {goals.map((g) => {
            const pct = g.targetAmount > 0 ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) : 0;
            const rem = Math.max(0, g.targetAmount - g.currentAmount);
            return (
              <div key={g.id} className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white">{g.title}</h3>
                    <p className="text-xs text-slate-500 tabular-nums">Target: {formatDateLocalized(g.targetDate, language)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteSavingsGoal(uid, g.id);
                      await onRefresh();
                    }}
                    className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                    aria-label="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex items-baseline justify-between text-sm font-mono tabular-nums">
                  <span className="font-bold text-blue-600 dark:text-blue-400">{formatCurrency(g.currentAmount, language)}</span>
                  <span className="text-xs text-slate-500">of {formatCurrency(g.targetAmount, language)} ({pct}%)</span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full bg-blue-600 transition-all" style={{ width: `${pct}%` }} />
                </div>
                <p className="text-xs text-slate-500 tabular-nums">Remaining: {formatCurrency(rem, language)}</p>
                <div className="flex gap-2 pt-1">
                  {[500, 1000, 5000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => void addContribution(g, amt)}
                      className="flex-1 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-mono cursor-pointer"
                    >
                      +₹{amt}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
