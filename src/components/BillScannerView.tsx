import { useState } from 'react';
import { Camera, Receipt, Upload } from 'lucide-react';
import { apiRequest, ApiError } from '../lib/api';
import { addTransaction } from '../lib/firestore';
import { formatCurrency, getT } from '../i18n';
import {
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  type ExpenseCategory,
  type Language,
  type PageId,
  type PaymentMethod,
  type PlanId,
} from '../types';

interface Props {
  uid: string;
  language: Language;
  planId: PlanId;
  isAdmin: boolean;
  onRefresh: () => Promise<void>;
  onNavigate: (page: PageId) => void;
}

interface ScannedResult {
  shopName: string;
  date: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  suggestedCategory: ExpenseCategory;
  paymentMethod: PaymentMethod;
  items: Array<{ name: string; quantity: number; price: number }>;
}

export function BillScannerView({ uid, language, planId, isAdmin, onRefresh, onNavigate }: Props) {
  const t = getT(language);
  const canUse = planId !== 'free' || isAdmin;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [scanned, setScanned] = useState<ScannedResult | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setSavedMsg(null);
    setScanned(null);

    if (file.size > 5 * 1024 * 1024) {
      setError('Please upload a receipt smaller than 5 MB.');
      return;
    }

    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowed.includes(file.type)) {
      setError('Supported formats: JPG, PNG, WebP, or PDF.');
      return;
    }

    setFileName(file.name);
    setBusy(true);
    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = String(reader.result || '');
          const idx = result.indexOf(',');
          resolve(idx >= 0 ? result.slice(idx + 1) : result);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const res = await apiRequest<ScannedResult>('/api/ai/scan-bill', {
        body: { base64Data, mimeType: file.type, language },
      });
      setScanned(res);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'PRO_REQUIRED') {
        setError('AI Bill Scanner requires a Pro subscription.');
      } else if (err instanceof ApiError && err.code === 'AI_NOT_CONFIGURED') {
        setError('Gemini API key is not configured on the server yet.');
      } else {
        setError('Could not scan this receipt. Please try a clearer image.');
      }
    } finally {
      setBusy(false);
    }
  }

  async function saveScanned() {
    if (!scanned) return;
    setBusy(true);
    try {
      await addTransaction(uid, {
        amount: scanned.totalAmount,
        category: scanned.suggestedCategory,
        paymentMethod: scanned.paymentMethod,
        description: scanned.shopName || 'Scanned receipt',
        date: scanned.date,
        receiptName: fileName,
        notes: scanned.items.length > 0 ? `Items: ${scanned.items.map((i) => `${i.name} (₹${i.price})`).join(', ')}` : '',
        language,
      });
      setSavedMsg('Scanned expense saved to My Expenses.');
      setScanned(null);
      await onRefresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{t.nav.scanner}</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Upload a JPG, PNG, WebP, or PDF bill to extract merchant, date, items, tax, and total amount.
        </p>
      </div>

      {!canUse ? (
        <div className="p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] text-center space-y-3">
          <Receipt className="w-8 h-8 mx-auto text-blue-600 dark:text-blue-400" />
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Pro Feature: AI Bill Scanner</h2>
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
        <div className="p-8 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0d1528] text-center space-y-4">
          <Receipt className="w-9 h-9 mx-auto text-blue-600 dark:text-blue-400" />
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            {busy ? 'Scanning receipt with AI...' : 'Choose a bill image or PDF (max 5 MB)'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer">
              <Upload className="w-4 h-4" />
              Upload Receipt
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                className="sr-only"
                onChange={(e) => void handleFile(e.target.files?.[0])}
              />
            </label>
            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium cursor-pointer">
              <Camera className="w-4 h-4" />
              Use Camera
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="sr-only"
                onChange={(e) => void handleFile(e.target.files?.[0])}
              />
            </label>
          </div>
          {fileName && <p className="text-xs text-slate-500">Selected: {fileName}</p>}
        </div>
      )}

      {error && (
        <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {savedMsg && (
        <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-sm text-emerald-700 dark:text-emerald-300">
          {savedMsg}
        </div>
      )}

      {scanned && (
        <div className="p-6 rounded-xl border border-blue-500/40 bg-white dark:bg-[#0d1528] space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Review Extracted Bill Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              value={scanned.shopName}
              onChange={(e) => setScanned({ ...scanned, shopName: e.target.value })}
              placeholder="Shop name"
              className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
            <input
              type="date"
              value={scanned.date}
              onChange={(e) => setScanned({ ...scanned, date: e.target.value })}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
            <input
              type="number"
              step="0.01"
              value={scanned.totalAmount}
              onChange={(e) => setScanned({ ...scanned, totalAmount: Number(e.target.value) || 0 })}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono tabular-nums"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={scanned.suggestedCategory}
              onChange={(e) => setScanned({ ...scanned, suggestedCategory: e.target.value as ExpenseCategory })}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{t.categories[c]}</option>
              ))}
            </select>
            <select
              value={scanned.paymentMethod}
              onChange={(e) => setScanned({ ...scanned, paymentMethod: e.target.value as PaymentMethod })}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            >
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm} value={pm}>{t.paymentMethods[pm]}</option>
              ))}
            </select>
          </div>
          {scanned.items.length > 0 && (
            <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
              <p className="text-xs font-semibold text-slate-500 mb-2">Detected Line Items</p>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {scanned.items.map((it, i) => (
                  <div key={i} className="py-1.5 flex items-center justify-between">
                    <span>{it.name} × {it.quantity}</span>
                    <span className="font-mono tabular-nums">{formatCurrency(it.price, language)}</span>
                  </div>
                ))}
              </div>
              {scanned.taxAmount > 0 && (
                <p className="mt-2 text-xs text-slate-500 tabular-nums">
                  Tax detected: {formatCurrency(scanned.taxAmount, language)}
                </p>
              )}
            </div>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={saveScanned}
              className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
            >
              Save Expense
            </button>
            <button
              type="button"
              onClick={() => setScanned(null)}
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
