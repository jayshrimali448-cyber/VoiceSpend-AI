export type Language = 'mr' | 'hi' | 'en' | 'gu' | 'ta' | 'te' | 'kn' | 'bn' | 'ml' | 'pa';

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

export type PlanId = 'free' | 'pro_monthly' | 'pro_quarterly' | 'pro_yearly';
export type BillingStatus = 'active' | 'cancelled' | 'expired' | 'halted';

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

export const PLAN_CATALOG: Record<PlanId, PlanDefinition> = {
  free: {
    id: 'free',
    name: 'Free',
    priceInr: 0,
    intervalLabel: 'Forever',
    durationDays: 0,
    maxExpensesPerMonth: 30,
    maxGroups: 1,
    maxVoicePerMonth: 10,
    languagesCount: 3,
    aiAdvisor: false,
    aiBillScanner: false,
    exportsPdfExcel: false,
    savingsGoals: false,
    recurringReminders: false,
  },
  pro_monthly: {
    id: 'pro_monthly',
    name: 'Pro Monthly',
    priceInr: 49,
    intervalLabel: 'per month',
    durationDays: 30,
    maxExpensesPerMonth: null,
    maxGroups: null,
    maxVoicePerMonth: null,
    languagesCount: 10,
    aiAdvisor: true,
    aiBillScanner: true,
    exportsPdfExcel: true,
    savingsGoals: true,
    recurringReminders: true,
  },
  pro_quarterly: {
    id: 'pro_quarterly',
    name: 'Pro Quarterly',
    priceInr: 129,
    intervalLabel: 'per 3 months',
    durationDays: 90,
    maxExpensesPerMonth: null,
    maxGroups: null,
    maxVoicePerMonth: null,
    languagesCount: 10,
    aiAdvisor: true,
    aiBillScanner: true,
    exportsPdfExcel: true,
    savingsGoals: true,
    recurringReminders: true,
  },
  pro_yearly: {
    id: 'pro_yearly',
    name: 'Pro Yearly',
    priceInr: 399,
    intervalLabel: 'per year',
    durationDays: 365,
    maxExpensesPerMonth: null,
    maxGroups: null,
    maxVoicePerMonth: null,
    languagesCount: 10,
    aiAdvisor: true,
    aiBillScanner: true,
    exportsPdfExcel: true,
    savingsGoals: true,
    recurringReminders: true,
  },
};

export interface BillingAccountRecord {
  uid: string;
  email: string;
  name: string;
  planId: PlanId;
  status: BillingStatus;
  startedAt: string | null;
  expiresAt: string | null;
  razorpaySubscriptionId: string | null;
  pendingPlanId: PlanId | null;
  voiceMonthKey: string;
  voiceCount: number;
  suspended: boolean;
  createdAt: string;
  lastSeenAt: string;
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

export interface SupportTicketRecord {
  id: string;
  uid: string | null;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'open' | 'resolved';
  createdAt: string;
}

export interface BillingStoreData {
  accounts: Record<string, BillingAccountRecord>;
  payments: PaymentLogRecord[];
  tickets: SupportTicketRecord[];
}
