export type Language = 'mr' | 'hi' | 'en' | 'gu' | 'ta' | 'te' | 'kn' | 'bn' | 'ml' | 'pa';
export type ThemeMode = 'light' | 'dark';

export type ExpenseCategory =
  | 'food'
  | 'shopping'
  | 'travel'
  | 'petrol'
  | 'rent'
  | 'electricity'
  | 'education'
  | 'medical'
  | 'entertainment'
  | 'recharge'
  | 'bills'
  | 'others';

export type PaymentMethod =
  | 'cash'
  | 'upi'
  | 'google_pay'
  | 'phonepe'
  | 'paytm'
  | 'debit_card'
  | 'credit_card'
  | 'bank_transfer';

export type IncomeSource =
  | 'salary'
  | 'freelancing'
  | 'business'
  | 'pocket_money'
  | 'gifts'
  | 'other';

export type ReminderCategory =
  | 'electricity'
  | 'recharge'
  | 'internet'
  | 'rent'
  | 'emi'
  | 'insurance'
  | 'netflix'
  | 'other';

export type PlanId = 'free' | 'pro_monthly' | 'pro_quarterly' | 'pro_yearly';
export type BillingStatus = 'active' | 'cancelled' | 'expired' | 'halted';

export type PageId =
  | 'landing'
  | 'login'
  | 'signup'
  | 'forgot'
  | 'dashboard'
  | 'expenses'
  | 'income'
  | 'groups'
  | 'group-detail'
  | 'voice'
  | 'scanner'
  | 'advisor'
  | 'budgets'
  | 'goals'
  | 'reports'
  | 'reminders'
  | 'plans'
  | 'payments'
  | 'profile'
  | 'settings'
  | 'admin';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  photoUrl?: string;
  language: Language;
  theme: ThemeMode;
  role: 'user';
  monthlyBudget?: number;
  savingsTarget?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TransactionRecord {
  id: string;
  ownerId: string;
  amount: number;
  category: ExpenseCategory;
  paymentMethod: PaymentMethod;
  description: string;
  date: string; // YYYY-MM-DD
  notes?: string;
  tags?: string[];
  rawSpeech?: string;
  receiptName?: string;
  language?: Language;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface IncomeRecord {
  id: string;
  ownerId: string;
  amount: number;
  source: IncomeSource;
  description: string;
  date: string;
  recurring: boolean;
  frequency: 'monthly' | 'weekly' | 'yearly' | 'once';
  paymentMethod?: PaymentMethod;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BudgetRecord {
  id: string;
  ownerId: string;
  scope: 'monthly' | 'weekly' | 'category' | 'savings';
  category?: string;
  limit: number;
  monthKey: string; // YYYY-MM
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavingsGoalRecord {
  id: string;
  ownerId: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ReminderRecord {
  id: string;
  ownerId: string;
  title: string;
  category: ReminderCategory;
  amount: number;
  dueDate: string;
  recurring: boolean;
  frequency: 'monthly' | 'quarterly' | 'yearly' | 'once';
  paid: boolean;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NotificationRecord {
  id: string;
  ownerId: string;
  title: string;
  message: string;
  kind: 'budget' | 'reminder' | 'group' | 'system';
  read: boolean;
  createdAt?: unknown;
}

export interface GroupRecord {
  id: string;
  name: string;
  description?: string;
  category: 'trip' | 'college' | 'family' | 'roommates' | 'other';
  ownerId: string;
  memberIds: string[];
  inviteCode: string;
  currency: 'INR';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GroupMemberRecord {
  id: string;
  groupId: string;
  name: string;
  email?: string;
  userId?: string;
  role: 'owner' | 'member';
  addedBy: string;
  createdAt?: unknown;
}

export interface GroupExpensePayer {
  memberId: string;
  amount: number;
}

export interface GroupExpenseShare {
  memberId: string;
  amount: number;
  paid?: boolean;
}

export interface GroupExpenseRecord {
  id: string;
  groupId: string;
  createdBy: string;
  title: string;
  amount: number;
  category: string;
  date: string;
  splitType: 'equal' | 'custom' | 'percentage';
  payers: GroupExpensePayer[];
  shares: GroupExpenseShare[];
  excludedMemberIds?: string[];
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SettlementRecord {
  id: string;
  groupId: string;
  fromMemberId: string;
  toMemberId: string;
  amount: number;
  status: 'pending' | 'confirmed';
  method?: string;
  note?: string;
  recordedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PlanDefinition {
  id: PlanId;
  name: string;
  priceInr: number;
  intervalLabel: string;
  durationDays: number;
  maxExpensesPerMonth: number | null;
  maxGroups: number | null;
  maxVoicePerMonth: number | null;
  languagesCount: number;
  aiAdvisor: boolean;
  aiBillScanner: boolean;
  exportsPdfExcel: boolean;
  savingsGoals: boolean;
  recurringReminders: boolean;
}

export interface PaymentLogRecord {
  id: string;
  uid: string;
  email: string;
  userName: string;
  planId: PlanId;
  amount: number;
  currency: string;
  status: 'captured' | 'failed';
  method: string;
  razorpayPaymentId: string;
  razorpaySubscriptionId: string | null;
  invoiceNumber: string;
  errorReason: string | null;
  createdAt: string;
}

export interface BillingStatusResponse {
  isAdmin: boolean;
  effectivePlan: PlanId;
  planDetails: PlanDefinition;
  account: {
    uid: string;
    planId: PlanId;
    status: BillingStatus;
    startedAt: string | null;
    expiresAt: string | null;
    voiceCount: number;
    voiceLimit: number | null;
    suspended: boolean;
  };
  payments: PaymentLogRecord[];
  razorpay: {
    configured: boolean;
    keyConfigured: boolean;
    testMode: boolean;
    missingEnvVars: string[];
    configuredPlans: Record<'pro_monthly' | 'pro_quarterly' | 'pro_yearly', boolean>;
  };
  catalog: PlanDefinition[];
}

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'food',
  'shopping',
  'travel',
  'petrol',
  'rent',
  'electricity',
  'education',
  'medical',
  'entertainment',
  'recharge',
  'bills',
  'others',
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'upi',
  'google_pay',
  'phonepe',
  'paytm',
  'cash',
  'debit_card',
  'credit_card',
  'bank_transfer',
];

export const INCOME_SOURCES: IncomeSource[] = [
  'salary',
  'freelancing',
  'business',
  'pocket_money',
  'gifts',
  'other',
];

export const REMINDER_CATEGORIES: ReminderCategory[] = [
  'electricity',
  'recharge',
  'internet',
  'rent',
  'emi',
  'insurance',
  'netflix',
  'other',
];

export interface ParsedVoiceEntry {
  entryType: 'expense' | 'income';
  amount: number;
  category: ExpenseCategory;
  incomeSource: IncomeSource;
  paymentMethod: PaymentMethod;
  description: string;
  date: string;
}

export interface FinancialSnapshot {
  monthLabel: string;
  monthlyIncome: number;
  monthlyExpenses: number;
  lastMonthExpenses: number;
  totalSavings: number;
  monthlyBudget: number;
  remainingBudget: number;
  byCategory: Record<string, number>;
  recentExpenses: Array<{ description: string; amount: number; category: string; date: string; paymentMethod: string }>;
  recentIncome: Array<{ description: string; amount: number; source: string; date: string }>;
  upcomingReminders: Array<{ title: string; amount: number; dueDate: string }>;
  goalsSummary: Array<{ title: string; currentAmount: number; targetAmount: number; targetDate: string }>;
}
