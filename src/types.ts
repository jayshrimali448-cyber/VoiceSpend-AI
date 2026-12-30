export type Language = 'en' | 'mr' | 'hi';

export type ExpenseCategory =
  | 'food'
  | 'transport'
  | 'groceries'
  | 'bills'
  | 'shopping'
  | 'health'
  | 'entertainment'
  | 'education'
  | 'other';

export type SubscriptionStatus = 'trial' | 'active' | 'cancelled' | 'expired' | 'past_due';

export interface AccessState {
  state: 'trial' | 'active' | 'cancelled_active' | 'expired';
  inTrial: boolean;
  hasAccess: boolean;
  trialStartDate: string;
  trialEndDate: string;
  subscriptionStatus: SubscriptionStatus;
  subscriptionStartDate: string | null;
  subscriptionEndDate: string | null;
  paymentReference: string | null;
  cancelAtPeriodEnd: boolean;
  serverTime: string;
  daysRemaining: number;
}

export interface UserSettings {
  language: Language;
  monthlyBudget: number;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  settings: UserSettings;
  access: AccessState;
}

export interface Expense {
  id: string;
  userId: string;
  amount: number;
  category: ExpenseCategory;
  description: string;
  rawSpeech: string | null;
  language: Language;
  date: string;
  createdAt: string;
}

export interface MonthlySummary {
  month: string;
  total: number;
  count: number;
  byCategory: Record<string, number>;
  recent: Expense[];
}

export interface PaymentItem {
  id: string;
  amount: number;
  currency: string;
  status: 'captured' | 'failed' | 'refunded';
  razorpayPaymentId: string;
  razorpaySubscriptionId: string;
  method: string;
  description: string;
  createdAt: string;
}

export interface SubscriptionStatusResponse {
  configured: boolean;
  missingEnvVars: string[];
  planAmountInr: number;
  currency: string;
  access: AccessState;
  payments: PaymentItem[];
}

export interface VoiceParseResponse {
  intent: 'log_expense' | 'query_expenses' | 'clarify';
  assistantReply: string;
  expense: {
    amount: number;
    category: ExpenseCategory;
    description: string;
    date: string;
  } | null;
}

export type AppView =
  | 'dashboard'
  | 'voice'
  | 'add'
  | 'history'
  | 'budget'
  | 'analytics'
  | 'assistant'
  | 'settings'
  | 'subscription';

export const CATEGORY_LIST: ExpenseCategory[] = [
  'food',
  'transport',
  'groceries',
  'bills',
  'shopping',
  'health',
  'entertainment',
  'education',
  'other',
];

export const SPEECH_LOCALES: Record<Language, string> = {
  en: 'en-IN',
  mr: 'mr-IN',
  hi: 'hi-IN',
};
