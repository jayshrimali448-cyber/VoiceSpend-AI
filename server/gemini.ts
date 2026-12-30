import { GoogleGenAI } from '@google/genai';
import type { ExpenseCategory, Language } from './types.ts';

const VALID_CATEGORIES: ExpenseCategory[] = [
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

const LANGUAGE_NAMES: Record<Language, string> = {
  en: 'English',
  mr: 'Marathi (मराठी)',
  hi: 'Hindi (हिंदी)',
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

export interface ParsedVoiceResult {
  intent: 'log_expense' | 'query_expenses' | 'clarify';
  assistantReply: string;
  expense: {
    amount: number;
    category: ExpenseCategory;
    description: string;
    date: string;
  } | null;
}

export async function parseMultilingualVoiceCommand(params: {
  text: string;
  language: Language;
  todayIso: string;
  monthlySummary: {
    month: string;
    total: number;
    count: number;
    byCategory: Record<string, number>;
  };
  monthlyBudget: number;
}): Promise<ParsedVoiceResult> {
  const ai = getGeminiClient();
  const langName = LANGUAGE_NAMES[params.language];

  const systemInstruction = `You are VoiceSpend AI, a multilingual personal expense tracking assistant.
Always respond in ${langName} for the "assistantReply" field, even if the user spoke in a mixed language (Hinglish / Marathi-English / Hindi / Marathi / English).
Today's date is ${params.todayIso}. Currency is Indian Rupee (INR, ₹).

Allowed canonical category keys (always return one of these exact English strings in "category"):
${VALID_CATEGORIES.join(', ')}

Category mapping hints:
- Tea / चहा / चाय / coffee / lunch / dinner / snacks / restaurant / hotel / जेवण / खाना -> food
- Petrol / पेट्रोल / diesel / auto / rickshaw / bus / train / cab / Uber / Ola / प्रवास / यात्रा -> transport
- Milk / दूध / vegetables / भाजी / सब्जी / kirana / किराणा / राशन / grocery -> groceries
- Electricity / वीज / बिजली / recharge / रिचार्ज / wifi / rent / भाडे / किराया / bill -> bills
- Clothes / कपडे / कपड़े / Amazon / shoes / shopping / खरेदी / खरीदारी -> shopping
- Medicine / औषध / दवाई / doctor / डॉक्टर / hospital -> health
- Movie / चित्रपट / फिल्म / game / outing -> entertainment
- Books / पुस्तके / किताब / fees / class / course -> education
- Anything unclear -> other

User's real spending summary for ${params.monthlySummary.month}:
- Total spent: ₹${params.monthlySummary.total}
- Number of expenses: ${params.monthlySummary.count}
- Monthly budget: ₹${params.monthlyBudget}
- Category breakdown (INR): ${JSON.stringify(params.monthlySummary.byCategory)}

Rules:
1. If the user describes an expense with a clear numeric amount (e.g., "आज 50 रुपये चहासाठी खर्च केले", "आज चाय के लिए 50 रुपये खर्च किए", "Today I spent 50 rupees on tea", "petrol 100"), return intent: "log_expense", populate "expense" with amount, canonical category, short concise description (in ${langName} or clear short label), and YYYY-MM-DD date (use ${params.todayIso} unless yesterday/specific date is mentioned). Set "assistantReply" to a friendly confirmation prompt in ${langName} asking the user to review and confirm before saving.
2. If the user asks about their spending, monthly expenses, remaining budget, or top category (e.g., "या महिन्याचा खर्च किती आहे?", "इस महीने का खर्च कितना है?", "Show my monthly expenses"), return intent: "query_expenses", expense: null, and write an accurate, helpful answer using the real summary numbers above in ${langName}.
3. If the speech is ambiguous, missing an amount (e.g., "spent money on tea" with no number), or unrelated/unclear, return intent: "clarify", expense: null, and politely ask for the missing details in ${langName}.`;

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
            enum: ['log_expense', 'query_expenses', 'clarify'],
          },
          assistantReply: {
            type: 'string',
            description: `Concise response strictly in ${langName}.`,
          },
          expense: {
            type: 'object',
            properties: {
              amount: { type: 'number' },
              category: { type: 'string', enum: VALID_CATEGORIES },
              description: { type: 'string' },
              date: { type: 'string' },
            },
            required: ['amount', 'category', 'description', 'date'],
          },
        },
        required: ['intent', 'assistantReply'],
      },
    },
  });

  const rawJson = interaction.output_text?.trim();
  if (!rawJson) {
    throw new Error('EMPTY_AI_RESPONSE');
  }
  const parsed = JSON.parse(rawJson) as {
    intent?: string;
    assistantReply?: string;
    expense?: {
      amount?: number;
      category?: string;
      description?: string;
      date?: string;
    } | null;
  };

  const intent: ParsedVoiceResult['intent'] =
    parsed.intent === 'log_expense' || parsed.intent === 'query_expenses' || parsed.intent === 'clarify'
      ? parsed.intent
      : 'clarify';

  let expense: ParsedVoiceResult['expense'] = null;
  if (intent === 'log_expense' && parsed.expense && typeof parsed.expense.amount === 'number' && parsed.expense.amount > 0) {
    const category = VALID_CATEGORIES.includes(parsed.expense.category as ExpenseCategory)
      ? (parsed.expense.category as ExpenseCategory)
      : 'other';
    const dateStr =
      typeof parsed.expense.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.expense.date)
        ? parsed.expense.date
        : params.todayIso;
    expense = {
      amount: Math.round(parsed.expense.amount * 100) / 100,
      category,
      description: (parsed.expense.description || category).slice(0, 120),
      date: dateStr,
    };
  }

  return {
    intent: expense ? 'log_expense' : intent === 'log_expense' ? 'clarify' : intent,
    assistantReply: parsed.assistantReply || '',
    expense,
  };
}

export async function runExpenseChat(params: {
  message: string;
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
  language: Language;
  todayIso: string;
  monthlySummary: {
    month: string;
    total: number;
    count: number;
    byCategory: Record<string, number>;
    recent: Array<{ amount: number; category: string; description: string; date: string }>;
  };
  monthlyBudget: number;
}): Promise<string> {
  const ai = getGeminiClient();
  const langName = LANGUAGE_NAMES[params.language];

  const systemInstruction = `You are VoiceSpend AI, a concise, practical personal finance & expense assistant.
Always reply strictly in ${langName}.
Today is ${params.todayIso}. Currency is Indian Rupee (₹).

Real user data for ${params.monthlySummary.month}:
- Total spent this month: ₹${params.monthlySummary.total}
- Monthly budget: ₹${params.monthlyBudget}
- Remaining budget: ₹${params.monthlyBudget - params.monthlySummary.total}
- Number of expenses: ${params.monthlySummary.count}
- Spending by category: ${JSON.stringify(params.monthlySummary.byCategory)}
- Recent expenses: ${JSON.stringify(params.monthlySummary.recent)}

Keep responses clear, helpful, accurate with exact INR numbers, and concise (2–5 sentences unless a breakdown list is requested). Do not invent expenses that are not in the data above.`;

  const historyInput = params.history.slice(-8).map((turn) => ({
    type: turn.role === 'user' ? ('user_input' as const) : ('model_output' as const),
    content: [{ type: 'text' as const, text: turn.text }],
  }));

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: [
      ...historyInput,
      { type: 'user_input', content: [{ type: 'text', text: params.message }] },
    ],
    system_instruction: systemInstruction,
    generation_config: { thinking_level: 'low' },
    store: false,
  });

  return interaction.output_text?.trim() || '';
}
