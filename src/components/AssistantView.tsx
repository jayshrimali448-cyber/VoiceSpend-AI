import { useState, type FormEvent } from 'react';
import { Loader2, Send, Trash2 } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import { ApiError, apiRequest } from '../lib/api';
import type { Language } from '../types';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

interface AssistantViewProps {
  language: Language;
  onSubscriptionRequired: () => void;
}

export function AssistantView({ language, onSubscriptionRequired }: AssistantViewProps) {
  const t = TRANSLATIONS[language];
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  async function sendMessage(textToSend?: string) {
    const msg = (textToSend ?? input).trim();
    if (!msg || sending) return;

    setError('');
    setInput('');
    const userMsg: ChatMessage = { id: crypto.randomUUID(), role: 'user', text: msg };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setSending(true);

    try {
      const res = await apiRequest<{ reply: string }>('/api/ai/chat', {
        method: 'POST',
        body: {
          message: msg,
          language,
          history: messages.slice(-8).map((m) => ({ role: m.role, text: m.text })),
        },
      });
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: 'assistant', text: res.reply },
      ]);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 402 || err.code === 'SUBSCRIPTION_REQUIRED') {
          onSubscriptionRequired();
          return;
        }
        if (err.code === 'AI_NOT_CONFIGURED') setError(t.common.aiNotConfigured);
        else if (err.code === 'NETWORK_ERROR') setError(t.common.networkError);
        else setError(t.common.aiError);
      } else {
        setError(t.common.aiError);
      }
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void sendMessage();
  }

  return (
    <div className="max-w-3xl mx-auto flex flex-col gap-5">
      <div className="flex items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">{t.assistant.title}</h1>
          <p className="text-sm text-slate-400">{t.assistant.subtitle}</p>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setMessages([]);
              setError('');
            }}
            className="text-xs font-medium text-slate-400 hover:text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{t.assistant.clearChat}</span>
          </button>
        )}
      </div>

      <div className="bg-navy-900 border border-slate-800 rounded-xl p-5 flex flex-col gap-4 min-h-[380px] max-h-[520px]">
        <div className="flex-1 overflow-y-auto scrollbar-thin space-y-4 pr-1">
          {messages.length === 0 ? (
            <div className="space-y-4 py-6">
              <p className="text-sm text-slate-300">{t.assistant.welcomeMsg}</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {t.assistant.quickPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="p-3 text-left rounded-lg bg-navy-950 hover:bg-navy-850 border border-slate-800 text-xs text-slate-200 transition-colors cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] px-4 py-2.5 rounded-xl text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-royal-600 text-white'
                      : 'bg-navy-950 border border-slate-800 text-slate-100'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))
          )}

          {sending && (
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>{t.assistant.thinking}</span>
            </div>
          )}
        </div>

        {error && (
          <p role="alert" className="text-xs text-red-400">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="flex items-center gap-2.5 pt-3 border-t border-slate-800">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.assistant.placeholder}
            className="flex-1 px-3.5 py-2.5 rounded-lg bg-navy-950 border border-slate-700 text-white placeholder-slate-500 text-sm focus:border-royal-500"
          />
          <button
            type="submit"
            disabled={!input.trim() || sending}
            className="px-4 py-2.5 rounded-lg bg-royal-600 hover:bg-royal-700 text-white text-sm font-medium flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">{t.assistant.send}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
