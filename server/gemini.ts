import { GoogleGenAI } from '@google/genai';
import type { ExpenseCategory, IncomeSource, Language, PaymentMethod } from './types.ts';

const VALID_CATEGORIES: ExpenseCategory[] = [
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

const VALID_PAYMENT_METHODS: PaymentMethod[] = [
  'cash',
  'upi',
  'google_pay',
  'phonepe',
  'paytm',
  'debit_card',
  'credit_card',
  'bank_transfer',
];

const VALID_INCOME_SOURCES: IncomeSource[] = [
  'salary',
  'freelancing',
  'business',
  'pocket_money',
  'gifts',
  'other',
];

export const LANGUAGE_NAMES: Record<Language, string> = {
  mr: 'Marathi (मराठी)',
  hi: 'Hindi (हिंदी)',
  en: 'English',
  gu: 'Gujarati (ગુજરાતી)',
  ta: 'Tamil (தமிழ்)',
  te: 'Telugu (తెలుగు)',
  kn: 'Kannada (ಕನ್ನಡ)',
  bn: 'Bengali (বাংলা)',
  ml: 'Malayalam (മലയാളം)',
  pa: 'Punjabi (ਪੰਜਾਬੀ)',
};

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

let cachedAudioAi: GoogleGenAI | null = null;
function getAudioGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  if (!cachedAudioAi) {
    cachedAudioAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAudioAi;
}

export interface ParsedVoiceEntry {
  entryType: 'expense' | 'income';
  amount: number;
  category: ExpenseCategory;
  incomeSource: IncomeSource;
  paymentMethod: PaymentMethod;
  description: string;
  date: string;
}

export interface ParsedVoiceResult {
  intent: 'log_entries' | 'search' | 'query_finance' | 'clarify';
  detectedLanguage: Language;
  assistantReply: string;
  searchQuery: string | null;
  entries: ParsedVoiceEntry[];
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

const VALID_AUDIO_MIMES = [
  'audio/webm',
  'audio/mp4',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/ogg',
  'audio/aac',
  'audio/x-m4a',
  'audio/flac',
] as const;

export function normalizeAudioMime(raw: string): string {
  const base = raw.split(';')[0].trim().toLowerCase();
  if (base === 'audio/m4a') return 'audio/mp4';
  if (base === 'audio/x-m4a') return 'audio/mp4';
  if (base === 'audio/wave') return 'audio/wav';
  if ((VALID_AUDIO_MIMES as readonly string[]).includes(base)) return base;
  return 'audio/webm';
}

export async function transcribeAudioClip(params: {
  base64Data: string;
  mimeType: string;
  preferredLanguage?: Language;
}): Promise<string> {
  const audioAi = getAudioGeminiClient();
  const normalizedMime = normalizeAudioMime(params.mimeType);
  const langHint =
    params.preferredLanguage && LANGUAGE_NAMES[params.preferredLanguage]
      ? ` The speaker may use ${LANGUAGE_NAMES[params.preferredLanguage]}, Marathi, Hindi, or English (including mixed words like "tea", "lunch", "petrol", "UPI").`
      : ' The speaker may use Marathi (मराठी), Hindi (हिंदी), or English (including Indian currency "rupees / रुपये").';

  const interaction = await audioAi.interactions.create({
    model: 'gemini-3.5-transcribe',
    input: [
      {
        type: 'audio',
        data: params.base64Data,
        mime_type: normalizedMime,
      },
      {
        type: 'text',
        text: `Transcribe this spoken expense/income note accurately verbatim in the original spoken language script (Devanagari for Marathi/Hindi, Latin for English). Keep numbers as digits (e.g., 20, 100, 500). Output ONLY the transcribed sentence with no extra commentary.${langHint}`,
      },
    ],
    store: false,
  });

  return interaction.output_text?.trim() || '';
}

export async function parseMultilingualVoiceCommand(params: {
  text: string;
  language: Language;
  autoDetectLanguage?: boolean;
  todayIso: string;
  snapshot?: FinancialSnapshot;
}): Promise<ParsedVoiceResult> {
  const ai = getGeminiClient();
  const langName = LANGUAGE_NAMES[params.language];
  const snap = params.snapshot;

  const langRule = params.autoDetectLanguage
    ? `AUTO-DETECT LANGUAGE: Detect whether the user's input is Marathi ("mr"), Hindi ("hi"), English ("en"), or another Indian language (gu/ta/te/kn/bn/ml/pa). Return that code in "detectedLanguage". Write "assistantReply" in the detected language (defaulting to ${langName} if ambiguous).`
    : `STRICT LANGUAGE RULE: Write "assistantReply" strictly in ${langName}. Never mix unrelated languages unintentionally. Set "detectedLanguage" to the actual spoken language ("mr", "hi", "en", etc., defaulting to "${params.language}").`;

  const systemInstruction = `You are VoiceSpend AI, a multilingual personal expense and income tracker.
${langRule}
Today's date is ${params.todayIso}. Currency is Indian Rupee (INR, ₹).

Allowed expense categories: ${VALID_CATEGORIES.join(', ')}
Allowed income sources: ${VALID_INCOME_SOURCES.join(', ')}
Allowed payment methods: ${VALID_PAYMENT_METHODS.join(', ')}

Mapping guide:
- Tea/chai/coffee/snacks/breakfast/lunch/dinner/food/चहा/नाश्ता/जेवण/लंच/खान/खाना/भोजन/चाय -> food
- Petrol/diesel/fuel/पेट्रोल/डीझेल -> petrol
- Auto/cab/Uber/Ola/bus/train/flight/travel/प्रवास/यात्रा -> travel
- Clothes/Amazon/Flipkart/shopping/खरेदी/खरीदारी -> shopping
- Rent/भाडे/किराया -> rent
- Electricity/light bill/वीज/बिजली -> electricity
- Books/fees/tuition/college/education/शिक्षण -> education
- Medicine/doctor/hospital/औषध/दवाई -> medical
- Movie/Netflix/game/entertainment/चित्रपट/फिल्म -> entertainment
- Mobile recharge/Jio/Airtel/WiFi/रिचार्ज -> recharge
- Other bills -> bills
- Anything else -> others
- Salary/पगार/वेतन -> income source: salary
- Freelancing/client payment -> freelancing
- Business/shop income -> business
- Pocket money/पॉकेटमनी -> pocket_money
- Gift/भेट -> gifts
- Payment methods: gpay/google pay -> google_pay, phonepe -> phonepe, paytm -> paytm, upi -> upi, card/debit -> debit_card, credit card -> credit_card, bank/neft/imps -> bank_transfer, cash/रोख -> cash (default cash if unspecified).

${snap ? `User's real financial snapshot (${snap.monthLabel}):
- Monthly income: ₹${snap.monthlyIncome}
- Monthly expenses: ₹${snap.monthlyExpenses}
- Last month expenses: ₹${snap.lastMonthExpenses}
- Net savings: ₹${snap.totalSavings}
- Monthly budget: ₹${snap.monthlyBudget} (Remaining: ₹${snap.remainingBudget})
- Category spending: ${JSON.stringify(snap.byCategory)}` : ''}

Instructions:
1. Users can speak naturally in Marathi, Hindi, or English (e.g., "आज चहावर 20 रुपये खर्च केले", "आज लंचवर 200 रुपये खर्च झाले", "मैंने आज चाय पर 20 रुपये खर्च किए", "I spent 100 rupees on snacks") or MULTIPLE entries in a single sentence. Extract ALL of them in "entries" and return intent "log_entries". Keep each description concise and faithful to what they said (e.g., "Tea / चहा", "Snacks", "Lunch", "Petrol").
2. For income (e.g., "आज मला 15000 रुपये पगार मिळाला", "Received 5000 freelance payment"), set entryType to "income" and populate "incomeSource".
3. For search requests (e.g., "Show my petrol expenses", "Search food"), return intent "search" and set "searchQuery".
4. For financial questions (e.g., "या महिन्याचा खर्च किती?", "How much did I save?", "What is my top category?"), return intent "query_finance" using ONLY the real snapshot numbers above.
5. If missing a clear numeric amount or ambiguous, return intent "clarify" and ask politely in ${langName}.`;

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: params.text,
    system_instruction: systemInstruction,
    generation_config: { thinking_level: 'low' },
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          intent: {
            type: 'string',
            enum: ['log_entries', 'search', 'query_finance', 'clarify'],
          },
          detectedLanguage: {
            type: 'string',
            enum: ['mr', 'hi', 'en', 'gu', 'ta', 'te', 'kn', 'bn', 'ml', 'pa'],
          },
          assistantReply: { type: 'string' },
          searchQuery: { type: 'string' },
          entries: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                entryType: { type: 'string', enum: ['expense', 'income'] },
                amount: { type: 'number' },
                category: { type: 'string', enum: VALID_CATEGORIES },
                incomeSource: { type: 'string', enum: VALID_INCOME_SOURCES },
                paymentMethod: { type: 'string', enum: VALID_PAYMENT_METHODS },
                description: { type: 'string' },
                date: { type: 'string' },
              },
              required: ['entryType', 'amount', 'category', 'paymentMethod', 'description', 'date'],
            },
          },
        },
        required: ['intent', 'assistantReply'],
      },
    },
  });

  const rawJson = interaction.output_text?.trim();
  if (!rawJson) throw new Error('EMPTY_AI_RESPONSE');

  const parsed = JSON.parse(rawJson) as {
    intent?: string;
    detectedLanguage?: string;
    assistantReply?: string;
    searchQuery?: string;
    entries?: Array<{
      entryType?: string;
      amount?: number;
      category?: string;
      incomeSource?: string;
      paymentMethod?: string;
      description?: string;
      date?: string;
    }>;
  };

  const validLangs = Object.keys(LANGUAGE_NAMES) as Language[];
  const detectedLanguage: Language =
    parsed.detectedLanguage && validLangs.includes(parsed.detectedLanguage as Language)
      ? (parsed.detectedLanguage as Language)
      : params.language;

  const entries: ParsedVoiceEntry[] = [];
  if (Array.isArray(parsed.entries)) {
    for (const item of parsed.entries.slice(0, 10)) {
      if (typeof item.amount !== 'number' || !Number.isFinite(item.amount) || item.amount <= 0) continue;
      const entryType = item.entryType === 'income' ? 'income' : 'expense';
      const category = VALID_CATEGORIES.includes(item.category as ExpenseCategory)
        ? (item.category as ExpenseCategory)
        : 'others';
      const incomeSource = VALID_INCOME_SOURCES.includes(item.incomeSource as IncomeSource)
        ? (item.incomeSource as IncomeSource)
        : 'other';
      const paymentMethod = VALID_PAYMENT_METHODS.includes(item.paymentMethod as PaymentMethod)
        ? (item.paymentMethod as PaymentMethod)
        : 'cash';
      const date = typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date) ? item.date : params.todayIso;
      entries.push({
        entryType,
        amount: Math.round(item.amount * 100) / 100,
        category,
        incomeSource,
        paymentMethod,
        description: (item.description || (entryType === 'income' ? incomeSource : category)).slice(0, 160),
        date,
      });
    }
  }

  let intent: ParsedVoiceResult['intent'] = 'clarify';
  if (parsed.intent === 'log_entries' && entries.length > 0) intent = 'log_entries';
  else if (parsed.intent === 'search') intent = 'search';
  else if (parsed.intent === 'query_finance') intent = 'query_finance';
  else if (entries.length > 0) intent = 'log_entries';

  return {
    intent,
    detectedLanguage,
    assistantReply: parsed.assistantReply || '',
    searchQuery: typeof parsed.searchQuery === 'string' && parsed.searchQuery.trim() ? parsed.searchQuery.trim() : null,
    entries,
  };
}

export interface ScannedBillResult {
  shopName: string;
  date: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  suggestedCategory: ExpenseCategory;
  paymentMethod: PaymentMethod;
  items: Array<{ name: string; quantity: number; price: number }>;
}

export async function scanBillReceipt(params: {
  base64Data: string;
  mimeType: string;
  language: Language;
  todayIso: string;
}): Promise<ScannedBillResult> {
  const ai = getGeminiClient();
  const langName = LANGUAGE_NAMES[params.language];
  const isPdf = params.mimeType === 'application/pdf';

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: [
      {
        type: isPdf ? 'document' : 'image',
        mime_type: params.mimeType,
        data: params.base64Data,
      },
      {
        type: 'text',
        text: `Extract the exact receipt/bill details from this document.
Today's date (fallback only if unreadable): ${params.todayIso}.
Return shopName (concise), date (YYYY-MM-DD), subtotal, taxAmount, totalAmount (numeric INR), suggestedCategory (one of: ${VALID_CATEGORIES.join(', ')}), paymentMethod (one of: ${VALID_PAYMENT_METHODS.join(', ')}), and items array [{ name, quantity, price }].
Never invent line items or prices that are not visible on the bill. If the text is unreadable, return 0 for missing numeric amounts and an empty items array. Keep readable item names natural (or concise ${langName} where helpful).`,
      },
    ],
    store: false,
    generation_config: { thinking_level: 'low' },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          shopName: { type: 'string' },
          date: { type: 'string' },
          subtotal: { type: 'number' },
          taxAmount: { type: 'number' },
          totalAmount: { type: 'number' },
          suggestedCategory: { type: 'string', enum: VALID_CATEGORIES },
          paymentMethod: { type: 'string', enum: VALID_PAYMENT_METHODS },
          items: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                quantity: { type: 'number' },
                price: { type: 'number' },
              },
              required: ['name', 'quantity', 'price'],
            },
          },
        },
        required: ['shopName', 'date', 'totalAmount', 'suggestedCategory', 'items'],
      },
    },
  });

  const rawJson = interaction.output_text?.trim();
  if (!rawJson) throw new Error('EMPTY_AI_RESPONSE');

  const parsed = JSON.parse(rawJson) as Partial<ScannedBillResult>;
  const category = VALID_CATEGORIES.includes(parsed.suggestedCategory as ExpenseCategory)
    ? (parsed.suggestedCategory as ExpenseCategory)
    : 'others';
  const paymentMethod = VALID_PAYMENT_METHODS.includes(parsed.paymentMethod as PaymentMethod)
    ? (parsed.paymentMethod as PaymentMethod)
    : 'upi';
  const date = typeof parsed.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.date) ? parsed.date : params.todayIso;

  return {
    shopName: (parsed.shopName || 'Receipt Expense').slice(0, 140),
    date,
    subtotal: Number.isFinite(parsed.subtotal) ? Math.max(0, Number(parsed.subtotal)) : 0,
    taxAmount: Number.isFinite(parsed.taxAmount) ? Math.max(0, Number(parsed.taxAmount)) : 0,
    totalAmount: Number.isFinite(parsed.totalAmount) ? Math.max(0, Number(parsed.totalAmount)) : 0,
    suggestedCategory: category,
    paymentMethod,
    items: Array.isArray(parsed.items)
      ? parsed.items.slice(0, 40).map((it) => ({
          name: String(it.name || '').slice(0, 120),
          quantity: Number.isFinite(it.quantity) && it.quantity > 0 ? Number(it.quantity) : 1,
          price: Number.isFinite(it.price) && it.price >= 0 ? Number(it.price) : 0,
        }))
      : [],
  };
}

export async function runMoneyAdvisor(params: {
  message: string;
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
  language: Language;
  todayIso: string;
  snapshot: FinancialSnapshot;
}): Promise<string> {
  const ai = getGeminiClient();
  const langName = LANGUAGE_NAMES[params.language];
  const s = params.snapshot;

  const systemInstruction = `You are VoiceSpend AI Assistant, a careful personal finance advisor.
STRICT LANGUAGE RULE: Reply ONLY in ${langName}. Never mix unrelated languages.
Today is ${params.todayIso}. Currency is Indian Rupee (₹).

AUTHENTICATED USER'S REAL FINANCIAL DATA (${s.monthLabel}):
- Monthly Income: ₹${s.monthlyIncome}
- Monthly Expenses: ₹${s.monthlyExpenses}
- Last Month Expenses: ₹${s.lastMonthExpenses}
- Net Savings: ₹${s.totalSavings}
- Monthly Budget: ₹${s.monthlyBudget}
- Remaining Budget: ₹${s.remainingBudget}
- Spending by Category: ${JSON.stringify(s.byCategory)}
- Recent Expenses: ${JSON.stringify(s.recentExpenses.slice(0, 15))}
- Recent Income: ${JSON.stringify(s.recentIncome.slice(0, 10))}
- Upcoming Bill Reminders: ${JSON.stringify(s.upcomingReminders.slice(0, 10))}
- Savings Goals: ${JSON.stringify(s.goalsSummary.slice(0, 10))}

STRICT ACCURACY RULES:
- Use ONLY the real numbers provided above. Never invent transactions, income, or savings figures.
- If a figure is ₹0 or missing because the user hasn't logged entries yet, honestly say so and suggest logging it.
- Give practical, concise answers (3–6 lines or a crisp list when comparisons are asked).`;

  const historyInput = params.history.slice(-8).map((turn) => ({
    type: turn.role === 'user' ? ('user_input' as const) : ('model_output' as const),
    content: [{ type: 'text' as const, text: turn.text }],
  }));

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: [
      ...historyInput,
      { type: 'user_input', content: [{ type: 'text' as const, text: params.message }] },
    ],
    system_instruction: systemInstruction,
    generation_config: { thinking_level: 'low' },
    store: false,
  });

  return interaction.output_text?.trim() || '';
}
