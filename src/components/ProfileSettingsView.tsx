import { useState } from 'react';
import { deleteUser, sendEmailVerification, updateProfile } from 'firebase/auth';
import { Download, Trash2 } from 'lucide-react';
import { auth } from '../lib/firebase';
import { deleteAllUserFirestoreData, submitSupportRequest, updateUserProfile } from '../lib/firestore';
import { apiRequest } from '../lib/api';
import { exportJsonBackup } from '../lib/exports';
import { getT, LANGUAGES } from '../i18n';
import type {
  BudgetRecord,
  IncomeRecord,
  Language,
  PlanId,
  ReminderRecord,
  SavingsGoalRecord,
  ThemeMode,
  TransactionRecord,
  UserProfile,
} from '../types';

interface Props {
  tab: 'profile' | 'settings';
  user: UserProfile;
  language: Language;
  theme: ThemeMode;
  planId: PlanId;
  transactions: TransactionRecord[];
  income: IncomeRecord[];
  budgets: BudgetRecord[];
  goals: SavingsGoalRecord[];
  reminders: ReminderRecord[];
  onLanguageChange: (lang: Language) => void;
  onThemeChange: (t: ThemeMode) => void;
  onRefresh: () => Promise<void>;
}

export function ProfileSettingsView({
  tab,
  user,
  language,
  theme,
  planId,
  transactions,
  income,
  budgets,
  goals,
  reminders,
  onLanguageChange,
  onThemeChange,
  onRefresh,
}: Props) {
  const t = getT(language);
  const [name, setName] = useState(user.name);
  const [photoUrl, setPhotoUrl] = useState(user.photoUrl || '');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [subject, setSubject] = useState('');
  const [supportMsg, setSupportMsg] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      await updateUserProfile(user.uid, { name, photoUrl });
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, { displayName: name, photoURL: photoUrl || null });
      }
      setMsg('Profile updated.');
      await onRefresh();
    } catch {
      setErr('Could not save profile.');
    } finally {
      setBusy(false);
    }
  }

  async function resendVerify() {
    if (!auth.currentUser) return;
    try {
      await sendEmailVerification(auth.currentUser);
      setMsg('Verification email sent.');
    } catch {
      setErr('Could not send verification email right now.');
    }
  }

  async function handleExportAll() {
    exportJsonBackup(`voicespend-backup-${new Date().toISOString().slice(0, 10)}.json`, {
      exportedAt: new Date().toISOString(),
      profile: { name: user.name, email: user.email, language, monthlyBudget: user.monthlyBudget },
      transactions,
      income,
      budgets,
      savingsGoals: goals,
      reminders,
    });
  }

  async function handleDeleteAccount() {
    if (!auth.currentUser) return;
    setBusy(true);
    setErr(null);
    try {
      await apiRequest('/api/account/billing', { method: 'DELETE' });
      await deleteAllUserFirestoreData(user.uid);
      await deleteUser(auth.currentUser);
    } catch {
      setErr('Please sign out and sign in again before deleting your account (required by Firebase security).');
    } finally {
      setBusy(false);
    }
  }

  async function handleSupport(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await submitSupportRequest({
        uid: user.uid,
        name: user.name,
        email: user.email,
        subject,
        message: supportMsg,
      });
      setSubject('');
      setSupportMsg('');
      setMsg('Support request submitted.');
    } catch {
      setErr('Could not submit request.');
    } finally {
      setBusy(false);
    }
  }

  if (tab === 'settings') {
    return (
      <div className="max-w-2xl space-y-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{t.nav.settings}</h1>

        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] space-y-5">
          <div>
            <label className="block text-sm font-semibold mb-2">Language ({planId === 'free' ? '3 basic languages on Free' : 'All 10 unlocked'})</label>
            <select
              value={language}
              onChange={(e) => onLanguageChange(e.target.value as Language)}
              className="w-full sm:w-72 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code} disabled={planId === 'free' && !l.basic}>
                  {l.nativeLabel} — {l.englishLabel} {planId === 'free' && !l.basic ? '(Pro)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <p className="text-sm font-semibold mb-2">Appearance</p>
            <div className="inline-flex gap-2">
              {(['light', 'dark'] as ThemeMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onThemeChange(mode)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium capitalize cursor-pointer ${
                    theme === mode
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {mode} Mode
                </button>
              ))}
            </div>
          </div>
        </div>

        <form onSubmit={handleSupport} className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] space-y-3">
          <h2 className="text-base font-semibold">Contact Support</h2>
          <input
            type="text"
            required
            placeholder="Subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
          <textarea
            required
            rows={4}
            placeholder="Describe your question or feedback..."
            value={supportMsg}
            onChange={(e) => setSupportMsg(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
          {msg && <p className="text-xs text-emerald-600">{msg}</p>}
          {err && <p className="text-xs text-red-600">{err}</p>}
          <button
            type="submit"
            disabled={busy}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
          >
            Submit Request
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{t.nav.profile}</h1>

      <form onSubmit={saveProfile} className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] space-y-4">
        <div className="flex items-center gap-4">
          {photoUrl ? (
            <img src={photoUrl} alt={user.name} referrerPolicy="no-referrer" className="w-16 h-16 rounded-full object-cover border border-slate-300 dark:border-slate-700" />
          ) : (
            <div className="w-16 h-16 rounded-full bg-blue-600 text-white flex items-center justify-center text-xl font-bold">
              {(user.name || 'U')[0].toUpperCase()}
            </div>
          )}
          <div>
            <p className="font-semibold text-slate-900 dark:text-white">{user.name}</p>
            <p className="text-xs text-slate-500">{user.email}</p>
            {!auth.currentUser?.emailVerified && (
              <button
                type="button"
                onClick={resendVerify}
                className="mt-1 text-xs text-blue-600 hover:underline cursor-pointer"
              >
                {t.auth.resendVerification}
              </button>
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs text-slate-500 mb-1">{t.auth.fullName}</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-500 mb-1">Profile photo URL (optional)</label>
          <input
            type="url"
            value={photoUrl}
            onChange={(e) => setPhotoUrl(e.target.value)}
            placeholder="https://..."
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
        </div>
        {msg && <p className="text-xs text-emerald-600">{msg}</p>}
        {err && <p className="text-xs text-red-600">{err}</p>}
        <button
          type="submit"
          disabled={busy}
          className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
        >
          {busy ? t.common.loading : t.common.save}
        </button>
      </form>

      {/* Privacy & Data Portability */}
      <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] space-y-4">
        <h2 className="text-base font-semibold">Privacy &amp; Data Controls</h2>
        <button
          type="button"
          onClick={handleExportAll}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium cursor-pointer"
        >
          <Download className="w-4 h-4" /> Export Complete Data Backup (JSON)
        </button>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-red-300 dark:border-red-900 text-red-600 dark:text-red-400 text-sm font-medium cursor-pointer"
            >
              <Trash2 className="w-4 h-4" /> Delete Account &amp; Data
            </button>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-red-600 dark:text-red-400">
                This permanently deletes your profile, transactions, income, budgets, goals, and reminders.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleDeleteAccount}
                  className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Confirm Permanent Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
