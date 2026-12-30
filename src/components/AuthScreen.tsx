import { useState, type FormEvent } from 'react';
import { ArrowRight, BarChart3, CheckCircle2, Globe2, Mic } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import { ApiError, apiRequest, setAuthToken } from '../lib/api';
import type { Language, UserProfile } from '../types';
import { BrandMark } from './BrandMark';
import { LanguageSelector } from './LanguageSelector';

interface AuthScreenProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onAuthenticated: (user: UserProfile) => void;
}

export function AuthScreen({ language, onLanguageChange, onAuthenticated }: AuthScreenProps) {
  const t = TRANSLATIONS[language];
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload =
        mode === 'register'
          ? { name: name.trim(), email: email.trim(), password, language }
          : { email: email.trim(), password };
      const res = await apiRequest<{ token: string; user: UserProfile }>(endpoint, {
        method: 'POST',
        body: payload,
      });
      setAuthToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'INVALID_CREDENTIALS') setError(t.auth.errInvalidCredentials);
        else if (err.code === 'EMAIL_EXISTS') setError(t.auth.errEmailExists);
        else if (err.code === 'INVALID_INPUT') setError(t.auth.errInvalidInput);
        else if (err.code === 'NETWORK_ERROR') setError(t.common.networkError);
        else setError(t.auth.errGeneric);
      } else {
        setError(t.auth.errGeneric);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100 flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-4 border-b border-slate-800/70">
        <BrandMark />
        <LanguageSelector value={language} onChange={onLanguageChange} />
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-10 lg:py-16 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center space-y-8">
            <div className="space-y-4">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white leading-tight [text-wrap:balance]">
                {t.auth.heroTitle}
              </h1>
              <p className="text-base sm:text-lg text-slate-300 max-w-xl leading-relaxed">
                {t.auth.heroDesc}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-800/80">
              <div className="pt-4 space-y-2">
                <Globe2 className="w-5 h-5 text-violet-400" />
                <p className="text-sm font-medium text-slate-200">{t.auth.feature1}</p>
              </div>
              <div className="pt-4 space-y-2">
                <CheckCircle2 className="w-5 h-5 text-royal-500" />
                <p className="text-sm font-medium text-slate-200">{t.auth.feature2}</p>
              </div>
              <div className="pt-4 space-y-2">
                <BarChart3 className="w-5 h-5 text-purple-400" />
                <p className="text-sm font-medium text-slate-200">{t.auth.feature3}</p>
              </div>
            </div>

            <div className="flex items-center gap-4 pt-2">
              <div className="w-12 h-12 rounded-full bg-royal-600 flex items-center justify-center shrink-0">
                <Mic className="w-5 h-5 text-white" />
              </div>
              <div className="text-sm text-slate-300 space-y-0.5">
                <p className="text-white font-medium">&ldquo;{t.voice.examples[0]}&rdquo;</p>
                <p className="text-slate-400 text-xs">{t.tagline}</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col justify-center">
            <div className="bg-navy-900 border border-slate-800 rounded-xl p-6 sm:p-8">
              <div className="space-y-1.5 mb-6">
                <h2 className="text-2xl font-semibold text-white">
                  {mode === 'login' ? t.auth.loginTitle : t.auth.registerTitle}
                </h2>
                <p className="text-sm text-slate-400">
                  {mode === 'login' ? t.auth.loginSubtitle : t.auth.registerSubtitle}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'register' && (
                  <div className="space-y-1.5">
                    <label htmlFor="auth-name" className="block text-sm font-medium text-slate-200">
                      {t.auth.nameLabel}
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      minLength={2}
                      maxLength={80}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={t.auth.namePlaceholder}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-navy-950 border border-slate-700 text-white placeholder-slate-500 text-sm focus:border-royal-500 transition-colors"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="auth-email" className="block text-sm font-medium text-slate-200">
                    {t.auth.emailLabel}
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t.auth.emailPlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-navy-950 border border-slate-700 text-white placeholder-slate-500 text-sm focus:border-royal-500 transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="auth-password" className="block text-sm font-medium text-slate-200">
                    {t.auth.passwordLabel}
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={mode === 'register' ? 6 : 1}
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t.auth.passwordPlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-navy-950 border border-slate-700 text-white placeholder-slate-500 text-sm focus:border-royal-500 transition-colors"
                  />
                </div>

                {error && (
                  <p role="alert" className="text-sm text-red-400 pt-1">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 rounded-lg bg-royal-600 hover:bg-royal-700 text-white font-medium text-sm flex items-center justify-center gap-2 transition-colors duration-150 disabled:opacity-60 cursor-pointer"
                >
                  <span>{mode === 'login' ? t.auth.loginBtn : t.auth.registerBtn}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-slate-800 text-sm text-slate-400 text-center">
                {mode === 'login' ? t.auth.noAccount : t.auth.haveAccount}{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === 'login' ? 'register' : 'login');
                    setError('');
                  }}
                  className="text-royal-500 hover:text-blue-400 font-medium cursor-pointer"
                >
                  {mode === 'login' ? t.auth.switchToRegister : t.auth.switchToLogin}
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
