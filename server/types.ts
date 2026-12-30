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

export interface UserSettings {
  language: Language;
  monthlyBudget: number;
}

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
  // Server-controlled trial & subscription fields (never writable by client)
  trialStartDate: string;
  trialEndDate: string;
  subscriptionStatus: SubscriptionStatus;
  subscriptionStartDate: string | null;
  subscriptionEndDate: string | null;
  paymentReference: string | null;
  razorpaySubscriptionId: string | null;
  cancelAtPeriodEnd: boolean;
  settings: UserSettings;
}

export interface ExpenseRecord {
  id: string;
  userId: string;
  amount: number;
  category: ExpenseCategory;
  description: string;
  rawSpeech: string | null;
  language: Language;
  date: string; // YYYY-MM-DD
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  userId: string;
  amount: number;
  currency: string;
  status: 'captured' | 'failed' | 'refunded';
  razorpayPaymentId: string;
  razorpaySubscriptionId: string;
  method: string;
  description: string;
  createdAt: string;
}

export interface SessionRecord {
  tokenHash: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

export interface StoreData {
  users: UserRecord[];
  expenses: ExpenseRecord[];
  payments: PaymentRecord[];
  sessions: SessionRecord[];
}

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

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  settings: UserSettings;
  access: AccessState;
}
