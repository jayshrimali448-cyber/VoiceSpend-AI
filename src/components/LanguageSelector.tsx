import { Globe } from 'lucide-react';
import { LANGUAGES } from '../i18n';
import type { Language, PlanId } from '../types';

export function LanguageSelector({
  value,
  onChange,
  planId = 'pro_yearly',
  compact = false,
}: {
  value: Language;
  onChange: (lang: Language) => void;
  planId?: PlanId;
  compact?: boolean;
}) {
  const allowAll = planId !== 'free';

  return (
    <label className="inline-flex items-center gap-1.5 text-sm text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0">
      <Globe className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
      <span className="sr-only">Language</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as Language)}
        className={`rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:border-blue-600 cursor-pointer ${
          compact ? 'px-2 py-1 text-xs' : 'px-2.5 py-1.5 text-sm'
        }`}
      >
        {LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code} disabled={!allowAll && !lang.basic}>
            {lang.nativeLabel}
            {!allowAll && !lang.basic ? ' (Pro)' : ''}
          </option>
        ))}
      </select>
    </label>
  );
}
