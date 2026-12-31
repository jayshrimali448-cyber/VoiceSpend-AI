import { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, MicOff, Send, ShieldAlert, Trash2, Volume2 } from 'lucide-react';
import { apiRequest, ApiError } from '../lib/api';
import { addIncome, addTransaction } from '../lib/firestore';
import { formatCurrency, getLanguageMeta, getT } from '../i18n';
import {
  EXPENSE_CATEGORIES,
  INCOME_SOURCES,
  PAYMENT_METHODS,
  type ExpenseCategory,
  type FinancialSnapshot,
  type IncomeSource,
  type Language,
  type PageId,
  type ParsedVoiceEntry,
  type PaymentMethod,
} from '../types';

interface Props {
  uid: string;
  language: Language;
  snapshot: FinancialSnapshot;
  voiceCount: number;
  voiceLimit: number | null;
  onRefresh: () => Promise<void>;
  onVoiceSearch: (q: string) => void;
  onNavigate: (page: PageId) => void;
}

interface SpeechRecognitionResultEvent {
  resultIndex: number;
  results: ArrayLike<{ isFinal?: boolean; 0: { transcript: string } }>;
}

interface SpeechRecognitionErrorEvent {
  error?: string;
  message?: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort?: () => void;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
}

type VoiceMode = 'idle' | 'listening_speech' | 'recording_audio' | 'processing';
type SpeechLangChoice = 'auto' | 'mr' | 'hi' | 'en';

const EXAMPLE_COMMANDS: Record<string, string[]> = {
  mr: [
    'आज चहावर 20 रुपये खर्च केले',
    'आज लंचवर 200 रुपये खर्च झाले',
    'आज पेट्रोलवर 500 रुपये खर्च केले',
    'आज मला 15000 रुपये पगार मिळाला',
  ],
  hi: [
    'मैंने आज चाय पर 20 रुपये खर्च किए',
    'आज लंच पर 200 रुपये खर्च हुए',
    'आज पेट्रोल पर 500 रुपये खर्च किए',
    'आज मुझे 15000 रुपये सैलरी मिली',
  ],
  en: [
    'I spent 100 rupees on snacks',
    'Spent 200 on lunch and 500 on petrol by UPI today',
    'Paid 20 rupees for tea by cash',
    'Received 15000 salary via bank transfer',
  ],
};

function pickSupportedAudioMime(): string | undefined {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return undefined;
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  return candidates.find((m) => MediaRecorder.isTypeSupported(m));
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const idx = result.indexOf(',');
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(new Error('READ_FAILED'));
    reader.readAsDataURL(blob);
  });
}

function isSecureMicContext(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.isSecureContext) return true;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1';
}

export function VoiceTrackerView({
  uid,
  language,
  snapshot,
  voiceCount,
  voiceLimit,
  onRefresh,
  onVoiceSearch,
  onNavigate,
}: Props) {
  const t = getT(language);
  const langMeta = getLanguageMeta(language);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);
  const maxRecTimeoutRef = useRef<number | null>(null);
  const latestTranscriptRef = useRef<string>('');
  const gotSpeechResultRef = useRef<boolean>(false);

  const [mode, setMode] = useState<VoiceMode>('idle');
  const [speechLang, setSpeechLang] = useState<SpeechLangChoice>('auto');
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [detectedLang, setDetectedLang] = useState<Language | null>(null);
  const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState<string | null>(null);
  const [entries, setEntries] = useState<ParsedVoiceEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [permissionBlocked, setPermissionBlocked] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const speechCtor =
    typeof window !== 'undefined'
      ? (
          window as unknown as {
            SpeechRecognition?: new () => SpeechRecognitionInstance;
            webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
          }
        ).SpeechRecognition ||
        (
          window as unknown as {
            webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
          }
        ).webkitSpeechRecognition
      : undefined;

  function clearRecordingTimers() {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (maxRecTimeoutRef.current !== null) {
      window.clearTimeout(maxRecTimeoutRef.current);
      maxRecTimeoutRef.current = null;
    }
  }

  function releaseMediaStream() {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  }

  useEffect(() => {
    return () => {
      clearRecordingTimers();
      try {
        recognitionRef.current?.abort?.();
      } catch {
        // ignore
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      releaseMediaStream();
    };
  }, []);

  async function requestMicrophoneStream(): Promise<MediaStream | null> {
    if (!isSecureMicContext()) {
      setError(t.voice.httpsRequired);
      return null;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return null;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      setPermissionBlocked(false);
      return stream;
    } catch (err) {
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
        setPermissionBlocked(true);
        setError(`${t.voice.permissionDeniedTitle}: ${t.voice.permissionDeniedHelp}`);
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setError('No microphone found on this device. Connect a mic or type your expense below.');
      } else if (name === 'NotReadableError' || name === 'TrackStartError') {
        setError('Microphone is currently used by another app. Close it and try again, or type below.');
      } else {
        setError('Could not access microphone. Please check permissions or type your expense below.');
      }
      return null;
    }
  }

  async function startAudioFallbackRecording(existingStream?: MediaStream | null) {
    setError(null);
    setStatusMsg(null);
    setPermissionBlocked(false);

    if (typeof MediaRecorder === 'undefined') {
      setError(t.voice.unsupportedBrowser);
      return;
    }

    const stream = existingStream || (await requestMicrophoneStream());
    if (!stream) return;

    mediaStreamRef.current = stream;
    chunksRef.current = [];

    const mimeType = pickSupportedAudioMime();
    let recorder: MediaRecorder;
    try {
      recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
    } catch {
      try {
        recorder = new MediaRecorder(stream);
      } catch {
        releaseMediaStream();
        setError('Audio recording is not supported in this browser. Type your expense below.');
        return;
      }
    }

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        chunksRef.current.push(ev.data);
      }
    };

    recorder.onstop = async () => {
      clearRecordingTimers();
      releaseMediaStream();
      const recordedMime = recorder.mimeType || mimeType || 'audio/webm';
      const blob = new Blob(chunksRef.current, { type: recordedMime });
      chunksRef.current = [];

      if (blob.size < 400) {
        setMode('idle');
        setError(t.voice.noSpeech);
        return;
      }

      setMode('processing');
      setBusy(true);
      try {
        const base64Data = await blobToBase64(blob);
        const res = await apiRequest<{
          transcript: string;
          detectedLanguage?: Language;
          intent: 'log_entries' | 'search' | 'query_finance' | 'clarify';
          assistantReply: string;
          searchQuery: string | null;
          entries: ParsedVoiceEntry[];
        }>('/api/ai/transcribe-audio', {
          body: {
            base64Data,
            mimeType: recordedMime,
            language,
            autoDetectLanguage: speechLang === 'auto',
            snapshot,
          },
        });

        setTranscript(res.transcript || '');
        setDetectedLang(res.detectedLanguage || null);
        setReply(res.assistantReply || null);
        if (res.intent === 'search' && res.searchQuery) {
          onVoiceSearch(res.searchQuery);
          return;
        }
        if (res.entries && res.entries.length > 0) {
          setEntries(res.entries);
        }
        await onRefresh();
      } catch (err) {
        if (err instanceof ApiError && err.code === 'VOICE_LIMIT_REACHED') {
          setError('Free plan voice limit reached (10/month). Upgrade to Pro for unlimited voice entries.');
        } else if (err instanceof ApiError && err.code === 'AI_NOT_CONFIGURED') {
          setError('AI service key is not configured on the server yet.');
        } else if (err instanceof ApiError && err.code === 'NO_SPEECH_DETECTED') {
          setError(t.voice.noSpeech);
        } else {
          setError('Could not transcribe voice audio. Try speaking again or type your expense below.');
        }
      } finally {
        setBusy(false);
        setMode('idle');
        setRecordSeconds(0);
      }
    };

    mediaRecorderRef.current = recorder;
    setRecordSeconds(0);
    setMode('recording_audio');
    recorder.start(250);

    timerRef.current = window.setInterval(() => {
      setRecordSeconds((s) => s + 1);
    }, 1000);

    // Auto-stop at 25 seconds so clip stays small and fast
    maxRecTimeoutRef.current = window.setTimeout(() => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
    }, 25_000);
  }

  function stopActiveCapture() {
    if (mode === 'listening_speech' && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        setMode('idle');
      }
      return;
    }
    if (mode === 'recording_audio' && mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
      return;
    }
    setMode('idle');
  }

  async function toggleListen() {
    if (mode === 'processing') return;
    if (mode === 'listening_speech' || mode === 'recording_audio') {
      stopActiveCapture();
      return;
    }

    setError(null);
    setStatusMsg(null);
    setPermissionBlocked(false);
    setDetectedLang(null);

    if (!isSecureMicContext()) {
      setError(t.voice.httpsRequired);
      return;
    }

    const hasGetUserMedia =
      typeof navigator !== 'undefined' &&
      typeof navigator.mediaDevices?.getUserMedia === 'function';
    const stream = await requestMicrophoneStream();
    if (!stream && hasGetUserMedia) {
      // Error already surfaced with permission help
      return;
    }

    // If Web Speech API is unavailable (e.g., Firefox / some iOS browsers), use audio fallback immediately
    if (!speechCtor) {
      await startAudioFallbackRecording(stream);
      return;
    }

    // Release probe stream before handing mic to SpeechRecognition (prevents mobile lockups)
    if (stream) {
      stream.getTracks().forEach((tr) => tr.stop());
    }

    const chosenLocale =
      speechLang === 'auto'
        ? langMeta.speechLocale
        : speechLang === 'mr'
        ? 'mr-IN'
        : speechLang === 'hi'
        ? 'hi-IN'
        : 'en-IN';

    latestTranscriptRef.current = '';
    gotSpeechResultRef.current = false;

    const rec = new speechCtor();
    rec.lang = chosenLocale;
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;

    rec.onresult = (ev) => {
      let interim = '';
      let finalStr = '';
      for (let i = 0; i < ev.results.length; i++) {
        const res = ev.results[i];
        const piece = res?.[0]?.transcript || '';
        if (res?.isFinal) finalStr += piece;
        else interim += piece;
      }
      const combined = (finalStr || interim).trim();
      if (combined) {
        gotSpeechResultRef.current = true;
        latestTranscriptRef.current = combined;
        setTranscript(combined);
      }
    };

    rec.onerror = (ev) => {
      const code = ev?.error || '';
      if (code === 'not-allowed') {
        setMode('idle');
        setPermissionBlocked(true);
        setError(`${t.voice.permissionDeniedTitle}: ${t.voice.permissionDeniedHelp}`);
        return;
      }
      if (code === 'service-not-allowed' || code === 'network' || code === 'language-not-supported' || code === 'audio-capture') {
        setMode('idle');
        setStatusMsg(t.voice.unsupportedBrowser);
        void startAudioFallbackRecording();
        return;
      }
      if (code === 'no-speech') {
        setMode('idle');
        setError(t.voice.noSpeech);
        return;
      }
      if (code === 'aborted') {
        setMode('idle');
        return;
      }
      setMode('idle');
      setError('Live speech paused. Tap "Record Audio (Fallback)" or type your expense below.');
    };

    rec.onend = () => {
      setMode('idle');
      const finalText = latestTranscriptRef.current.trim();
      if (gotSpeechResultRef.current && finalText) {
        void analyzeText(finalText);
      }
    };

    recognitionRef.current = rec;
    setMode('listening_speech');
    try {
      rec.start();
    } catch {
      setMode('idle');
      void startAudioFallbackRecording();
    }
  }

  async function analyzeText(input?: string) {
    const text = (input ?? transcript).trim();
    if (!text) return;
    setBusy(true);
    setMode('processing');
    setError(null);
    setStatusMsg(null);
    setReply(null);
    setEntries([]);

    try {
      const res = await apiRequest<{
        intent: 'log_entries' | 'search' | 'query_finance' | 'clarify';
        detectedLanguage?: Language;
        assistantReply: string;
        searchQuery: string | null;
        entries: ParsedVoiceEntry[];
      }>('/api/ai/parse-voice', {
        body: {
          text,
          language,
          autoDetectLanguage: speechLang === 'auto',
          snapshot,
        },
      });

      setDetectedLang(res.detectedLanguage || null);
      setReply(res.assistantReply);
      if (res.intent === 'search' && res.searchQuery) {
        onVoiceSearch(res.searchQuery);
        return;
      }
      if (res.entries && res.entries.length > 0) {
        setEntries(res.entries);
      }
      await onRefresh();
    } catch (err) {
      if (err instanceof ApiError && err.code === 'VOICE_LIMIT_REACHED') {
        setError('Free plan voice limit reached (10/month). Upgrade to Pro for unlimited voice entries.');
      } else if (err instanceof ApiError && err.code === 'AI_NOT_CONFIGURED') {
        setError('AI service key is not configured on the server yet.');
      } else {
        setError('Could not process voice command. Please try again.');
      }
    } finally {
      setBusy(false);
      setMode('idle');
    }
  }

  async function saveAllEntries() {
    if (entries.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      for (const entry of entries) {
        if (entry.entryType === 'income') {
          await addIncome(uid, {
            amount: entry.amount,
            source: entry.incomeSource,
            description: entry.description,
            date: entry.date,
            recurring: false,
            frequency: 'once',
            paymentMethod: entry.paymentMethod,
          });
        } else {
          await addTransaction(uid, {
            amount: entry.amount,
            category: entry.category,
            paymentMethod: entry.paymentMethod,
            description: entry.description,
            date: entry.date,
            rawSpeech: transcript.slice(0, 500),
            language: detectedLang || language,
          });
        }
      }
      const savedN = entries.length;
      setEntries([]);
      setTranscript('');
      setDetectedLang(null);
      setStatusMsg(`${savedN} ${t.voice.savedCount}`);
      await onRefresh();
    } catch {
      setError('Failed to save one or more entries.');
    } finally {
      setBusy(false);
    }
  }

  const examples = EXAMPLE_COMMANDS[language] || EXAMPLE_COMMANDS.en;
  const isActiveMic = mode === 'listening_speech' || mode === 'recording_audio';
  const formatTimer = (sec: number) => `0:${sec < 10 ? '0' : ''}${sec}`;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.voice.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{t.voice.subtitle}</p>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
          {langMeta.nativeLabel} · {voiceLimit ? `${voiceCount}/${voiceLimit} used` : 'Unlimited'}
        </span>
      </div>

      {/* Main Microphone Card */}
      <div className="p-6 sm:p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] text-center space-y-5">
        {/* Speech Language Quick Selector */}
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {(
            [
              { id: 'auto', label: t.voice.autoDetect },
              { id: 'mr', label: 'मराठी' },
              { id: 'hi', label: 'हिंदी' },
              { id: 'en', label: 'English' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSpeechLang(opt.id)}
              className={`px-3 py-1 rounded-full text-xs font-medium border cursor-pointer transition-colors ${
                speechLang === opt.id
                  ? 'bg-blue-600 border-blue-600 text-white'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Mic Button */}
        <div className="relative inline-flex items-center justify-center">
          {isActiveMic && (
            <span className="absolute inset-0 rounded-full bg-red-500/30 animate-mic-ripple" />
          )}
          <button
            type="button"
            disabled={mode === 'processing'}
            onClick={() => void toggleListen()}
            className={`relative z-10 w-24 h-24 rounded-full flex items-center justify-center text-white transition-transform cursor-pointer disabled:opacity-75 ${
              isActiveMic
                ? 'bg-red-600 hover:bg-red-700 scale-105'
                : mode === 'processing'
                ? 'bg-amber-600'
                : 'bg-blue-600 hover:bg-blue-700'
            }`}
            aria-label={isActiveMic ? t.voice.tapToStop : t.voice.tapToSpeak}
          >
            {mode === 'processing' ? (
              <Loader2 className="w-9 h-9 animate-spin" />
            ) : isActiveMic ? (
              <MicOff className="w-9 h-9" />
            ) : (
              <Mic className="w-9 h-9" />
            )}
          </button>
        </div>

        <div className="space-y-1.5">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            {mode === 'listening_speech'
              ? t.voice.listening
              : mode === 'recording_audio'
              ? `${t.voice.recordingFallback} ${formatTimer(recordSeconds)} · ${t.voice.tapToStop}`
              : mode === 'processing'
              ? t.voice.processing
              : t.voice.tapToSpeak}
          </p>

          {mode === 'idle' && (
            <button
              type="button"
              onClick={() => void startAudioFallbackRecording()}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              {t.voice.useAudioFallback}
            </button>
          )}
        </div>

        {/* Manual / Editable Speech Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void analyzeText();
          }}
          className="flex flex-col sm:flex-row gap-2 max-w-xl mx-auto"
        >
          <input
            type="text"
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder={t.voice.typeOrSpeak}
            className="flex-1 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
          />
          <button
            type="submit"
            disabled={busy || !transcript.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            {busy ? t.common.loading : t.voice.analyze}
          </button>
        </form>

        {/* Example Prompts */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 text-left">
          <p className="text-xs text-slate-500 mb-2">Try saying or clicking:</p>
          <div className="flex flex-wrap gap-2">
            {examples.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => {
                  setTranscript(ex);
                  void analyzeText(ex);
                }}
                className="text-left text-xs px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                “{ex}”
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Permission Help Banner */}
      {permissionBlocked && (
        <div className="p-4 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">{t.voice.permissionDeniedTitle}</p>
            <p className="mt-0.5">{t.voice.permissionDeniedHelp}</p>
          </div>
        </div>
      )}

      {error && !permissionBlocked && (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300 flex flex-wrap items-center justify-between gap-2">
          <span>{error}</span>
          {error.includes('Upgrade') && (
            <button
              type="button"
              onClick={() => onNavigate('plans')}
              className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer"
            >
              {t.common.upgradeToPro}
            </button>
          )}
        </div>
      )}

      {statusMsg && (
        <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 text-sm text-emerald-700 dark:text-emerald-300">
          {statusMsg}
        </div>
      )}

      {reply && (
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528]">
          <div className="flex items-center justify-between gap-2 mb-1">
            <p className="text-xs font-medium text-blue-600 dark:text-blue-400">VoiceSpend AI</p>
            {detectedLang && (
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {t.voice.detectedLabel}: {getLanguageMeta(detectedLang).nativeLabel}
              </span>
            )}
          </div>
          <p className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed">{reply}</p>
        </div>
      )}

      {/* Confirmation Cards */}
      {entries.length > 0 && (
        <div className="p-5 rounded-xl border border-blue-500/40 bg-white dark:bg-[#0d1528] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {t.voice.reviewEntries} ({entries.length})
            </h2>
            <span className="text-sm font-mono tabular-nums font-bold text-slate-900 dark:text-white">
              {formatCurrency(entries.reduce((s, e) => s + e.amount, 0), language)}
            </span>
          </div>

          <div className="space-y-3">
            {entries.map((entry, idx) => (
              <div
                key={idx}
                className="p-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <select
                    value={entry.entryType}
                    onChange={(e) => {
                      const next = [...entries];
                      next[idx] = { ...entry, entryType: e.target.value as 'expense' | 'income' };
                      setEntries(next);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold ${
                      entry.entryType === 'income' ? 'text-emerald-600' : 'text-red-600'
                    }`}
                  >
                    <option value="expense">Expense</option>
                    <option value="income">Income</option>
                  </select>

                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={entry.amount}
                    onChange={(e) => {
                      const next = [...entries];
                      next[idx] = { ...entry, amount: Number(e.target.value) || 0 };
                      setEntries(next);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono tabular-nums"
                  />

                  {entry.entryType === 'income' ? (
                    <select
                      value={entry.incomeSource}
                      onChange={(e) => {
                        const next = [...entries];
                        next[idx] = { ...entry, incomeSource: e.target.value as IncomeSource };
                        setEntries(next);
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    >
                      {INCOME_SOURCES.map((s) => (
                        <option key={s} value={s}>
                          {t.incomeSources[s]}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <select
                      value={entry.category}
                      onChange={(e) => {
                        const next = [...entries];
                        next[idx] = { ...entry, category: e.target.value as ExpenseCategory };
                        setEntries(next);
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    >
                      {EXPENSE_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {t.categories[c]}
                        </option>
                      ))}
                    </select>
                  )}

                  <select
                    value={entry.paymentMethod}
                    onChange={(e) => {
                      const next = [...entries];
                      next[idx] = { ...entry, paymentMethod: e.target.value as PaymentMethod };
                      setEntries(next);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  >
                    {PAYMENT_METHODS.map((pm) => (
                      <option key={pm} value={pm}>
                        {t.paymentMethods[pm]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col sm:flex-row gap-2 items-center">
                  <input
                    type="text"
                    value={entry.description}
                    onChange={(e) => {
                      const next = [...entries];
                      next[idx] = { ...entry, description: e.target.value };
                      setEntries(next);
                    }}
                    className="flex-1 w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                  <input
                    type="date"
                    value={entry.date}
                    onChange={(e) => {
                      const next = [...entries];
                      next[idx] = { ...entry, date: e.target.value };
                      setEntries(next);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setEntries(entries.filter((_, i) => i !== idx))}
                    className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                    aria-label="Remove entry"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={saveAllEntries}
              className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {t.voice.confirmSaveAll}
            </button>
            <button
              type="button"
              onClick={() => setEntries([])}
              className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm cursor-pointer"
            >
              {t.common.cancel}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
