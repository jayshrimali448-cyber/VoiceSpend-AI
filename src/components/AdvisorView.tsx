import { useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { apiRequest, ApiError } from '../lib/api';
import { getT } from '../i18n';
import type { FinancialSnapshot, Language, PageId, PlanId } from '../types';

interface Props {
  language: Language;
  planId: PlanId;
  isAdmin: boolean;
  snapshot: FinancialSnapshot;
  onNavigate: (page: PageId) => void;
}

interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

const PROMPTS = [
  'Where did I spend the most this month?',
  'How much did I save compared to last month?',
  'What is my remaining budget for this month?',
  'Give me 3 practical tips from my real spending.',
];

export function AdvisorView({ language, planId, isAdmin, snapshot, onNavigate }: Props) {
  const t = getT(language);
  const canUse = planId !== 'free' || isAdmin;
  const [messages, setMessages] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sendMessage(text?: string) {
    const q = (text ?? input).trim();
    if (!q) return;
    setError(null);
    setInput('');
    const nextHistory = [...messages, { role: 'user' as const, text: q }];
    setMessages(nextHistory);
    setBusy(true);
    try {
      const res = await apiRequest<{ reply: string }>('/api/ai/chat', {
        body: { message: q, language, snapshot, history: messages.slice(-8) },
      });
      setMessages([...nextHistory, { role: 'assistant', text: res.reply }]);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'PRO_REQUIRED') {
        setError('VoiceSpend AI Advisor requires a Pro plan.');
      } else if (err instanceof ApiError && err.code === 'AI_NOT_CONFIGURED') {
        setError('Gemini API key is not configured on the server yet.');
      } else {
        setError('Could not reach VoiceSpend AI Advisor. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">VoiceSpend AI Assistant</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Answers strictly using your real recorded income, expenses, budgets, goals, and reminders.
        </p>
      </div>

      {!canUse ? (
        <div className="p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] text-center space-y-3">
          <MessageSquare className="w-8 h-8 mx-auto text-blue-600 dark:text-blue-400" />
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Pro Feature: AI Money Advisor</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">{t.common.proFeatureNote}</p>
          <button
            type="button"
            onClick={() => onNavigate('plans')}
            className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
          >
            {t.common.upgradeToPro}
          </button>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] flex flex-col min-h-[460px]">
          <div className="flex-1 p-5 space-y-4 overflow-y-auto max-h-[520px]">
            {messages.length === 0 ? (
              <div className="py-10 text-center space-y-4">
                <p className="text-sm text-slate-500">Ask anything about your real finances:</p>
                <div className="flex flex-wrap justify-center gap-2">
                  {PROMPTS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => void sendMessage(p)}
                      className="text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, i) => (
                <div
                  key={i}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))
            )}
            {busy && <p className="text-xs text-slate-500">Thinking with your real data...</p>}
            {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="p-3 border-t border-slate-200 dark:border-slate-800 flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about spending, savings, or budgets..."
              className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
