import { useState, type FormEvent } from 'react';
import { Check, CreditCard, Loader2, LogOut } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import { apiRequest } from '../lib/api';
import type { Language, UserProfile } from '../types';
import { LanguageSelector } from './LanguageSelector';

interface SettingsViewProps {
  user: UserProfile;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onUserUpdated: (user: UserProfile) => void;
  onOpenSubscription: () => void;
  onLogout: () => void;
}

export function SettingsView({
  user,
  language,
  onLanguageChange,
  onUserUpdated,
  onOpenSubscription,
  onLogout,
}: SettingsViewProps) {
  const t = TRANSLATIONS[language];
  const [name, setName] = useState(user.name);
  const [monthlyBudget, setMonthlyBudget] = useState(String(user.settings.monthlyBudget));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError('');
    try {
      const budgetNum = Number(monthlyBudget);
      const res = await apiRequest<{ user: UserProfile }>('/api/settings', {
        method: 'PATCH',
        body: {
          name: name.trim(),
          monthlyBudget: Number.isFinite(budgetNum) && budgetNum >= 0 ? Math.round(budgetNum) : user.settings.monthlyBudget,
        },
      });
      onUserUpdated(res.user);
      setSaved(true);
    } catch {
      setError(t.common.serverError);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">{t.settings.title}</h1>
        <p className="text-sm text-slate-400">{t.settings.subtitle}</p>
      </div>

      {/* Language Preference */}
      <section className="bg-navy-900 border border-slate-800 rounded-xl p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-white">{t.settings.languageTitle}</h2>
          <p className="text-xs text-slate-400">{t.settings.languageDesc}</p>
        </div>
        <LanguageSelector value={language} onChange={onLanguageChange} />
      </section>

      {/* Profile & Budget */}
      <form onSubmit={handleSave} className="bg-navy-900 border border-slate-800 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-white">{t.settings.profileTitle}</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="settings-name" className="block text-xs font-medium text-slate-300">
              {t.settings.nameLabel}
            </label>
            <input
              id="settings-name"
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setSaved(false);
              }}
              className="w-full px-3.5 py-2 rounded-lg bg-navy-950 border border-slate-700 text-white text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="settings-email" className="block text-xs font-medium text-slate-300">
              {t.settings.emailLabel}
            </label>
            <input
              id="settings-email"
              type="email"
              disabled
              value={user.email}
              className="w-full px-3.5 py-2 rounded-lg bg-navy-950/60 border border-slate-800 text-slate-400 text-sm cursor-not-allowed"
            />
          </div>
        </div>

        <div className="space-y-1.5 pt-2 border-t border-slate-800">
          <label htmlFor="settings-budget" className="block text-xs font-medium text-slate-300">
            {t.settings.budgetTitle} (₹)
          </label>
          <p className="text-xs text-slate-500">{t.settings.budgetDesc}</p>
          <input
            id="settings-budget"
            type="number"
            min="0"
            step="100"
            value={monthlyBudget}
            onChange={(e) => {
              setMonthlyBudget(e.target.value);
              setSaved(false);
            }}
            className="w-full sm:w-56 px-3.5 py-2 rounded-lg bg-navy-950 border border-slate-700 text-white text-sm tabular-nums"
          />
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}
        {saved && (
          <p className="text-sm text-emerald-400 flex items-center gap-1.5">
            <Check className="w-4 h-4" />
            <span>{t.settings.savedToast}</span>
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-lg bg-royal-600 hover:bg-royal-700 text-white text-sm font-medium flex items-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{t.settings.saveProfileBtn}</span>
          </button>
        </div>
      </form>

      {/* Billing shortcut — strictly hidden during the 30-day free trial */}
      {!user.access.inTrial && (
        <section className="bg-navy-900 border border-slate-800 rounded-xl p-6 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-white">{t.nav.subscription}</h2>
            <p className="text-xs text-slate-400">{t.subscription.statusTitle}</p>
          </div>
          <button
            type="button"
            onClick={onOpenSubscription}
            className="px-4 py-2 rounded-lg bg-navy-850 hover:bg-navy-800 border border-slate-700 text-white text-sm font-medium flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CreditCard className="w-4 h-4" />
            <span>{t.settings.manageBillingBtn}</span>
          </button>
        </section>
      )}

      {/* Logout */}
      <section className="bg-navy-900 border border-slate-800 rounded-xl p-6 flex items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-white">{t.settings.accountActions}</h2>
          <p className="text-xs text-slate-400">{t.settings.logoutDesc}</p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="px-4 py-2 rounded-lg bg-navy-850 hover:bg-red-950/60 border border-slate-700 hover:border-red-500/40 text-slate-200 hover:text-red-300 text-sm font-medium flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>{t.nav.logout}</span>
        </button>
      </section>
    </div>
  );
}
