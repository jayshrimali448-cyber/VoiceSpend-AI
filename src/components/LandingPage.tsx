import { useState } from 'react';
import { ChevronDown, X, ArrowRight, Mic, Users, Receipt, BarChart3, Check } from 'lucide-react';
import heroImg from '../assets/images/hero_fintech_desk_1798693370264.jpg';
import friendsImg from '../assets/images/friends_trip_split_1798693371467.jpg';
import receiptImg from '../assets/images/bill_scanner_receipt_1798693369913.jpg';
import { BrandMark } from './BrandMark';
import { ThemeToggle } from './ThemeToggle';
import type { PageId, ThemeMode } from '../types';

interface LandingPageProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (page: PageId) => void;
}

const FAQS = [
  {
    q: 'Which Indian languages does VoiceSpend AI support?',
    a: 'The Free plan includes English, Marathi, and Hindi. Pro plans unlock all 10 languages: Marathi, Hindi, English, Gujarati, Tamil, Telugu, Kannada, Bengali, Malayalam, and Punjabi.',
  },
  {
    q: 'How does friends bill splitting handle multiple payers?',
    a: 'Every shared expense lets you enter how much each friend paid (even multiple payers on one bill) and split equally, by custom amounts, or by percentage. Optimal who-owes-whom transfers are calculated automatically, and settlements are only marked complete after manual confirmation.',
  },
  {
    q: 'Is my financial data kept private?',
    a: 'Yes. Personal expenses, income, budgets, goals, and reminders are stored privately under your authenticated account ID and protected by strict database security rules so no other user can read your data.',
  },
  {
    q: 'Can I cancel my Pro subscription anytime?',
    a: 'Yes. You can cancel your Razorpay recurring subscription from Plans & Billing at any time. Your Pro access stays active until the end of your current paid billing period, and your expense history remains intact.',
  },
];

export function LandingPage({ theme, onToggleTheme, onNavigate }: LandingPageProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | 'contact' | null>(null);
  const [contactForm, setContactForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [contactState, setContactState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});

  async function submitContact(e: React.FormEvent) {
    e.preventDefault();
    setContactState('sending');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(contactForm),
      });
      if (!res.ok) throw new Error('FAILED');
      setContactState('sent');
      setContactForm({ name: '', email: '', subject: '', message: '' });
    } catch {
      setContactState('error');
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#070c18] dark:text-slate-100 transition-colors">
      {/* Top Bar Contract: exactly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800/80 bg-white/95 dark:bg-[#070c18]/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            <BrandMark size={28} />
            VoiceSpend AI
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#features" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#pricing" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Pricing
            </a>
            <a href="#faq" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              FAQ
            </a>
          </nav>

          <button
            type="button"
            onClick={() => onNavigate('signup')}
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Get Started Free
          </button>
        </div>
      </header>

      <main id="top">
        {/* Hero */}
        <section className="max-w-6xl mx-auto px-6 pt-14 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-4">
                Built for India · ₹ INR · 10 Languages
              </p>
              <h1
                className="font-bold tracking-tight text-slate-900 dark:text-white leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.65rem)', textWrap: 'balance' }}
              >
                Your Money. Your Voice. Your Control.
              </h1>
              <p className="mt-5 text-base lg:text-lg text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
                Track expenses, split bills with friends, manage budgets, and understand your money with AI.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('signup')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors cursor-pointer"
                >
                  Get Started Free
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#features"
                  className="inline-flex items-center px-4 py-3 text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  Explore Features
                </a>
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="inline-flex items-center px-3 py-3 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                >
                  Sign In
                </button>
              </div>
              <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 flex items-center gap-4">
                <ThemeToggle theme={theme} onToggle={onToggleTheme} />
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Switch between Light and Dark mode · Free plan includes 30 entries/month
                </span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[320px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-200 dark:bg-slate-900">
                {!imgFailed.hero ? (
                  <img
                    src={heroImg}
                    alt="VoiceSpend AI personal finance workspace desk"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed((prev) => ({ ...prev, hero: true }))}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-slate-900 text-slate-300 p-8 text-center">
                    <div>
                      <Mic className="w-10 h-10 mx-auto mb-3 text-blue-500" />
                      <p className="font-semibold">VoiceSpend AI</p>
                    </div>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 text-white">
                  <p className="text-xs text-slate-200 mb-1">Natural voice command example</p>
                  <p className="text-sm sm:text-base font-semibold">
                    “आज मी 200 रुपये जेवणावर आणि 500 रुपये पेट्रोलवर खर्च केले.”
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Key Capabilities Bento */}
        <section id="features" className="border-t border-slate-200 dark:border-slate-800/80 py-16 lg:py-24">
          <div className="max-w-6xl mx-auto px-6">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-medium text-blue-600 dark:text-blue-400 mb-2">Core capabilities</p>
              <h2 className="text-2xl lg:text-4xl font-bold tracking-tight text-slate-900 dark:text-white" style={{ textWrap: 'balance' }}>
                Everything needed for personal and shared finances
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Feature 01 */}
              <div className="lg:col-span-7 p-6 lg:p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-sm font-mono tabular-nums text-slate-500 dark:text-slate-400">01</span>
                    <Mic className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
                    AI Voice Expense &amp; Income Tracker
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                    Speak naturally in Marathi, Hindi, English, or 7 more Indian languages. VoiceSpend AI separates multiple items from one sentence, identifies amount, category, payment method, and lets you confirm before saving.
                  </p>
                </div>
                <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Example input</p>
                    <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">“Salary ₹15,000 received”</p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Multi-entry parsing</p>
                    <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">Food + Petrol in one command</p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Safe confirmation</p>
                    <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">Edit fields before saving</p>
                  </div>
                </div>
              </div>

              {/* Feature 02 */}
              <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] overflow-hidden flex flex-col">
                <div className="h-44 bg-slate-200 dark:bg-slate-900 overflow-hidden">
                  {!imgFailed.friends ? (
                    <img
                      src={friendsImg}
                      alt="Friends splitting a cafe bill together"
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed((prev) => ({ ...prev, friends: true }))}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Users className="w-8 h-8 text-blue-600" />
                    </div>
                  )}
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-mono tabular-nums text-slate-500 dark:text-slate-400">02</span>
                      <Users className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
                      Friends Groups &amp; Multi-Payer Splits
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      Record bills where A paid ₹800, B paid ₹400, C paid ₹200, and D paid ₹0. Split equally, custom, or by percentage with invite links, WhatsApp reminders, and confirmed settlement logs.
                    </p>
                  </div>
                </div>
              </div>

              {/* Feature 03 */}
              <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] overflow-hidden flex flex-col">
                <div className="h-44 bg-slate-200 dark:bg-slate-900 overflow-hidden">
                  {!imgFailed.receipt ? (
                    <img
                      src={receiptImg}
                      alt="Paper receipt ready for AI bill scanning"
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed((prev) => ({ ...prev, receipt: true }))}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Receipt className="w-8 h-8 text-blue-600" />
                    </div>
                  )}
                </div>
                <div className="p-6">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-mono tabular-nums text-slate-500 dark:text-slate-400">03</span>
                    <Receipt className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
                    AI Bill Scanner
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Upload JPG, PNG, WebP, or PDF receipts. Automatically read shop name, date, line items, tax, and total, then edit before saving to your ledger.
                  </p>
                </div>
              </div>

              {/* Feature 04 */}
              <div className="lg:col-span-7 p-6 lg:p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528] flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-sm font-mono tabular-nums text-slate-500 dark:text-slate-400">04</span>
                    <BarChart3 className="w-5 h-5 text-red-600 dark:text-red-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
                    Budgets, Savings Goals, Reminders &amp; Exports
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                    Track monthly income (green), expenses (red), and savings (blue) across date filters. Set budget limits with 50%, 80%, and 100% alerts, log bill reminders, and export reports to Excel (.xlsx), CSV, or PDF.
                  </p>
                </div>
                <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Income color</p>
                    <p className="font-semibold text-emerald-600 dark:text-emerald-400">Green ledger</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Expense color</p>
                    <p className="font-semibold text-red-600 dark:text-red-400">Red ledger</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Savings color</p>
                    <p className="font-semibold text-blue-600 dark:text-blue-400">Blue ledger</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="border-t border-slate-200 dark:border-slate-800/80 py-16 bg-white dark:bg-[#0a1020]">
          <div className="max-w-6xl mx-auto px-6">
            <h2 className="text-2xl lg:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-10">
              How It Works
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[
                {
                  num: '01.',
                  title: 'Speak, Type, or Scan',
                  desc: 'Say an expense naturally in your preferred language, type it manually, or upload a receipt photo/PDF.',
                },
                {
                  num: '02.',
                  title: 'Review Before Saving',
                  desc: 'VoiceSpend AI detects amounts, categories, payment method, and date so you can verify or adjust every field.',
                },
                {
                  num: '03.',
                  title: 'Track, Split & Save',
                  desc: 'Monitor budgets, calculate friends group settlements, ask the AI Money Advisor, and export Excel or PDF reports.',
                },
              ].map((step) => (
                <div key={step.num} className="pt-4 border-t border-slate-200 dark:border-slate-800">
                  <p className="text-sm font-mono tabular-nums text-blue-600 dark:text-blue-400 mb-2">{step.num}</p>
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">{step.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="border-t border-slate-200 dark:border-slate-800/80 py-16 lg:py-24">
          <div className="max-w-6xl mx-auto px-6">
            <div className="max-w-2xl mb-12">
              <h2 className="text-2xl lg:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                Simple pricing in Indian Rupees
              </h2>
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                Start free forever. Upgrade via Razorpay (UPI, cards, net banking) whenever you need unlimited tracking and AI tools.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  name: 'Free',
                  audience: 'For getting started',
                  price: '₹0',
                  period: 'Forever',
                  highlight: false,
                  items: [
                    '30 expense entries / month',
                    '1 friends group',
                    '10 voice entries / month',
                    '3 languages (EN, MR, HI)',
                    'Basic dashboard & report',
                  ],
                },
                {
                  name: 'Pro Monthly',
                  audience: 'For daily personal tracking',
                  price: '₹49',
                  period: 'per month',
                  highlight: true,
                  items: [
                    'Unlimited expenses & groups',
                    'Unlimited voice entries',
                    'All 10 Indian languages',
                    'AI Money Advisor & Bill Scanner',
                    'Budget alerts & PDF/Excel export',
                  ],
                },
                {
                  name: 'Pro Quarterly',
                  audience: 'Save ₹18 every 3 months',
                  price: '₹129',
                  period: 'per 3 months',
                  highlight: false,
                  items: [
                    'Everything in Pro Monthly',
                    'Advanced spending analytics',
                    'Savings goals planner',
                    'Recurring bill reminders',
                    'Extended monthly insights',
                  ],
                },
                {
                  name: 'Pro Yearly',
                  audience: 'Best value (₹33/month)',
                  price: '₹399',
                  period: 'per year',
                  highlight: false,
                  items: [
                    'Everything in Pro Quarterly',
                    'Full-year financial reports',
                    'Long-term savings analysis',
                    'Advanced AI comparisons',
                    'Priority support',
                  ],
                },
              ].map((plan) => (
                <div
                  key={plan.name}
                  className={`p-6 rounded-xl border flex flex-col justify-between ${
                    plan.highlight
                      ? 'border-blue-600 bg-blue-600/[0.04] dark:bg-blue-500/[0.07]'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1528]'
                  }`}
                >
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{plan.name}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{plan.audience}</p>
                    <div className="mt-5 flex items-baseline gap-1.5">
                      <span className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                        {plan.price}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">{plan.period}</span>
                    </div>
                    <ul className="mt-6 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                      {plan.items.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('signup')}
                    className={`mt-7 w-full py-2.5 px-4 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                      plan.highlight
                        ? 'bg-blue-600 hover:bg-blue-700 text-white'
                        : 'border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {plan.price === '₹0' ? 'Start Free' : 'Choose Plan'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Sample Testimonials (explicitly labeled as illustrative preview examples) */}
        <section className="border-t border-slate-200 dark:border-slate-800/80 py-16 bg-white dark:bg-[#0a1020]">
          <div className="max-w-6xl mx-auto px-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-8">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                How households &amp; students use VoiceSpend AI
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Sample preview scenarios
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  quote: 'Speaking daily tea, petrol, and grocery totals in Marathi takes five seconds instead of typing into spreadsheets.',
                  name: 'Rohan Kulkarni (Sample)',
                  role: 'Software Engineer · Pune',
                },
                {
                  quote: 'Our Goa trip had four friends paying different hotel and food bills. Multi-payer split settled everything cleanly.',
                  name: 'Sneha Patel (Sample)',
                  role: 'College Student · Ahmedabad',
                },
                {
                  quote: 'Monthly Excel exports and category limits helped us spot where electricity and recharge bills were growing.',
                  name: 'Arvind Nair (Sample)',
                  role: 'Small Business Owner · Kochi',
                },
              ].map((t) => (
                <div key={t.name} className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0d1528]">
                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">“{t.quote}”</p>
                  <p className="mt-4 text-sm font-semibold text-slate-900 dark:text-white">{t.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t.role}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="border-t border-slate-200 dark:border-slate-800/80 py-16">
          <div className="max-w-3xl mx-auto px-6">
            <h2 className="text-2xl lg:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-8">
              Frequently Asked Questions
            </h2>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
              {FAQS.map((item, idx) => (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                    className="w-full py-4 flex items-center justify-between gap-4 text-left text-sm font-semibold text-slate-900 dark:text-white cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-slate-500 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {openFaq === idx && (
                    <p className="pb-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{item.a}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 py-10 bg-white dark:bg-[#070c18]">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-900 dark:text-white">
            <BrandMark size={24} />
            VoiceSpend AI
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400">· © {new Date().getFullYear()}</span>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-600 dark:text-slate-400">
            <button type="button" onClick={() => setLegalModal('privacy')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
              Privacy Policy
            </button>
            <button type="button" onClick={() => setLegalModal('terms')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
              Terms &amp; Conditions
            </button>
            <button type="button" onClick={() => setLegalModal('contact')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
              Contact Us
            </button>
          </div>
        </div>
      </footer>

      {/* Legal & Contact Modal */}
      {legalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0d1528] p-6 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                {legalModal === 'privacy' ? 'Privacy Policy' : legalModal === 'terms' ? 'Terms & Conditions' : 'Contact Us'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setLegalModal(null);
                  setContactState('idle');
                }}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {legalModal === 'privacy' && (
              <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                <p>VoiceSpend AI isolates each user&apos;s personal transactions, income, budgets, savings goals, and reminders by authenticated user ID in Cloud Firestore.</p>
                <p>Voice transcripts and uploaded receipts sent to AI features are processed server-side strictly for your request and are not retained in model training stores.</p>
                <p>You can export a complete JSON/Excel backup or permanently delete your account data anytime from User Profile.</p>
              </div>
            )}

            {legalModal === 'terms' && (
              <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                <p>Subscriptions are billed in INR via Razorpay (₹49/month, ₹129/3 months, or ₹399/year). Payments are activated strictly after server-side signature verification.</p>
                <p>You may cancel recurring billing at any time from Plans &amp; Billing; access continues until the end of the current paid period.</p>
                <p>AI suggestions and bill extractions should always be reviewed before saving or making financial decisions.</p>
              </div>
            )}

            {legalModal === 'contact' && (
              <form onSubmit={submitContact} className="space-y-3">
                {contactState === 'sent' ? (
                  <p className="text-sm text-emerald-600 dark:text-emerald-400 py-4">
                    Thank you! Your message has been received by our support team.
                  </p>
                ) : (
                  <>
                    <input
                      type="text"
                      required
                      placeholder="Your name"
                      value={contactForm.name}
                      onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                    />
                    <input
                      type="email"
                      required
                      placeholder="Email address"
                      value={contactForm.email}
                      onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Subject"
                      value={contactForm.subject}
                      onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                    />
                    <textarea
                      required
                      rows={4}
                      placeholder="How can we help?"
                      value={contactForm.message}
                      onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                    />
                    {contactState === 'error' && (
                      <p className="text-xs text-red-600 dark:text-red-400">Could not submit right now. Please try again.</p>
                    )}
                    <button
                      type="submit"
                      disabled={contactState === 'sending'}
                      className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                    >
                      {contactState === 'sending' ? 'Sending...' : 'Send Message'}
                    </button>
                  </>
                )}
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
