import type { Language } from '../types';

interface LanguageSelectorProps {
  value: Language;
  onChange: (lang: Language) => void;
  disabled?: boolean;
}

const OPTIONS: Array<{ code: Language; label: string }> = [
  { code: 'en', label: 'English' },
  { code: 'mr', label: 'मराठी' },
  { code: 'hi', label: 'हिंदी' },
];

export function LanguageSelector({ value, onChange, disabled = false }: LanguageSelectorProps) {
  return (
    <div
      role="group"
      aria-label="Language selector"
      className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-navy-850 border border-slate-800 shrink-0"
    >
      {OPTIONS.map((opt) => {
        const active = opt.code === value;
        return (
          <button
            key={opt.code}
            type="button"
            disabled={disabled}
            onClick={() => onChange(opt.code)}
            aria-pressed={active}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              active
                ? 'bg-royal-600 text-white'
                : 'text-slate-300 hover:text-white hover:bg-navy-800'
            } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
