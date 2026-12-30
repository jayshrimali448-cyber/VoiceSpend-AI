import { useEffect, useRef, useState } from 'react';
import { Check, Loader2, Mic, MicOff, Sparkles, Square } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import { ApiError, apiRequest } from '../lib/api';
import {
  CATEGORY_LIST,
  SPEECH_LOCALES,
  type ExpenseCategory,
  type Language,
  type VoiceParseResponse,
} from '../types';

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<{
    isFinal: boolean;
    [index: number]: { transcript: string };
  }>;
}

interface VoiceAssistantViewProps {
  language: Language;
  onExpenseSaved: () => Promise<void>;
  onGoToManual: () => void;
  onSubscriptionRequired: () => void;
}

function getSpeechConstructor(): (new () => SpeechRecognitionInstance) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function VoiceAssistantView({
  language,
  onExpenseSaved,
  onGoToManual,
  onSubscriptionRequired,
}: VoiceAssistantViewProps) {
  const t = TRANSLATIONS[language];
  const locale = SPEECH_LOCALES[language];
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const [supported] = useState<boolean>(() => getSpeechConstructor() !== null);

  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [assistantReply, setAssistantReply] = useState('');
  const [pendingExpense, setPendingExpense] = useState<{
    amount: string;
    category: ExpenseCategory;
    description: string;
    date: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore stop errors on unmount
      }
    };
  }, []);

  function startListening() {
    const SpeechCtor = getSpeechConstructor();
    if (!SpeechCtor) return;
    setErrorMsg('');
    setSavedNotice('');
    setAssistantReply('');
    setPendingExpense(null);

    try {
      const recognition = new SpeechCtor();
      recognition.lang = locale;
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let combined = '';
        for (let i = 0; i < event.results.length; i += 1) {
          combined += event.results[i][0].transcript;
        }
        setTranscript(combined.trim());
      };

      recognition.onerror = (event) => {
        setListening(false);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setErrorMsg(t.voice.micDenied);
        }
      };

      recognition.onend = () => {
        setListening(false);
      };

      recognitionRef.current = recognition;
      setListening(true);
      recognition.start();
    } catch {
      setListening(false);
      setErrorMsg(t.voice.micDenied);
    }
  }

  function stopListening() {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    setListening(false);
  }

  async function handleAnalyze(overrideText?: string) {
    const text = (overrideText ?? transcript).trim();
    if (!text) return;
    setAnalyzing(true);
    setErrorMsg('');
    setSavedNotice('');
    setPendingExpense(null);

    try {
      const res = await apiRequest<VoiceParseResponse>('/api/ai/parse-voice', {
        method: 'POST',
        body: { text, language },
      });
      setAssistantReply(res.assistantReply);
      if (res.intent === 'log_expense' && res.expense) {
        setPendingExpense({
          amount: String(res.expense.amount),
          category: res.expense.category,
          description: res.expense.description,
          date: res.expense.date,
        });
      }
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 402 || err.code === 'SUBSCRIPTION_REQUIRED') {
          onSubscriptionRequired();
          return;
        }
        if (err.code === 'AI_NOT_CONFIGURED') setErrorMsg(t.common.aiNotConfigured);
        else if (err.code === 'NETWORK_ERROR') setErrorMsg(t.common.networkError);
        else setErrorMsg(t.common.aiError);
      } else {
        setErrorMsg(t.common.aiError);
      }
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleConfirmSave() {
    if (!pendingExpense) return;
    const numericAmount = Number(pendingExpense.amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setErrorMsg(t.expenseForm.invalidAmount);
      return;
    }
    if (!pendingExpense.description.trim()) {
      setErrorMsg(t.expenseForm.missingDesc);
      return;
    }
    setSaving(true);
    setErrorMsg('');
    try {
      await apiRequest('/api/expenses', {
        method: 'POST',
        body: {
          amount: numericAmount,
          category: pendingExpense.category,
          description: pendingExpense.description.trim(),
          rawSpeech: transcript.trim() || null,
          language,
          date: pendingExpense.date,
        },
      });
      await onExpenseSaved();
      setSavedNotice(t.voice.savedSuccess);
      setPendingExpense(null);
      setTranscript('');
      setAssistantReply('');
    } catch (err) {
      if (err instanceof ApiError && (err.status === 402 || err.code === 'SUBSCRIPTION_REQUIRED')) {
        onSubscriptionRequired();
        return;
      }
      setErrorMsg(t.common.serverError);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">{t.voice.title}</h1>
        <p className="text-sm text-slate-400">{t.voice.subtitle}</p>
      </div>

      {/* Royal Blue Microphone Panel */}
      <section className="bg-navy-900 border border-slate-800 rounded-xl p-6 sm:p-8 flex flex-col items-center text-center space-y-5">
        {!supported && (
          <div className="w-full p-4 rounded-lg bg-navy-950 border border-amber-500/40 text-left space-y-1.5">
            <div className="flex items-center gap-2 text-amber-400 text-sm font-medium">
              <MicOff className="w-4 h-4 shrink-0" />
              <span>{t.voice.unsupportedTitle}</span>
            </div>
            <p className="text-xs text-slate-300">{t.voice.unsupportedDesc}</p>
            <button
              type="button"
              onClick={onGoToManual}
              className="text-xs font-medium text-royal-500 hover:text-blue-400 cursor-pointer"
            >
              {t.voice.goToManual}
            </button>
          </div>
        )}

        <div className="relative flex items-center justify-center">
          {listening && (
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-royal-500/40 animate-mic-ripple pointer-events-none"
            />
          )}
          <button
            type="button"
            disabled={!supported || analyzing}
            onClick={listening ? stopListening : startListening}
            aria-label={listening ? t.voice.tapToStop : t.voice.tapToSpeak}
            className={`relative z-10 w-24 h-24 rounded-full flex items-center justify-center text-white transition-transform duration-150 ${
              listening
                ? 'bg-red-600 hover:bg-red-700 scale-105'
                : 'bg-royal-600 hover:bg-royal-700 hover:scale-105'
            } disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer`}
          >
            {listening ? <Square className="w-8 h-8 fill-white" /> : <Mic className="w-10 h-10" />}
          </button>
        </div>

        <div className="space-y-1">
          <p className="text-base font-semibold text-white">
            {listening ? t.voice.listening : analyzing ? t.voice.processing : t.voice.tapToSpeak}
          </p>
          <p className="text-xs text-slate-400 font-mono">
            {t.voice.localeLabel}: {locale}
          </p>
        </div>

        {/* Editable transcript before analyzing / saving */}
        <div className="w-full text-left space-y-2 pt-2">
          <label htmlFor="voice-transcript" className="block text-xs font-medium text-slate-300">
            {t.voice.recognizedLabel}
          </label>
          <textarea
            id="voice-transcript"
            rows={3}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder={t.voice.recognizedPlaceholder}
            className="w-full px-3.5 py-2.5 rounded-lg bg-navy-950 border border-slate-700 text-white placeholder-slate-500 text-sm focus:border-royal-500 resize-none"
          />
          <p className="text-xs text-slate-500">{t.voice.editTranscriptHint}</p>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={onGoToManual}
              className="text-xs font-medium text-slate-400 hover:text-white cursor-pointer"
            >
              {t.voice.goToManual}
            </button>

            <div className="flex items-center gap-2">
              {transcript && (
                <button
                  type="button"
                  onClick={() => {
                    setTranscript('');
                    setAssistantReply('');
                    setPendingExpense(null);
                    setErrorMsg('');
                  }}
                  className="px-3.5 py-2 rounded-lg bg-navy-850 hover:bg-navy-800 border border-slate-700 text-slate-200 text-sm font-medium cursor-pointer"
                >
                  {t.voice.clearBtn}
                </button>
              )}
              <button
                type="button"
                disabled={!transcript.trim() || analyzing}
                onClick={() => handleAnalyze()}
                className="px-4 py-2 rounded-lg bg-royal-600 hover:bg-royal-700 text-white text-sm font-medium flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>{t.voice.analyzeBtn}</span>
              </button>
            </div>
          </div>
        </div>

        {errorMsg && (
          <p role="alert" className="w-full text-left text-sm text-red-400">
            {errorMsg}
          </p>
        )}

        {savedNotice && (
          <p role="status" className="w-full text-left text-sm text-emerald-400 flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{savedNotice}</span>
          </p>
        )}
      </section>

      {/* AI Assistant Reply */}
      {assistantReply && (
        <section className="bg-navy-900 border border-slate-800 rounded-xl p-5 space-y-1.5">
          <p className="text-xs font-medium text-violet-400">{t.nav.assistant}</p>
          <p className="text-sm text-slate-100 leading-relaxed">{assistantReply}</p>
        </section>
      )}

      {/* Confirmation Card before saving */}
      {pendingExpense && (
        <section className="bg-navy-900 border border-royal-500/50 rounded-xl p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-white">{t.voice.confirmCardTitle}</h2>
            <p className="text-xs text-slate-400">{t.voice.confirmHint}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="confirm-amount" className="block text-xs font-medium text-slate-300">
                {t.expenseForm.amountLabel}
              </label>
              <input
                id="confirm-amount"
                type="number"
                min="0.01"
                step="any"
                value={pendingExpense.amount}
                onChange={(e) => setPendingExpense({ ...pendingExpense, amount: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-navy-950 border border-slate-700 text-white text-sm tabular-nums"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="confirm-category" className="block text-xs font-medium text-slate-300">
                {t.expenseForm.categoryLabel}
              </label>
              <select
                id="confirm-category"
                value={pendingExpense.category}
                onChange={(e) =>
                  setPendingExpense({ ...pendingExpense, category: e.target.value as ExpenseCategory })
                }
                className="w-full px-3 py-2 rounded-lg bg-navy-950 border border-slate-700 text-white text-sm"
              >
                {CATEGORY_LIST.map((cat) => (
                  <option key={cat} value={cat}>
                    {t.categories[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label htmlFor="confirm-desc" className="block text-xs font-medium text-slate-300">
                {t.expenseForm.descriptionLabel}
              </label>
              <input
                id="confirm-desc"
                type="text"
                maxLength={200}
                value={pendingExpense.description}
                onChange={(e) => setPendingExpense({ ...pendingExpense, description: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-navy-950 border border-slate-700 text-white text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="confirm-date" className="block text-xs font-medium text-slate-300">
                {t.expenseForm.dateLabel}
              </label>
              <input
                id="confirm-date"
                type="date"
                value={pendingExpense.date}
                onChange={(e) => setPendingExpense({ ...pendingExpense, date: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-navy-950 border border-slate-700 text-white text-sm"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setPendingExpense(null)}
              className="px-4 py-2 rounded-lg bg-navy-850 hover:bg-navy-800 border border-slate-700 text-slate-200 text-sm font-medium cursor-pointer"
            >
              {t.expenseForm.cancel}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleConfirmSave}
              className="px-5 py-2 rounded-lg bg-royal-600 hover:bg-royal-700 text-white text-sm font-medium flex items-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              <span>{saving ? t.voice.saving : t.voice.confirmSaveBtn}</span>
            </button>
          </div>
        </section>
      )}

      {/* Examples */}
      <section className="space-y-2.5">
        <p className="text-xs font-medium text-slate-400">{t.voice.examplesTitle}</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {t.voice.examples.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => {
                setTranscript(example);
                setErrorMsg('');
                setSavedNotice('');
              }}
              className="p-3.5 text-left rounded-lg bg-navy-900 hover:bg-navy-850 border border-slate-800 text-xs text-slate-200 transition-colors cursor-pointer"
            >
              &ldquo;{example}&rdquo;
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
