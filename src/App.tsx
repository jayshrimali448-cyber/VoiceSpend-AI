import { Component, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { onAuthStateChanged, sendEmailVerification, signOut, type User as FirebaseUser } from 'firebase/auth';
import {
  BarChart3,
  Bell,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Mic,
  PiggyBank,
  Receipt,
  Settings,
  Shield,
  Target,
  TrendingUp,
  User as UserIcon,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { auth, testFirestoreConnection } from './lib/firebase';
import {
  fetchBudgets,
  fetchIncome,
  fetchReminders,
  fetchSavingsGoals,
  fetchTransactions,
  fetchUserGroups,
  getOrCreateUserProfile,
  updateUserProfile,
} from './lib/firestore';
import { apiRequest } from './lib/api';
import { getT } from './i18n';
import type {
  BillingStatusResponse,
  BudgetRecord,
  FinancialSnapshot,
  GroupRecord,
  IncomeRecord,
  Language,
  PageId,
  ReminderRecord,
  SavingsGoalRecord,
  ThemeMode,
  TransactionRecord,
  UserProfile,
} from './types';

import { BrandMark } from './components/BrandMark';
import { LanguageSelector } from './components/LanguageSelector';
import { ThemeToggle } from './components/ThemeToggle';
import { LandingPage } from './components/LandingPage';
import { FirebaseAuthPage } from './components/FirebaseAuthPage';
import { MainDashboard } from './components/MainDashboard';
import { ExpensesView } from './components/ExpensesView';
import { IncomeView } from './components/IncomeView';
import { VoiceTrackerView } from './components/VoiceTrackerView';
import { GroupsView } from './components/GroupsView';
import { BillScannerView } from './components/BillScannerView';
import { AdvisorView } from './components/AdvisorView';
import { BudgetsView } from './components/BudgetsView';
import { GoalsView } from './components/GoalsView';
import { ReportsView } from './components/ReportsView';
import { RemindersView } from './components/RemindersView';
import { BillingView } from './components/BillingView';
import { ProfileSettingsView } from './components/ProfileSettingsView';
import { AdminView } from './components/AdminView';

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; message: string }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || 'Unexpected error occurred.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#070c18] p-6 text-center">
          <div className="max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] p-6 space-y-3">
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">Something went wrong</h1>
            <p className="text-xs text-slate-500 break-words">{this.state.message.slice(0, 260)}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold cursor-pointer"
            >
              Try again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem('vs_theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore
  }
  return 'dark';
}

function getInitialLang(): Language {
  try {
    const saved = localStorage.getItem('vs_lang');
    const valid: Language[] = ['mr', 'hi', 'en', 'gu', 'ta', 'te', 'kn', 'bn', 'ml', 'pa'];
    if (saved && valid.includes(saved as Language)) return saved as Language;
  } catch {
    // ignore
  }
  return 'en';
}

function AppShell() {
  const [authReady, setAuthReady] = useState(false);
  const [fbUser, setFbUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [page, setPage] = useState<PageId>('landing');
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [language, setLanguage] = useState<Language>(getInitialLang);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [expenseSearch, setExpenseSearch] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);

  // User data from Cloud Firestore
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [income, setIncome] = useState<IncomeRecord[]>([]);
  const [budgets, setBudgets] = useState<BudgetRecord[]>([]);
  const [goals, setGoals] = useState<SavingsGoalRecord[]>([]);
  const [reminders, setReminders] = useState<ReminderRecord[]>([]);
  const [groups, setGroups] = useState<GroupRecord[]>([]);
  const [billing, setBilling] = useState<BillingStatusResponse | null>(null);

  // Sync Tailwind v4 .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('vs_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem('vs_lang', language);
    } catch {
      // ignore
    }
  }, [language]);

  const loadBilling = useCallback(async () => {
    try {
      const res = await apiRequest<BillingStatusResponse>('/api/subscription/status');
      setBilling(res);
    } catch {
      // keep existing state if transient network error
    }
  }, []);

  const loadAllUserData = useCallback(async (uid: string) => {
    setDataLoading(true);
    try {
      const [txs, incs, buds, gls, rems, grps] = await Promise.all([
        fetchTransactions(uid),
        fetchIncome(uid),
        fetchBudgets(uid),
        fetchSavingsGoals(uid),
        fetchReminders(uid),
        fetchUserGroups(uid),
      ]);
      setTransactions(txs);
      setIncome(incs);
      setBudgets(buds);
      setGoals(gls);
      setReminders(rems);
      setGroups(grps);
      await loadBilling();
    } catch (err) {
      console.error('Failed loading user data:', err);
    } finally {
      setDataLoading(false);
    }
  }, [loadBilling]);

  useEffect(() => {
    void testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, async (u) => {
      setFbUser(u);
      if (u) {
        try {
          const prof = await getOrCreateUserProfile({
            uid: u.uid,
            email: u.email || '',
            name: u.displayName || u.email?.split('@')[0] || 'User',
            photoUrl: u.photoURL,
            preferredLanguage: getInitialLang(),
            preferredTheme: getInitialTheme(),
          });
          setProfile(prof);
          setLanguage(prof.language || getInitialLang());
          setTheme(prof.theme || getInitialTheme());
          setPage((prev) => (prev === 'landing' || prev === 'login' || prev === 'signup' || prev === 'forgot' ? 'dashboard' : prev));
          await loadAllUserData(u.uid);
        } catch (err) {
          console.error('Profile init failed:', err);
        }
      } else {
        setProfile(null);
        setTransactions([]);
        setIncome([]);
        setBudgets([]);
        setGoals([]);
        setReminders([]);
        setGroups([]);
        setBilling(null);
        setSelectedGroupId(null);
        setPage((prev) => (prev === 'login' || prev === 'signup' || prev === 'forgot' ? prev : 'landing'));
      }
      setAuthReady(true);
    });
    return unsub;
  }, [loadAllUserData]);

  const handleLanguageChange = useCallback(
    async (lang: Language) => {
      setLanguage(lang);
      if (fbUser) {
        try {
          await updateUserProfile(fbUser.uid, { language: lang });
          setProfile((p) => (p ? { ...p, language: lang } : p));
        } catch {
          // ignore
        }
      }
    },
    [fbUser]
  );

  const handleThemeChange = useCallback(
    async (next: ThemeMode) => {
      setTheme(next);
      if (fbUser) {
        try {
          await updateUserProfile(fbUser.uid, { theme: next });
          setProfile((p) => (p ? { ...p, theme: next } : p));
        } catch {
          // ignore
        }
      }
    },
    [fbUser]
  );

  const snapshot = useMemo<FinancialSnapshot>(() => {
    const now = new Date();
    const curMonth = now.toISOString().slice(0, 7);
    const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevMonth = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;

    const curTx = transactions.filter((x) => x.date.startsWith(curMonth));
    const prevTx = transactions.filter((x) => x.date.startsWith(prevMonth));
    const curInc = income.filter((x) => x.date.startsWith(curMonth));

    const monthlyExpenses = curTx.reduce((s, r) => s + r.amount, 0);
    const lastMonthExpenses = prevTx.reduce((s, r) => s + r.amount, 0);
    const monthlyIncome = curInc.reduce((s, r) => s + r.amount, 0);
    const monthlyBudget = profile?.monthlyBudget ?? 15000;
    const byCategory: Record<string, number> = {};
    for (const tx of curTx) {
      byCategory[tx.category] = (byCategory[tx.category] || 0) + tx.amount;
    }

    return {
      monthLabel: curMonth,
      monthlyIncome,
      monthlyExpenses,
      lastMonthExpenses,
      totalSavings: monthlyIncome - monthlyExpenses,
      monthlyBudget,
      remainingBudget: monthlyBudget - monthlyExpenses,
      byCategory,
      recentExpenses: transactions.slice(0, 15).map((x) => ({
        description: x.description,
        amount: x.amount,
        category: x.category,
        date: x.date,
        paymentMethod: x.paymentMethod,
      })),
      recentIncome: income.slice(0, 10).map((x) => ({
        description: x.description,
        amount: x.amount,
        source: x.source,
        date: x.date,
      })),
      upcomingReminders: reminders
        .filter((r) => !r.paid)
        .slice(0, 10)
        .map((r) => ({ title: r.title, amount: r.amount, dueDate: r.dueDate })),
      goalsSummary: goals.slice(0, 10).map((g) => ({
        title: g.title,
        currentAmount: g.currentAmount,
        targetAmount: g.targetAmount,
        targetDate: g.targetDate,
      })),
    };
  }, [transactions, income, reminders, goals, profile]);

  const t = getT(language);
  const planId = billing?.effectivePlan || 'free';
  const isAdmin = Boolean(billing?.isAdmin);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#070c18] text-slate-600 dark:text-slate-300 text-sm">
        Loading VoiceSpend AI...
      </div>
    );
  }

  // Unauthenticated routes
  if (!fbUser || !profile) {
    if (page === 'login' || page === 'signup' || page === 'forgot') {
      return (
        <FirebaseAuthPage
          mode={page}
          language={language}
          theme={theme}
          onLanguageChange={(l) => setLanguage(l)}
          onToggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          onNavigate={setPage}
        />
      );
    }
    return (
      <LandingPage
        theme={theme}
        onToggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        onNavigate={setPage}
      />
    );
  }

  const navItems: Array<{ id: PageId; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { id: 'voice', label: t.nav.voice, icon: Mic },
    { id: 'expenses', label: t.nav.expenses, icon: Wallet },
    { id: 'income', label: t.nav.income, icon: TrendingUp },
    { id: 'groups', label: t.nav.groups, icon: Users },
    { id: 'scanner', label: t.nav.scanner, icon: Receipt },
    { id: 'advisor', label: t.nav.advisor, icon: MessageSquare },
    { id: 'budgets', label: t.nav.budgets, icon: PiggyBank },
    { id: 'goals', label: t.nav.goals, icon: Target },
    { id: 'reports', label: t.nav.reports, icon: BarChart3 },
    { id: 'reminders', label: t.nav.reminders, icon: Bell },
    { id: 'plans', label: t.nav.plans, icon: CreditCard },
    { id: 'payments', label: t.nav.payments, icon: CreditCard },
    { id: 'profile', label: t.nav.profile, icon: UserIcon },
    { id: 'settings', label: t.nav.settings, icon: Settings },
  ];

  if (isAdmin) {
    navItems.push({ id: 'admin', label: t.nav.admin, icon: Shield });
  }

  const navigate = (next: PageId) => {
    if (next !== 'groups' && next !== 'group-detail') setSelectedGroupId(null);
    setPage(next);
    setDrawerOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#070c18] text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1020] no-print">
        <div className="h-16 px-5 flex items-center gap-2.5 border-b border-slate-200 dark:border-slate-800">
          <BrandMark size={28} />
          <span className="text-base font-bold tracking-tight whitespace-nowrap">VoiceSpend AI</span>
        </div>
        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto scrollbar-thin">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = page === item.id || (page === 'group-detail' && item.id === 'groups');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
        <div className="p-3 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => void signOut(auth)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>{t.nav.logout}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setDrawerOpen(false)} />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-white dark:bg-[#0a1020] h-full flex flex-col border-r border-slate-200 dark:border-slate-800">
            <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <BrandMark size={24} />
                <span className="font-bold text-sm">VoiceSpend AI</span>
              </div>
              <button type="button" onClick={() => setDrawerOpen(false)} className="p-1.5 cursor-pointer" aria-label="Close menu">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = page === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium cursor-pointer ${
                      active ? 'bg-blue-600 text-white' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => void signOut(auth)}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <LogOut className="w-4 h-4" /> {t.nav.logout}
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-14 px-4 lg:px-8 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0a1020]/95 backdrop-blur-sm flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
              {navItems.find((i) => i.id === page)?.label || t.nav.dashboard}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <LanguageSelector value={language} onChange={(l) => void handleLanguageChange(l)} planId={planId} compact />
            <ThemeToggle theme={theme} onToggle={() => void handleThemeChange(theme === 'dark' ? 'light' : 'dark')} />
          </div>
        </header>

        {/* Email verification notice */}
        {!fbUser.emailVerified && (
          <div className="px-4 lg:px-8 py-2.5 bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-900/60 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200 no-print">
            <span>{t.auth.verifyEmailBanner}</span>
            <button
              type="button"
              onClick={() => void sendEmailVerification(fbUser)}
              className="font-semibold underline cursor-pointer"
            >
              {t.auth.resendVerification}
            </button>
          </div>
        )}

        <main className="flex-1 p-4 lg:p-8 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
          {dataLoading && transactions.length === 0 && (
            <p className="text-xs text-slate-500 mb-4">{t.common.loading}</p>
          )}

          {page === 'dashboard' && (
            <MainDashboard
              language={language}
              transactions={transactions}
              income={income}
              groups={groups}
              reminders={reminders}
              monthlyBudget={profile.monthlyBudget ?? 15000}
              onNavigate={navigate}
            />
          )}

          {page === 'expenses' && (
            <ExpensesView
              uid={profile.uid}
              language={language}
              planId={planId}
              transactions={transactions}
              initialSearch={expenseSearch}
              onRefresh={() => loadAllUserData(profile.uid)}
              onNavigate={navigate}
            />
          )}

          {page === 'income' && (
            <IncomeView
              uid={profile.uid}
              language={language}
              income={income}
              onRefresh={() => loadAllUserData(profile.uid)}
            />
          )}

          {page === 'voice' && (
            <VoiceTrackerView
              uid={profile.uid}
              language={language}
              snapshot={snapshot}
              voiceCount={billing?.account.voiceCount || 0}
              voiceLimit={billing?.account.voiceLimit ?? 10}
              onRefresh={() => loadAllUserData(profile.uid)}
              onVoiceSearch={(q) => {
                setExpenseSearch(q);
                setPage('expenses');
              }}
              onNavigate={navigate}
            />
          )}

          {(page === 'groups' || page === 'group-detail') && (
            <GroupsView
              user={profile}
              language={language}
              planId={planId}
              groups={groups}
              selectedGroupId={selectedGroupId}
              onSelectGroup={(id) => {
                setSelectedGroupId(id);
                setPage(id ? 'group-detail' : 'groups');
              }}
              onRefreshGroups={() => loadAllUserData(profile.uid)}
              onNavigate={navigate}
            />
          )}

          {page === 'scanner' && (
            <BillScannerView
              uid={profile.uid}
              language={language}
              planId={planId}
              isAdmin={isAdmin}
              onRefresh={() => loadAllUserData(profile.uid)}
              onNavigate={navigate}
            />
          )}

          {page === 'advisor' && (
            <AdvisorView
              language={language}
              planId={planId}
              isAdmin={isAdmin}
              snapshot={snapshot}
              onNavigate={navigate}
            />
          )}

          {page === 'budgets' && (
            <BudgetsView
              uid={profile.uid}
              language={language}
              monthlyBudget={profile.monthlyBudget ?? 15000}
              savingsTarget={profile.savingsTarget ?? 5000}
              budgets={budgets}
              transactions={transactions}
              onRefresh={() => loadAllUserData(profile.uid)}
            />
          )}

          {page === 'goals' && (
            <GoalsView
              uid={profile.uid}
              language={language}
              goals={goals}
              onRefresh={() => loadAllUserData(profile.uid)}
            />
          )}

          {page === 'reports' && (
            <ReportsView
              language={language}
              planId={planId}
              isAdmin={isAdmin}
              transactions={transactions}
              income={income}
              onNavigate={navigate}
            />
          )}

          {page === 'reminders' && (
            <RemindersView
              uid={profile.uid}
              language={language}
              reminders={reminders}
              onRefresh={() => loadAllUserData(profile.uid)}
            />
          )}

          {(page === 'plans' || page === 'payments') && (
            <BillingView
              tab={page}
              language={language}
              billing={billing}
              onRefreshBilling={loadBilling}
            />
          )}

          {(page === 'profile' || page === 'settings') && (
            <ProfileSettingsView
              tab={page}
              user={profile}
              language={language}
              theme={theme}
              planId={planId}
              transactions={transactions}
              income={income}
              budgets={budgets}
              goals={goals}
              reminders={reminders}
              onLanguageChange={(l) => void handleLanguageChange(l)}
              onThemeChange={(next) => void handleThemeChange(next)}
              onRefresh={() => loadAllUserData(profile.uid)}
            />
          )}

          {page === 'admin' && isAdmin && <AdminView language={language} />}
        </main>

        {/* Mobile Bottom Navigation (compact <= 56px, total sticky < 15% of viewport) */}
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-20 h-14 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1020] grid grid-cols-5 no-print">
          {(
            [
              ['dashboard', LayoutDashboard, t.nav.dashboard],
              ['expenses', Wallet, t.nav.expenses],
              ['voice', Mic, 'Voice'],
              ['groups', Users, t.nav.groups],
              ['settings', Settings, t.nav.settings],
            ] as Array<[PageId, typeof LayoutDashboard, string]>
          ).map(([id, Icon, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => navigate(id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer ${
                page === id ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-[64px]">{label}</span>
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
