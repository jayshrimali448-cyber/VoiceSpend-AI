import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  CreditCard,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Mic,
  PlusCircle,
  Settings,
  Wallet,
  X,
} from 'lucide-react';
import { AddExpenseView } from './components/AddExpenseView';
import { AnalyticsView } from './components/AnalyticsView';
import { AssistantView } from './components/AssistantView';
import { AuthScreen } from './components/AuthScreen';
import { BrandMark } from './components/BrandMark';
import { BudgetView } from './components/BudgetView';
import { DashboardView } from './components/DashboardView';
import { HistoryView } from './components/HistoryView';
import { LanguageSelector } from './components/LanguageSelector';
import { SettingsView } from './components/SettingsView';
import { SubscriptionView } from './components/SubscriptionView';
import { VoiceAssistantView } from './components/VoiceAssistantView';
import { TRANSLATIONS } from './i18n/translations';
import { ApiError, apiRequest, setAuthToken } from './lib/api';
import type { AccessState, AppView, Expense, Language, MonthlySummary, UserProfile } from './types';

const LANG_STORAGE_KEY = 'voicespend_lang';

function readStoredLanguage(): Language {
  try {
    const val = localStorage.getItem(LANG_STORAGE_KEY);
    if (val === 'en' || val === 'mr' || val === 'hi') return val;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

const EMPTY_SUMMARY: MonthlySummary = {
  month: new Date().toISOString().slice(0, 7),
  total: 0,
  count: 0,
  byCategory: {},
  recent: [],
};

export default function App() {
  const [language, setLanguage] = useState<Language>(readStoredLanguage);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [view, setView] = useState<AppView>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [summary, setSummary] = useState<MonthlySummary>(EMPTY_SUMMARY);
  const [loadingData, setLoadingData] = useState(false);
  const [toast, setToast] = useState<string>('');

  const t = TRANSLATIONS[language];

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? '' : prev));
    }, 4000);
  }, []);

  const refreshExpenses = useCallback(async () => {
    setLoadingData(true);
    try {
      const res = await apiRequest<{
        expenses: Expense[];
        summary: MonthlySummary;
        access: AccessState;
      }>('/api/expenses');
      setExpenses(res.expenses);
      setSummary(res.summary);
      setUser((prev) => (prev ? { ...prev, access: res.access } : prev));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setAuthToken(null);
        setUser(null);
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      void refreshExpenses();
    }
  }, [user?.id, refreshExpenses]);

  // Apply Devanagari lang attribute on root element for proper font shaping
  useEffect(() => {
    document.documentElement.lang = language === 'mr' ? 'mr' : language === 'hi' ? 'hi' : 'en';
  }, [language]);

  async function handleLanguageChange(nextLang: Language) {
    setLanguage(nextLang);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // ignore
    }
    if (user) {
      try {
        const res = await apiRequest<{ user: UserProfile }>('/api/settings', {
          method: 'PATCH',
          body: { language: nextLang },
        });
        setUser(res.user);
      } catch {
        // keep UI language updated even if network save fails transiently
      }
    }
  }

  function handleAuthenticated(authenticatedUser: UserProfile) {
    setUser(authenticatedUser);
    const preferred = authenticatedUser.settings.language;
    setLanguage(preferred);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, preferred);
    } catch {
      // ignore
    }
    // Automatically show subscription page when the 30-day free trial has ended
    if (!authenticatedUser.access.hasAccess) {
      setView('subscription');
    } else {
      setView('dashboard');
    }
  }

  async function handleLogout() {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setAuthToken(null);
    setUser(null);
    setExpenses([]);
    setSummary(EMPTY_SUMMARY);
    setView('dashboard');
    setMobileMenuOpen(false);
  }

  function handleSubscriptionRequired() {
    showToast(t.common.subRequiredToast);
    setView('subscription');
    if (user) {
      void refreshExpenses();
    }
  }

  function navigateTo(nextView: AppView) {
    if (!user) return;
    // Block paid/trial-gated entry screens when trial expired; keep History & Settings open
    if (
      !user.access.hasAccess &&
      (nextView === 'voice' || nextView === 'add' || nextView === 'assistant')
    ) {
      showToast(t.common.subRequiredToast);
      setView('subscription');
      setMobileMenuOpen(false);
      return;
    }
    setView(nextView);
    setMobileMenuOpen(false);
  }

  if (!user) {
    return (
      <AuthScreen
        language={language}
        onLanguageChange={(lang) => void handleLanguageChange(lang)}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  // Strictly hide Subscription nav item during the entire 30-day free trial!
  const navItems: Array<{ id: AppView; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { id: 'voice', label: t.nav.voice, icon: Mic },
    { id: 'add', label: t.nav.addExpense, icon: PlusCircle },
    { id: 'history', label: t.nav.history, icon: History },
    { id: 'budget', label: t.nav.budget, icon: Wallet },
    { id: 'analytics', label: t.nav.analytics, icon: BarChart3 },
    { id: 'assistant', label: t.nav.assistant, icon: MessageSquare },
    { id: 'settings', label: t.nav.settings, icon: Settings },
    ...(!user.access.inTrial
      ? [{ id: 'subscription' as AppView, label: t.nav.subscription, icon: CreditCard }]
      : []),
  ];

  // Ensure users in trial cannot view the subscription screen
  const activeView: AppView = user.access.inTrial && view === 'subscription' ? 'dashboard' : view;

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-navy-900 border-r border-slate-800/80 z-30">
        <div className="h-16 px-5 flex items-center border-b border-slate-800/80">
          <BrandMark />
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto scrollbar-thin">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full px-3 py-2.5 rounded-lg text-sm font-medium flex items-center gap-3 transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-royal-600/15 text-white border border-royal-500/30'
                    : 'text-slate-300 hover:text-white hover:bg-navy-850 border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-royal-500' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800/80">
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-full px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:text-red-300 hover:bg-navy-850 flex items-center gap-3 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-slate-400 shrink-0" />
            <span className="truncate">{t.nav.logout}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[82vw] bg-navy-900 border-r border-slate-800 flex flex-col h-full">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
              <BrandMark />
              <button
                type="button"
                aria-label={t.common.close}
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`w-full px-3 py-2.5 rounded-lg text-sm font-medium flex items-center gap-3 cursor-pointer ${
                      active
                        ? 'bg-royal-600/15 text-white border border-royal-500/30'
                        : 'text-slate-300 hover:text-white hover:bg-navy-850 border border-transparent'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-royal-500' : 'text-slate-400'}`} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="w-full px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:text-red-300 flex items-center gap-3 cursor-pointer"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>{t.nav.logout}</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-20 h-16 bg-navy-950/90 backdrop-blur border-b border-slate-800/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-navy-850 cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="lg:hidden">
              <BrandMark compact />
            </div>
            <span className="hidden sm:inline text-sm font-medium text-slate-300 truncate">
              {navItems.find((n) => n.id === activeView)?.label}
            </span>
          </div>

          <LanguageSelector value={language} onChange={(lang) => void handleLanguageChange(lang)} />
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {toast && (
            <div
              role="status"
              className="mb-6 p-3.5 rounded-xl bg-navy-900 border border-royal-500/40 text-sm text-slate-100"
            >
              {toast}
            </div>
          )}

          {loadingData && expenses.length === 0 && activeView === 'dashboard' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="h-28 rounded-xl bg-navy-900 border border-slate-800" />
              ))}
            </div>
          ) : activeView === 'dashboard' ? (
            <DashboardView
              language={language}
              userName={user.name}
              monthlyBudget={user.settings.monthlyBudget}
              summary={summary}
              expenses={expenses}
              hasAccess={user.access.hasAccess}
              onNavigate={navigateTo}
            />
          ) : activeView === 'voice' ? (
            <VoiceAssistantView
              language={language}
              onExpenseSaved={refreshExpenses}
              onGoToManual={() => navigateTo('add')}
              onSubscriptionRequired={handleSubscriptionRequired}
            />
          ) : activeView === 'add' ? (
            <AddExpenseView
              language={language}
              onExpenseSaved={refreshExpenses}
              onSubscriptionRequired={handleSubscriptionRequired}
              onCancel={() => navigateTo('dashboard')}
            />
          ) : activeView === 'history' ? (
            <HistoryView
              language={language}
              expenses={expenses}
              hasAccess={user.access.hasAccess}
              onExpenseDeleted={refreshExpenses}
              onSubscriptionRequired={handleSubscriptionRequired}
            />
          ) : activeView === 'budget' ? (
            <BudgetView
              language={language}
              monthlyBudget={user.settings.monthlyBudget}
              summary={summary}
              onUserUpdated={setUser}
            />
          ) : activeView === 'analytics' ? (
            <AnalyticsView language={language} expenses={expenses} summary={summary} />
          ) : activeView === 'assistant' ? (
            <AssistantView language={language} onSubscriptionRequired={handleSubscriptionRequired} />
          ) : activeView === 'settings' ? (
            <SettingsView
              user={user}
              language={language}
              onLanguageChange={(lang) => void handleLanguageChange(lang)}
              onUserUpdated={setUser}
              onOpenSubscription={() => navigateTo('subscription')}
              onLogout={() => void handleLogout()}
            />
          ) : activeView === 'subscription' && !user.access.inTrial ? (
            <SubscriptionView
              language={language}
              user={user}
              onUserUpdated={setUser}
              onViewHistory={() => navigateTo('history')}
            />
          ) : null}
        </main>
      </div>
    </div>
  );
}
