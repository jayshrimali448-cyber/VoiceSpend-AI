import type { ExpenseCategory, Language } from '../types';

export interface TranslationDict {
  brand: string;
  tagline: string;
  nav: {
    dashboard: string;
    voice: string;
    addExpense: string;
    history: string;
    budget: string;
    analytics: string;
    assistant: string;
    settings: string;
    subscription: string;
    logout: string;
  };
  auth: {
    loginTitle: string;
    loginSubtitle: string;
    registerTitle: string;
    registerSubtitle: string;
    nameLabel: string;
    namePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    loginBtn: string;
    registerBtn: string;
    switchToRegister: string;
    switchToLogin: string;
    noAccount: string;
    haveAccount: string;
    heroTitle: string;
    heroDesc: string;
    feature1: string;
    feature2: string;
    feature3: string;
    errInvalidCredentials: string;
    errEmailExists: string;
    errInvalidInput: string;
    errGeneric: string;
  };
  categories: Record<ExpenseCategory, string>;
  dashboard: {
    welcome: string;
    monthSpend: string;
    monthlyBudget: string;
    remaining: string;
    overBudget: string;
    expenseCount: string;
    quickVoice: string;
    quickVoiceDesc: string;
    quickAdd: string;
    recentTitle: string;
    viewAll: string;
    emptyTitle: string;
    emptyDesc: string;
    logFirst: string;
    budgetUsed: string;
    categoryBreakdown: string;
  };
  voice: {
    title: string;
    subtitle: string;
    tapToSpeak: string;
    listening: string;
    tapToStop: string;
    processing: string;
    recognizedLabel: string;
    recognizedPlaceholder: string;
    analyzeBtn: string;
    clearBtn: string;
    unsupportedTitle: string;
    unsupportedDesc: string;
    micDenied: string;
    examplesTitle: string;
    examples: string[];
    confirmCardTitle: string;
    confirmHint: string;
    confirmSaveBtn: string;
    saving: string;
    savedSuccess: string;
    editTranscriptHint: string;
    goToManual: string;
    localeLabel: string;
  };
  expenseForm: {
    title: string;
    subtitle: string;
    amountLabel: string;
    amountPlaceholder: string;
    categoryLabel: string;
    descriptionLabel: string;
    descriptionPlaceholder: string;
    dateLabel: string;
    submitBtn: string;
    saving: string;
    success: string;
    invalidAmount: string;
    missingDesc: string;
    cancel: string;
  };
  history: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    allCategories: string;
    colDate: string;
    colDescription: string;
    colCategory: string;
    colAmount: string;
    colActions: string;
    deleteBtn: string;
    confirmDelete: string;
    empty: string;
    voiceBadge: string;
    readOnlyNotice: string;
    exportCsv: string;
    totalFiltered: string;
  };
  budget: {
    title: string;
    subtitle: string;
    monthlyLimitLabel: string;
    saveBudgetBtn: string;
    saving: string;
    savedSuccess: string;
    spentSoFar: string;
    remainingLabel: string;
    exceededBy: string;
    categoryTargets: string;
    statusHealthy: string;
    statusNear: string;
    statusOver: string;
    percentUsed: string;
  };
  analytics: {
    title: string;
    subtitle: string;
    dailySpending: string;
    categoryShare: string;
    noData: string;
    totalMonth: string;
    avgPerDay: string;
    topCategory: string;
    transactions: string;
  };
  assistant: {
    title: string;
    subtitle: string;
    placeholder: string;
    send: string;
    thinking: string;
    welcomeMsg: string;
    quickPrompts: string[];
    clearChat: string;
  };
  settings: {
    title: string;
    subtitle: string;
    profileTitle: string;
    nameLabel: string;
    emailLabel: string;
    saveProfileBtn: string;
    languageTitle: string;
    languageDesc: string;
    budgetTitle: string;
    budgetDesc: string;
    savedToast: string;
    accountActions: string;
    logoutDesc: string;
    manageBillingBtn: string;
  };
  subscription: {
    expiredMessage: string;
    expiredSubtitle: string;
    cardTitle: string;
    priceMain: string;
    priceUnit: string;
    features: string[];
    subscribeBtn: string;
    subscribeCardBtn: string;
    processing: string;
    recurringDisclosureTitle: string;
    recurringDisclosureText: string;
    consentCheckbox: string;
    consentRequiredErr: string;
    paymentMethodsNote: string;
    recordsSafeNotice: string;
    statusTitle: string;
    statusActive: string;
    statusCancelledActive: string;
    statusExpired: string;
    statusTrial: string;
    nextBillingLabel: string;
    accessUntilLabel: string;
    startedOnLabel: string;
    paymentRefLabel: string;
    cancelBtn: string;
    cancelConfirmTitle: string;
    cancelConfirmText: string;
    cancelConfirmBtn: string;
    keepPlanBtn: string;
    cancelSuccess: string;
    paymentHistoryTitle: string;
    noPayments: string;
    colDate: string;
    colAmount: string;
    colMethod: string;
    colReference: string;
    colStatus: string;
    setupRequiredTitle: string;
    setupRequiredDesc: string;
    setupStep1: string;
    setupStep2: string;
    setupStep3: string;
    missingVarsLabel: string;
    verifiedSuccess: string;
    paymentFailed: string;
    cancelledByUser: string;
    noAutoChargeNote: string;
  };
  common: {
    loading: string;
    error: string;
    retry: string;
    close: string;
    save: string;
    aiNotConfigured: string;
    aiError: string;
    serverError: string;
    networkError: string;
    subRequiredToast: string;
    languageName: string;
    currencySymbol: string;
    rupees: string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationDict> = {
  en: {
    brand: 'VoiceSpend AI',
    tagline: 'Speak your expenses in English, Marathi, or Hindi.',
    nav: {
      dashboard: 'Dashboard',
      voice: 'Voice Assistant',
      addExpense: 'Add Expense',
      history: 'Expense History',
      budget: 'Budget',
      analytics: 'Analytics',
      assistant: 'AI Assistant',
      settings: 'Settings',
      subscription: 'Subscription',
      logout: 'Logout',
    },
    auth: {
      loginTitle: 'Welcome back',
      loginSubtitle: 'Sign in to access your expenses and voice assistant.',
      registerTitle: 'Create your account',
      registerSubtitle: 'Start tracking expenses with your voice in seconds.',
      nameLabel: 'Full Name',
      namePlaceholder: 'Aarav Kulkarni',
      emailLabel: 'Email Address',
      emailPlaceholder: 'you@example.com',
      passwordLabel: 'Password',
      passwordPlaceholder: 'Minimum 6 characters',
      loginBtn: 'Sign In',
      registerBtn: 'Create Account',
      switchToRegister: 'Create account',
      switchToLogin: 'Sign in',
      noAccount: 'New to VoiceSpend AI?',
      haveAccount: 'Already have an account?',
      heroTitle: 'Track every rupee simply by speaking.',
      heroDesc: 'Speak naturally in English, Marathi, or Hindi. Review what was heard, confirm before saving, and understand your monthly spending clearly.',
      feature1: 'Voice commands in English, Marathi & Hindi',
      feature2: 'Edit and confirm speech before saving',
      feature3: 'Real-time budgets, charts & AI insights',
      errInvalidCredentials: 'Invalid email or password.',
      errEmailExists: 'An account with this email already exists.',
      errInvalidInput: 'Please fill in all fields accurately (password min 6 characters).',
      errGeneric: 'Authentication failed. Please try again.',
    },
    categories: {
      food: 'Food & Tea',
      transport: 'Transport & Fuel',
      groceries: 'Groceries',
      bills: 'Bills & Rent',
      shopping: 'Shopping',
      health: 'Health',
      entertainment: 'Entertainment',
      education: 'Education',
      other: 'Other',
    },
    dashboard: {
      welcome: 'Hello',
      monthSpend: 'Spent This Month',
      monthlyBudget: 'Monthly Budget',
      remaining: 'Remaining Budget',
      overBudget: 'Over Budget',
      expenseCount: 'Entries This Month',
      quickVoice: 'Speak an Expense',
      quickVoiceDesc: 'Tap the microphone and speak in English, Marathi, or Hindi.',
      quickAdd: 'Add Manually',
      recentTitle: 'Recent Expenses',
      viewAll: 'View all',
      emptyTitle: 'No expenses logged yet',
      emptyDesc: 'Use your voice or add an expense manually to see your dashboard and spending breakdown.',
      logFirst: 'Log First Expense',
      budgetUsed: 'of monthly budget used',
      categoryBreakdown: 'Category Breakdown',
    },
    voice: {
      title: 'Voice Expense Assistant',
      subtitle: 'Speak naturally, review or edit the recognized text, and confirm before saving.',
      tapToSpeak: 'Tap to Speak',
      listening: 'Listening… Speak now',
      tapToStop: 'Stop Listening',
      processing: 'Analyzing with AI…',
      recognizedLabel: 'Recognized speech (editable before saving)',
      recognizedPlaceholder: 'Speak using the microphone or type your expense here…',
      analyzeBtn: 'Analyze Command',
      clearBtn: 'Clear',
      unsupportedTitle: 'Voice recognition is not supported in this browser',
      unsupportedDesc: 'You can type your command below in English, Marathi, or Hindi, or switch to manual entry.',
      micDenied: 'Microphone permission was denied. Please allow microphone access or type your command below.',
      examplesTitle: 'Try saying or clicking an example',
      examples: [
        'Today I spent 50 rupees on tea.',
        'Today I spent 100 rupees on petrol.',
        'Show my monthly expenses.',
      ],
      confirmCardTitle: 'Confirm Expense Details',
      confirmHint: 'Review or adjust any detail before saving.',
      confirmSaveBtn: 'Confirm & Save Expense',
      saving: 'Saving…',
      savedSuccess: 'Expense saved successfully.',
      editTranscriptHint: 'You can fix any recognition errors above before clicking Analyze.',
      goToManual: 'Manual Entry',
      localeLabel: 'Recognition locale',
    },
    expenseForm: {
      title: 'Add Expense',
      subtitle: 'Enter expense details manually.',
      amountLabel: 'Amount (₹)',
      amountPlaceholder: 'e.g. 50',
      categoryLabel: 'Category',
      descriptionLabel: 'Description',
      descriptionPlaceholder: 'e.g. Morning tea, petrol refill',
      dateLabel: 'Date',
      submitBtn: 'Save Expense',
      saving: 'Saving…',
      success: 'Expense added successfully.',
      invalidAmount: 'Please enter a valid positive amount.',
      missingDesc: 'Please enter a short description.',
      cancel: 'Cancel',
    },
    history: {
      title: 'Expense History',
      subtitle: 'Search, filter, and review all saved expenses.',
      searchPlaceholder: 'Search descriptions…',
      allCategories: 'All categories',
      colDate: 'Date',
      colDescription: 'Description',
      colCategory: 'Category',
      colAmount: 'Amount',
      colActions: 'Action',
      deleteBtn: 'Delete',
      confirmDelete: 'Delete this expense permanently?',
      empty: 'No matching expenses found.',
      voiceBadge: 'Voice',
      readOnlyNotice: 'Your past expense records are kept safe in read-only mode until your subscription is active.',
      exportCsv: 'Export CSV',
      totalFiltered: 'Filtered total',
    },
    budget: {
      title: 'Budget Management',
      subtitle: 'Set your monthly spending target and monitor progress.',
      monthlyLimitLabel: 'Monthly Budget Limit (₹)',
      saveBudgetBtn: 'Update Budget',
      saving: 'Saving…',
      savedSuccess: 'Monthly budget updated.',
      spentSoFar: 'Spent so far',
      remainingLabel: 'Remaining',
      exceededBy: 'Exceeded by',
      categoryTargets: 'Spending by Category',
      statusHealthy: 'Within budget',
      statusNear: 'Approaching limit',
      statusOver: 'Budget exceeded',
      percentUsed: 'used',
    },
    analytics: {
      title: 'Monthly Analytics',
      subtitle: 'Visual breakdown of your spending patterns this month.',
      dailySpending: 'Daily Spending',
      categoryShare: 'Category Share',
      noData: 'Log expenses to view analytics charts.',
      totalMonth: 'Monthly Total',
      avgPerDay: 'Daily Average',
      topCategory: 'Top Category',
      transactions: 'Transactions',
    },
    assistant: {
      title: 'AI Expense Assistant',
      subtitle: 'Ask questions about your spending, budget, or savings tips in your selected language.',
      placeholder: 'Ask about your monthly expenses…',
      send: 'Send',
      thinking: 'Thinking…',
      welcomeMsg: 'Ask me about this month’s spending, your top categories, or how much budget remains.',
      quickPrompts: [
        'Show my monthly expenses.',
        'Which category did I spend the most on?',
        'How much budget is left this month?',
      ],
      clearChat: 'Clear Chat',
    },
    settings: {
      title: 'Settings',
      subtitle: 'Manage your language preference, profile, and budget.',
      profileTitle: 'Account Profile',
      nameLabel: 'Full Name',
      emailLabel: 'Email',
      saveProfileBtn: 'Save Profile',
      languageTitle: 'Language Preference',
      languageDesc: 'Applies immediately to the interface, voice recognition, and AI responses.',
      budgetTitle: 'Monthly Budget',
      budgetDesc: 'Default monthly limit used across Dashboard and Budget alerts.',
      savedToast: 'Settings saved.',
      accountActions: 'Account',
      logoutDesc: 'Sign out of your session on this device.',
      manageBillingBtn: 'Manage Subscription',
    },
    subscription: {
      expiredMessage: 'Your 30-day free trial has ended. Subscribe for ₹49/month to continue using VoiceSpend AI.',
      expiredSubtitle: 'All your existing expense records remain completely safe. Subscribe to resume adding expenses and using the AI voice assistant.',
      cardTitle: 'VoiceSpend AI Premium',
      priceMain: '₹49',
      priceUnit: '/ Month',
      features: [
        'Voice Expense Tracking',
        'AI Expense Assistant',
        'Monthly Reports',
        'Budget Management',
        'Expense History',
      ],
      subscribeBtn: 'Subscribe Now – ₹49/month',
      subscribeCardBtn: 'Subscribe Now',
      processing: 'Opening secure checkout…',
      recurringDisclosureTitle: 'Monthly Recurring Payment Terms',
      recurringDisclosureText: 'By subscribing, you authorize a recurring monthly charge of ₹49 (INR) via Razorpay (UPI AutoPay, cards, or supported methods). You will never be charged without your explicit authorization and can cancel anytime to stop future renewals while retaining access through the end of the current paid period.',
      consentCheckbox: 'I understand and authorize the ₹49/month recurring subscription via Razorpay.',
      consentRequiredErr: 'Please review and confirm the recurring payment authorization before continuing.',
      paymentMethodsNote: 'Supports UPI, Debit/Credit Cards, and NetBanking via Razorpay.',
      recordsSafeNotice: 'Your existing expense history is safely preserved and viewable anytime.',
      statusTitle: 'Subscription Status',
      statusActive: 'Active',
      statusCancelledActive: 'Cancelled (access retained until period end)',
      statusExpired: 'Expired',
      statusTrial: 'Trial',
      nextBillingLabel: 'Next Billing Date',
      accessUntilLabel: 'Access Valid Until',
      startedOnLabel: 'Started On',
      paymentRefLabel: 'Payment Reference',
      cancelBtn: 'Cancel Subscription',
      cancelConfirmTitle: 'Cancel monthly subscription?',
      cancelConfirmText: 'Your recurring renewals will stop immediately. You will keep full access until the end of your current paid billing period, and your expense history will remain safe.',
      cancelConfirmBtn: 'Confirm Cancellation',
      keepPlanBtn: 'Keep Subscription',
      cancelSuccess: 'Subscription cancelled. Access remains active until the end of the billing period.',
      paymentHistoryTitle: 'Payment History',
      noPayments: 'No payments recorded yet.',
      colDate: 'Date',
      colAmount: 'Amount',
      colMethod: 'Method',
      colReference: 'Reference',
      colStatus: 'Status',
      setupRequiredTitle: 'Razorpay credentials not configured',
      setupRequiredDesc: 'To process real ₹49/month UPI and recurring payments, configure your Razorpay credentials on the server.',
      setupStep1: 'Create a ₹49/month plan inside the Razorpay Dashboard (Subscriptions → Plans) and copy the Plan ID.',
      setupStep2: 'Add the following environment secrets on the server (Settings → Secrets):',
      setupStep3: 'Restart the server. Payments are verified strictly on the server via HMAC-SHA256 before activation.',
      missingVarsLabel: 'Missing server variables:',
      verifiedSuccess: 'Payment verified and VoiceSpend AI Premium is now active!',
      paymentFailed: 'Payment verification failed. No charge was applied as active subscription.',
      cancelledByUser: 'Checkout closed before payment was completed.',
      noAutoChargeNote: 'No charge will occur without your explicit authorization in Razorpay Checkout.',
    },
    common: {
      loading: 'Loading…',
      error: 'Something went wrong',
      retry: 'Retry',
      close: 'Close',
      save: 'Save',
      aiNotConfigured: 'AI assistant is not configured on the server yet. Please check GEMINI_API_KEY in Settings → Secrets.',
      aiError: 'Unable to reach AI assistant right now. Please try again.',
      serverError: 'Server error occurred. Please try again.',
      networkError: 'Network error. Please check your connection.',
      subRequiredToast: 'Please subscribe for ₹49/month to continue adding expenses and using AI features.',
      languageName: 'English',
      currencySymbol: '₹',
      rupees: 'INR',
    },
  },
  mr: {
    brand: 'VoiceSpend AI',
    tagline: 'मराठी, हिंदी किंवा इंग्रजीत बोलून खर्च नोंदवा.',
    nav: {
      dashboard: 'डॅशबोर्ड',
      voice: 'व्हॉइस असिस्टंट',
      addExpense: 'खर्च जोडा',
      history: 'खर्चाचा इतिहास',
      budget: 'बजेट',
      analytics: 'विश्लेषण',
      assistant: 'AI असिस्टंट',
      settings: 'सेटिंग्ज',
      subscription: 'सबस्क्रिप्शन',
      logout: 'लॉग आउट',
    },
    auth: {
      loginTitle: 'पुन्हा स्वागत आहे',
      loginSubtitle: 'तुमचा खर्च आणि व्हॉइस असिस्टंट पाहण्यासाठी साइन इन करा.',
      registerTitle: 'नवीन खाते तयार करा',
      registerSubtitle: 'काही सेकंदांत बोलून खर्च ट्रॅक करण्यास सुरुवात करा.',
      nameLabel: 'पूर्ण नाव',
      namePlaceholder: 'आरव कुलकर्णी',
      emailLabel: 'ईमेल पत्ता',
      emailPlaceholder: 'you@example.com',
      passwordLabel: 'पासवर्ड',
      passwordPlaceholder: 'किमान ६ अक्षरे',
      loginBtn: 'साइन इन करा',
      registerBtn: 'खाते तयार करा',
      switchToRegister: 'नवीन खाते तयार करा',
      switchToLogin: 'साइन इन करा',
      noAccount: 'VoiceSpend AI वर नवीन आहात?',
      haveAccount: 'आधीपासून खाते आहे का?',
      heroTitle: 'प्रत्येक रुपयाचा खर्च फक्त बोलून नोंदवा.',
      heroDesc: 'मराठी, हिंदी किंवा इंग्रजीत सहज बोला. ओळखलेला मजकूर तपासा, जतन करण्यापूर्वी निश्चित करा आणि महिन्याचा खर्च स्पष्टपणे समजून घ्या.',
      feature1: 'मराठी, हिंदी आणि इंग्रजीत व्हॉइस कमांड्स',
      feature2: 'जतन करण्यापूर्वी मजकूर दुरुस्त आणि निश्चित करा',
      feature3: 'रिअल-टाइम बजेट, चार्ट्स आणि AI मार्गदर्शन',
      errInvalidCredentials: 'ईमेल किंवा पासवर्ड चुकीचा आहे.',
      errEmailExists: 'या ईमेलवर आधीच खाते तयार आहे.',
      errInvalidInput: 'कृपया सर्व माहिती योग्य भरा (पासवर्ड किमान ६ अक्षरे).',
      errGeneric: 'लॉगिन अयशस्वी झाले. कृपया पुन्हा प्रयत्न करा.',
    },
    categories: {
      food: 'जेवण व चहा',
      transport: 'प्रवास व पेट्रोल',
      groceries: 'किराणा माल',
      bills: 'बिले व भाडे',
      shopping: 'खरेदी',
      health: 'आरोग्य',
      entertainment: 'मनोरंजन',
      education: 'शिक्षण',
      other: 'इतर',
    },
    dashboard: {
      welcome: 'नमस्कार',
      monthSpend: 'या महिन्याचा खर्च',
      monthlyBudget: 'मासिक बजेट',
      remaining: 'शिल्लक बजेट',
      overBudget: 'बजेटपेक्षा जास्त',
      expenseCount: 'या महिन्यातील नोंदी',
      quickVoice: 'बोलून खर्च नोंदवा',
      quickVoiceDesc: 'मायक्रोफोनवर टॅप करा आणि मराठी, हिंदी किंवा इंग्रजीत बोला.',
      quickAdd: 'हाताने जोडा',
      recentTitle: 'अलीकडील खर्च',
      viewAll: 'सर्व पहा',
      emptyTitle: 'अद्याप कोणताही खर्च नोंदवलेला नाही',
      emptyDesc: 'तुमचा डॅशबोर्ड आणि खर्चाचे विश्लेषण पाहण्यासाठी व्हॉइस किंवा मॅन्युअल खर्च जोडा.',
      logFirst: 'पहिला खर्च नोंदवा',
      budgetUsed: 'मासिक बजेट वापरले',
      categoryBreakdown: 'श्रेणीनुसार खर्च',
    },
    voice: {
      title: 'व्हॉइस खर्च असिस्टंट',
      subtitle: 'सहज बोला, ओळखलेला मजकूर तपासा किंवा दुरुस्त करा आणि जतन करण्यापूर्वी निश्चित करा.',
      tapToSpeak: 'बोलण्यासाठी टॅप करा',
      listening: 'ऐकत आहे… आता बोला',
      tapToStop: 'ऐकणे थांबवा',
      processing: 'AI द्वारे विश्लेषण सुरू आहे…',
      recognizedLabel: 'ओळखलेला मजकूर (जतन करण्यापूर्वी दुरुस्त करता येतो)',
      recognizedPlaceholder: 'मायक्रोफोन वापरून बोला किंवा तुमचा खर्च येथे टाइप करा…',
      analyzeBtn: 'आदेश तपासा',
      clearBtn: 'साफ करा',
      unsupportedTitle: 'या ब्राउझरमध्ये व्हॉइस रेकग्निशन समर्थित नाही',
      unsupportedDesc: 'तुम्ही खाली मराठी, हिंदी किंवा इंग्रजीत टाइप करू शकता किंवा मॅन्युअल नोंद करू शकता.',
      micDenied: 'मायक्रोफोनची परवानगी नाकारली गेली. कृपया परवानगी द्या किंवा खाली टाइप करा.',
      examplesTitle: 'असे बोलून पहा किंवा उदाहरण निवडा',
      examples: [
        'आज 50 रुपये चहासाठी खर्च केले.',
        'आज 100 रुपये पेट्रोलसाठी खर्च केले.',
        'या महिन्याचा खर्च किती आहे?',
      ],
      confirmCardTitle: 'खर्चाचा तपशील निश्चित करा',
      confirmHint: 'जतन करण्यापूर्वी कोणताही तपशील तपासा किंवा बदला.',
      confirmSaveBtn: 'निश्चित करा व जतन करा',
      saving: 'जतन होत आहे…',
      savedSuccess: 'खर्च यशस्वीरित्या जतन झाला.',
      editTranscriptHint: 'तपासण्यापूर्वी वरील मजकुरातील कोणतीही चूक तुम्ही दुरुस्त करू शकता.',
      goToManual: 'मॅन्युअल नोंद',
      localeLabel: 'भाषा ओळख कोड',
    },
    expenseForm: {
      title: 'खर्च जोडा',
      subtitle: 'खर्चाचा तपशील हाताने भरा.',
      amountLabel: 'रक्कम (₹)',
      amountPlaceholder: 'उदा. 50',
      categoryLabel: 'श्रेणी',
      descriptionLabel: 'तपशील',
      descriptionPlaceholder: 'उदा. सकाळचा चहा, पेट्रोल',
      dateLabel: 'तारीख',
      submitBtn: 'खर्च जतन करा',
      saving: 'जतन होत आहे…',
      success: 'खर्च यशस्वीरित्या जोडला गेला.',
      invalidAmount: 'कृपया योग्य सकारात्मक रक्कम भरा.',
      missingDesc: 'कृपया थोडक्यात तपशील लिहा.',
      cancel: 'रद्द करा',
    },
    history: {
      title: 'खर्चाचा इतिहास',
      subtitle: 'सर्व जतन केलेले खर्च शोधा, फिल्टर करा आणि पहा.',
      searchPlaceholder: 'तपशील शोधा…',
      allCategories: 'सर्व श्रेणी',
      colDate: 'तारीख',
      colDescription: 'तपशील',
      colCategory: 'श्रेणी',
      colAmount: 'रक्कम',
      colActions: 'कृती',
      deleteBtn: 'हटवा',
      confirmDelete: 'हा खर्च कायमचा हटवायचा का?',
      empty: 'कोणतेही जुळणारे खर्च सापडले नाहीत.',
      voiceBadge: 'व्हॉइस',
      readOnlyNotice: 'तुमच्या सर्व जुन्या खर्चाच्या नोंदी सुरक्षित आहेत. सबस्क्रिप्शन सुरू होईपर्यंत त्या फक्त पाहता येतील.',
      exportCsv: 'CSV डाउनलोड करा',
      totalFiltered: 'निवडलेली एकूण रक्कम',
    },
    budget: {
      title: 'बजेट व्यवस्थापन',
      subtitle: 'तुमचे मासिक बजेट ठरवा आणि खर्चावर लक्ष ठेवा.',
      monthlyLimitLabel: 'मासिक बजेट मर्यादा (₹)',
      saveBudgetBtn: 'बजेट अद्ययावत करा',
      saving: 'जतन होत आहे…',
      savedSuccess: 'मासिक बजेट अद्ययावत झाले.',
      spentSoFar: 'आतापर्यंतचा खर्च',
      remainingLabel: 'शिल्लक',
      exceededBy: 'मर्यादेपेक्षा जास्त',
      categoryTargets: 'श्रेणीनुसार खर्च',
      statusHealthy: 'बजेटच्या आत',
      statusNear: 'मर्यादेजवळ',
      statusOver: 'बजेट ओलांडले',
      percentUsed: 'वापरले',
    },
    analytics: {
      title: 'मासिक विश्लेषण',
      subtitle: 'या महिन्यातील खर्चाचा सविस्तर आलेख पहा.',
      dailySpending: 'दैनंदिन खर्च',
      categoryShare: 'श्रेणीनुसार वाटा',
      noData: 'विश्लेषण आलेख पाहण्यासाठी खर्च नोंदवा.',
      totalMonth: 'महिन्याचा एकूण खर्च',
      avgPerDay: 'दैनंदिन सरासरी',
      topCategory: 'सर्वाधिक खर्चाची श्रेणी',
      transactions: 'एकूण नोंदी',
    },
    assistant: {
      title: 'AI खर्च असिस्टंट',
      subtitle: 'तुमच्या खर्चाविषयी, बजेटविषयी किंवा बचतीबद्दल तुमच्या भाषेत प्रश्न विचारा.',
      placeholder: 'तुमच्या मासिक खर्चाबद्दल विचारा…',
      send: 'पाठवा',
      thinking: 'विचार करत आहे…',
      welcomeMsg: 'या महिन्याचा खर्च, सर्वाधिक खर्चाची श्रेणी किंवा शिल्लक बजेटबद्दल काहीही विचारा.',
      quickPrompts: [
        'या महिन्याचा खर्च किती आहे?',
        'मी कोणत्या श्रेणीत सर्वाधिक खर्च केला?',
        'या महिन्यात किती बजेट शिल्लक आहे?',
      ],
      clearChat: 'संभाषण साफ करा',
    },
    settings: {
      title: 'सेटिंग्ज',
      subtitle: 'तुमची भाषा, खाते माहिती आणि बजेट व्यवस्थापित करा.',
      profileTitle: 'खाते माहिती',
      nameLabel: 'पूर्ण नाव',
      emailLabel: 'ईमेल',
      saveProfileBtn: 'प्रोफाइल जतन करा',
      languageTitle: 'भाषेची निवड',
      languageDesc: 'वेबसाइट, व्हॉइस रेकग्निशन आणि AI उत्तरांवर लगेच लागू होते.',
      budgetTitle: 'मासिक बजेट',
      budgetDesc: 'डॅशबोर्ड आणि बजेट सूचनांसाठी मासिक मर्यादा.',
      savedToast: 'सेटिंग्ज जतन झाल्या.',
      accountActions: 'खाते',
      logoutDesc: 'या डिव्हाइसवरून तुमचे सत्र बंद करा.',
      manageBillingBtn: 'सबस्क्रिप्शन व्यवस्थापित करा',
    },
    subscription: {
      expiredMessage: 'तुमचा 30 दिवसांचा मोफत ट्रायल संपला आहे. VoiceSpend AI वापर सुरू ठेवण्यासाठी ₹49/महिना सबस्क्राइब करा.',
      expiredSubtitle: 'तुमच्या सर्व जुन्या खर्चाच्या नोंदी पूर्णपणे सुरक्षित आहेत. नवीन खर्च आणि AI व्हॉइस असिस्टंट वापरण्यासाठी सबस्क्राइब करा.',
      cardTitle: 'VoiceSpend AI प्रीमियम',
      priceMain: '₹49',
      priceUnit: '/ महिना',
      features: [
        'व्हॉइस खर्च ट्रॅकिंग',
        'AI खर्च असिस्टंट',
        'मासिक अहवाल',
        'बजेट व्यवस्थापन',
        'खर्चाचा इतिहास',
      ],
      subscribeBtn: 'आता सबस्क्राइब करा – ₹49/महिना',
      subscribeCardBtn: 'आता सबस्क्राइब करा',
      processing: 'सुरक्षित पेमेंट सुरू होत आहे…',
      recurringDisclosureTitle: 'मासिक आवर्ती पेमेंट अटी',
      recurringDisclosureText: 'सबस्क्राइब करून तुम्ही Razorpay (UPI AutoPay, कार्ड किंवा समर्थित पद्धती) द्वारे दरमहा ₹49 (INR) देण्यास संमती देता. तुमच्या परवानगीशिवाय कधीही पैसे कापले जाणार नाहीत आणि तुम्ही कधीही सबस्क्रिप्शन रद्द करू शकता.',
      consentCheckbox: 'मला मासिक ₹49 आवर्ती पेमेंट अटी मान्य आहेत आणि मी Razorpay द्वारे परवानगी देतो/देते.',
      consentRequiredErr: 'कृपया पुढे जाण्यापूर्वी मासिक आवर्ती पेमेंट संमती चेकबॉक्स निवडा.',
      paymentMethodsNote: 'Razorpay द्वारे UPI, डेबिट/क्रेडिट कार्ड आणि नेटबँकिंग उपलब्ध.',
      recordsSafeNotice: 'तुमच्या सर्व जुन्या खर्चाच्या नोंदी सुरक्षित असून कधीही पाहता येतील.',
      statusTitle: 'सबस्क्रिप्शन स्थिती',
      statusActive: 'सक्रिय',
      statusCancelledActive: 'रद्द केले (कालावधी संपेपर्यंत सेवा सुरू)',
      statusExpired: 'संपले आहे',
      statusTrial: 'ट्रायल',
      nextBillingLabel: 'पुढील बिलिंग तारीख',
      accessUntilLabel: 'सेवा वैध तारीख',
      startedOnLabel: 'सुरुवात तारीख',
      paymentRefLabel: 'पेमेंट संदर्भ क्रमांक',
      cancelBtn: 'सबस्क्रिप्शन रद्द करा',
      cancelConfirmTitle: 'मासिक सबस्क्रिप्शन रद्द करायचे का?',
      cancelConfirmText: 'पुढील नूतनीकरण तात्काळ थांबवले जाईल. चालू बिलिंग कालावधी संपेपर्यंत तुमचा वापर सुरू राहील आणि सर्व नोंदी सुरक्षित राहतील.',
      cancelConfirmBtn: 'रद्द करण्याची पुष्टी करा',
      keepPlanBtn: 'प्लॅन सुरू ठेवा',
      cancelSuccess: 'सबस्क्रिप्शन रद्द झाले. बिलिंग कालावधी संपेपर्यंत सेवा सुरू राहील.',
      paymentHistoryTitle: 'पेमेंट इतिहास',
      noPayments: 'अद्याप कोणतेही पेमेंट नोंदवलेले नाही.',
      colDate: 'तारीख',
      colAmount: 'रक्कम',
      colMethod: 'पद्धत',
      colReference: 'संदर्भ क्रमांक',
      colStatus: 'स्थिती',
      setupRequiredTitle: 'Razorpay क्रेडेन्शियल्स सेट केलेले नाहीत',
      setupRequiredDesc: 'खरे ₹49/महिना UPI आणि आवर्ती पेमेंट स्वीकारण्यासाठी सर्व्हरवर Razorpay क्रेडेन्शियल्स जोडा.',
      setupStep1: 'Razorpay डॅशबोर्डमध्ये ₹49/महिना प्लॅन तयार करा (Subscriptions → Plans) आणि Plan ID कॉपी करा.',
      setupStep2: 'सर्व्हरवर खालील वातावरण व्हेरिएबल्स (Settings → Secrets) जोडा:',
      setupStep3: 'सर्व्हर पुन्हा सुरू करा. पेमेंट सक्रिय करण्यापूर्वी सर्व्हरवर HMAC-SHA256 द्वारे पडताळणी केली जाते.',
      missingVarsLabel: 'गहाळ सर्व्हर व्हेरिएबल्स:',
      verifiedSuccess: 'पेमेंट यशस्वीरित्या पडताळले गेले आणि VoiceSpend AI प्रीमियम सक्रिय झाले!',
      paymentFailed: 'पेमेंट पडताळणी अयशस्वी झाली.',
      cancelledByUser: 'पेमेंट पूर्ण होण्यापूर्वी चेकआउट बंद केले.',
      noAutoChargeNote: 'Razorpay चेकआउटमध्ये तुमच्या स्पष्ट परवानगीशिवाय कोणतेही शुल्क आकारले जाणार नाही.',
    },
    common: {
      loading: 'लोड होत आहे…',
      error: 'काहीतरी चूक झाली',
      retry: 'पुन्हा प्रयत्न करा',
      close: 'बंद करा',
      save: 'जतन करा',
      aiNotConfigured: 'सर्व्हरवर AI असिस्टंट अद्याप सेट केलेले नाही. कृपया Settings → Secrets मध्ये GEMINI_API_KEY तपासा.',
      aiError: 'सध्या AI असिस्टंटशी संपर्क होत नाही. कृपया पुन्हा प्रयत्न करा.',
      serverError: 'सर्व्हर त्रुटी आली. कृपया पुन्हा प्रयत्न करा.',
      networkError: 'नेटवर्क त्रुटी. कृपया इंटरनेट कनेक्शन तपासा.',
      subRequiredToast: 'नवीन खर्च आणि AI वैशिष्ट्ये वापरण्यासाठी कृपया ₹49/महिना सबस्क्राइब करा.',
      languageName: 'मराठी',
      currencySymbol: '₹',
      rupees: 'रुपये',
    },
  },
  hi: {
    brand: 'VoiceSpend AI',
    tagline: 'हिंदी, मराठी या अंग्रेजी में बोलकर खर्च दर्ज करें।',
    nav: {
      dashboard: 'डैशबोर्ड',
      voice: 'वॉइस असिस्टेंट',
      addExpense: 'खर्च जोड़ें',
      history: 'खर्च इतिहास',
      budget: 'बजट',
      analytics: 'विश्लेषण',
      assistant: 'AI असिस्टेंट',
      settings: 'सेटिंग्स',
      subscription: 'सब्सक्रिप्शन',
      logout: 'लॉग आउट',
    },
    auth: {
      loginTitle: 'वापस स्वागत है',
      loginSubtitle: 'अपने खर्च और वॉइस असिस्टेंट को देखने के लिए साइन इन करें।',
      registerTitle: 'नया खाता बनाएं',
      registerSubtitle: 'कुछ ही सेकंड में बोलकर खर्च ट्रैक करना शुरू करें।',
      nameLabel: 'पूरा नाम',
      namePlaceholder: 'आरव शर्मा',
      emailLabel: 'ईमेल पता',
      emailPlaceholder: 'you@example.com',
      passwordLabel: 'पासवर्ड',
      passwordPlaceholder: 'कम से कम 6 अक्षर',
      loginBtn: 'साइन इन करें',
      registerBtn: 'खाता बनाएं',
      switchToRegister: 'खाता बनाएं',
      switchToLogin: 'साइन इन करें',
      noAccount: 'VoiceSpend AI पर नए हैं?',
      haveAccount: 'पहले से खाता है?',
      heroTitle: 'हर रुपये का खर्च सिर्फ बोलकर दर्ज करें।',
      heroDesc: 'हिंदी, मराठी या अंग्रेजी में सहज बोलें। पहचाने गए टेक्स्ट को जांचें, सहेजने से पहले पुष्टि करें और अपने मासिक खर्च को आसानी से समझें।',
      feature1: 'हिंदी, मराठी और अंग्रेजी में वॉइस कमांड',
      feature2: 'सहेजने से पहले टेक्स्ट सुधारें और पुष्टि करें',
      feature3: 'रियल-टाइम बजट, चार्ट और AI सुझाव',
      errInvalidCredentials: 'ईमेल या पासवर्ड गलत है।',
      errEmailExists: 'इस ईमेल से पहले से एक खाता मौजूद है।',
      errInvalidInput: 'कृपया सभी जानकारी सही से भरें (पासवर्ड कम से कम 6 अक्षर)।',
      errGeneric: 'लॉगिन विफल रहा। कृपया फिर से प्रयास करें।',
    },
    categories: {
      food: 'खाना और चाय',
      transport: 'यात्रा और पेट्रोल',
      groceries: 'किराना सामान',
      bills: 'बिल और किराया',
      shopping: 'खरीदारी',
      health: 'स्वास्थ्य',
      entertainment: 'मनोरंजन',
      education: 'शिक्षा',
      other: 'अन्य',
    },
    dashboard: {
      welcome: 'नमस्ते',
      monthSpend: 'इस महीने का खर्च',
      monthlyBudget: 'मासिक बजट',
      remaining: 'शेष बजट',
      overBudget: 'बजट से अधिक',
      expenseCount: 'इस महीने की प्रविष्टियां',
      quickVoice: 'बोलकर खर्च दर्ज करें',
      quickVoiceDesc: 'माइक्रोफ़ोन पर टैप करें और हिंदी, मराठी या अंग्रेजी में बोलें।',
      quickAdd: 'मैनुअल जोड़ें',
      recentTitle: 'हाल के खर्च',
      viewAll: 'सभी देखें',
      emptyTitle: 'अभी तक कोई खर्च दर्ज नहीं है',
      emptyDesc: 'डैशबोर्ड और खर्च विश्लेषण देखने के लिए बोलकर या मैनुअल खर्च जोड़ें।',
      logFirst: 'पहला खर्च जोड़ें',
      budgetUsed: 'मासिक बजट उपयोग हुआ',
      categoryBreakdown: 'श्रेणी के अनुसार खर्च',
    },
    voice: {
      title: 'वॉइस खर्च असिस्टेंट',
      subtitle: 'आराम से बोलें, पहचाना गया टेक्स्ट जांचें या सुधारें और सहेजने से पहले पुष्टि करें।',
      tapToSpeak: 'बोलने के लिए टैप करें',
      listening: 'सुन रहा हूँ… अब बोलें',
      tapToStop: 'सुनना बंद करें',
      processing: 'AI से विश्लेषण हो रहा है…',
      recognizedLabel: 'पहचाना गया टेक्स्ट (सहेजने से पहले संपादन योग्य)',
      recognizedPlaceholder: 'माइक्रोफ़ोन से बोलें या अपना खर्च यहाँ टाइप करें…',
      analyzeBtn: 'आदेश जांचें',
      clearBtn: 'साफ करें',
      unsupportedTitle: 'इस ब्राउज़र में वॉइस पहचान समर्थित नहीं है',
      unsupportedDesc: 'आप नीचे हिंदी, मराठी या अंग्रेजी में टाइप कर सकते हैं या मैनुअल प्रविष्टि का उपयोग कर सकते हैं।',
      micDenied: 'माइक्रोफ़ोन की अनुमति अस्वीकार कर दी गई। कृपया अनुमति दें या नीचे टाइप करें।',
      examplesTitle: 'यह बोलकर आज़माएँ या उदाहरण चुनें',
      examples: [
        'आज चाय के लिए 50 रुपये खर्च किए।',
        'आज पेट्रोल के लिए 100 रुपये खर्च किए।',
        'इस महीने का खर्च कितना है?',
      ],
      confirmCardTitle: 'खर्च का विवरण पुष्टि करें',
      confirmHint: 'सहेजने से पहले विवरण जांचें या बदलें।',
      confirmSaveBtn: 'पुष्टि करें और सहेजें',
      saving: 'सहेजा जा रहा है…',
      savedSuccess: 'खर्च सफलतापूर्वक सहेजा गया।',
      editTranscriptHint: 'जांचने से पहले आप ऊपर की किसी भी गलती को ठीक कर सकते हैं।',
      goToManual: 'मैनुअल प्रविष्टि',
      localeLabel: 'पहचान भाषा कोड',
    },
    expenseForm: {
      title: 'खर्च जोड़ें',
      subtitle: 'खर्च का विवरण मैनुअल रूप से दर्ज करें।',
      amountLabel: 'राशि (₹)',
      amountPlaceholder: 'जैसे 50',
      categoryLabel: 'श्रेणी',
      descriptionLabel: 'विवरण',
      descriptionPlaceholder: 'जैसे सुबह की चाय, पेट्रोल',
      dateLabel: 'तारीख',
      submitBtn: 'खर्च सहेजें',
      saving: 'सहेजा जा रहा है…',
      success: 'खर्च सफलतापूर्वक जोड़ा गया।',
      invalidAmount: 'कृपया एक मान्य सकारात्मक राशि दर्ज करें।',
      missingDesc: 'कृपया संक्षिप्त विवरण लिखें।',
      cancel: 'रद्द करें',
    },
    history: {
      title: 'खर्च इतिहास',
      subtitle: 'सभी सहेजे गए खर्च खोजें, फ़िल्टर करें और देखें।',
      searchPlaceholder: 'विवरण खोजें…',
      allCategories: 'सभी श्रेणियां',
      colDate: 'तारीख',
      colDescription: 'विवरण',
      colCategory: 'श्रेणी',
      colAmount: 'राशि',
      colActions: 'कार्य',
      deleteBtn: 'हटाएं',
      confirmDelete: 'क्या इस खर्च को स्थायी रूप से हटाना है?',
      empty: 'कोई मेल खाने वाला खर्च नहीं मिला।',
      voiceBadge: 'वॉइस',
      readOnlyNotice: 'आपका पिछला खर्च रिकॉर्ड सुरक्षित है। सब्सक्रिप्शन सक्रिय होने तक यह केवल पढ़ने के लिए उपलब्ध है।',
      exportCsv: 'CSV डाउनलोड करें',
      totalFiltered: 'फ़िल्टर कुल राशि',
    },
    budget: {
      title: 'बजट प्रबंधन',
      subtitle: 'अपना मासिक बजट तय करें और खर्च पर नज़र रखें।',
      monthlyLimitLabel: 'मासिक बजट सीमा (₹)',
      saveBudgetBtn: 'बजट अपडेट करें',
      saving: 'सहेजा जा रहा है…',
      savedSuccess: 'मासिक बजट अपडेट हो गया।',
      spentSoFar: 'अब तक का खर्च',
      remainingLabel: 'शेष राशि',
      exceededBy: 'सीमा से अधिक',
      categoryTargets: 'श्रेणी के अनुसार खर्च',
      statusHealthy: 'बजट के भीतर',
      statusNear: 'सीमा के करीब',
      statusOver: 'बजट पार हुआ',
      percentUsed: 'उपयोग',
    },
    analytics: {
      title: 'मासिक विश्लेषण',
      subtitle: 'इस महीने के खर्च पैटर्न का विस्तृत चार्ट देखें।',
      dailySpending: 'दैनिक खर्च',
      categoryShare: 'श्रेणी हिस्सा',
      noData: 'विश्लेषण चार्ट देखने के लिए खर्च दर्ज करें।',
      totalMonth: 'मासिक कुल',
      avgPerDay: 'दैनिक औसत',
      topCategory: 'शीर्ष श्रेणी',
      transactions: 'लेन-देन',
    },
    assistant: {
      title: 'AI खर्च असिस्टेंट',
      subtitle: 'अपनी चुनी हुई भाषा में खर्च, बजट और बचत से जुड़े सवाल पूछें।',
      placeholder: 'अपने मासिक खर्च के बारे में पूछें…',
      send: 'भेजें',
      thinking: 'सोच रहा हूँ…',
      welcomeMsg: 'इस महीने का खर्च, सबसे अधिक खर्च वाली श्रेणी या शेष बजट के बारे में पूछें।',
      quickPrompts: [
        'इस महीने का खर्च कितना है?',
        'मैंने किस श्रेणी में सबसे ज्यादा खर्च किया?',
        'इस महीने कितना बजट बचा है?',
      ],
      clearChat: 'चैट साफ करें',
    },
    settings: {
      title: 'सेटिंग्स',
      subtitle: 'अपनी भाषा प्राथमिकता, प्रोफ़ाइल और बजट प्रबंधित करें।',
      profileTitle: 'खाता प्रोफ़ाइल',
      nameLabel: 'पूरा नाम',
      emailLabel: 'ईमेल',
      saveProfileBtn: 'प्रोफ़ाइल सहेजें',
      languageTitle: 'भाषा प्राथमिकता',
      languageDesc: 'वेबसाइट, वॉइस पहचान और AI उत्तरों पर तुरंत लागू होती है।',
      budgetTitle: 'मासिक बजट',
      budgetDesc: 'डैशबोर्ड और बजट अलर्ट के लिए डिफ़ॉल्ट मासिक सीमा।',
      savedToast: 'सेटिंग्स सहेजी गईं।',
      accountActions: 'खाता',
      logoutDesc: 'इस डिवाइस पर अपने सत्र से लॉग आउट करें।',
      manageBillingBtn: 'सब्सक्रिप्शन प्रबंधित करें',
    },
    subscription: {
      expiredMessage: 'आपका 30 दिनों का निःशुल्क ट्रायल समाप्त हो गया है। VoiceSpend AI का उपयोग जारी रखने के लिए ₹49/माह की सदस्यता लें।',
      expiredSubtitle: 'आपका मौजूदा खर्च रिकॉर्ड पूरी तरह सुरक्षित है। नए खर्च जोड़ने और AI वॉइस असिस्टेंट का उपयोग करने के लिए सदस्यता लें।',
      cardTitle: 'VoiceSpend AI प्रीमियम',
      priceMain: '₹49',
      priceUnit: '/ माह',
      features: [
        'वॉइस खर्च ट्रैकिंग',
        'AI खर्च असिस्टेंट',
        'मासिक रिपोर्ट',
        'बजट प्रबंधन',
        'खर्च इतिहास',
      ],
      subscribeBtn: 'अभी सब्सक्राइब करें – ₹49/माह',
      subscribeCardBtn: 'अभी सब्सक्राइब करें',
      processing: 'सुरक्षित भुगतान खुल रहा है…',
      recurringDisclosureTitle: 'मासिक आवर्ती भुगतान शर्तें',
      recurringDisclosureText: 'सब्सक्राइब करके आप Razorpay (UPI AutoPay, कार्ड या समर्थित तरीकों) के माध्यम से ₹49/माह (INR) के आवर्ती शुल्क की अनुमति देते हैं। आपकी अनुमति के बिना कभी शुल्क नहीं लिया जाएगा और आप कभी भी सदस्यता रद्द कर सकते हैं।',
      consentCheckbox: 'मैं Razorpay के माध्यम से ₹49/माह की आवर्ती सदस्यता शर्तों को समझता/समझती हूँ और अनुमति देता/देती हूँ।',
      consentRequiredErr: 'कृपया आगे बढ़ने से पहले मासिक आवर्ती भुगतान अनुमति बॉक्स चुनें।',
      paymentMethodsNote: 'Razorpay के माध्यम से UPI, डेबिट/क्रेडिट कार्ड और नेटबैंकिंग उपलब्ध।',
      recordsSafeNotice: 'आपका मौजूदा खर्च इतिहास पूरी तरह सुरक्षित है और कभी भी देखा जा सकता है।',
      statusTitle: 'सब्सक्रिप्शन स्थिति',
      statusActive: 'सक्रिय',
      statusCancelledActive: 'रद्द (अवधि समाप्त होने तक उपयोग जारी)',
      statusExpired: 'समाप्त',
      statusTrial: 'ट्रायल',
      nextBillingLabel: 'अगली बिलिंग तारीख',
      accessUntilLabel: 'पहुंच वैध तारीख',
      startedOnLabel: 'शुरू होने की तारीख',
      paymentRefLabel: 'भुगतान संदर्भ संख्या',
      cancelBtn: 'सब्सक्रिप्शन रद्द करें',
      cancelConfirmTitle: 'मासिक सब्सक्रिप्शन रद्द करें?',
      cancelConfirmText: 'आपका आगामी नवीनीकरण तुरंत रुक जाएगा। वर्तमान बिलिंग अवधि समाप्त होने तक आपको पूरा एक्सेस मिलेगा और आपका रिकॉर्ड सुरक्षित रहेगा।',
      cancelConfirmBtn: 'रद्दीकरण की पुष्टि करें',
      keepPlanBtn: 'प्लान जारी रखें',
      cancelSuccess: 'सब्सक्रिप्शन रद्द कर दिया गया। बिलिंग अवधि समाप्त होने तक एक्सेस सक्रिय रहेगा।',
      paymentHistoryTitle: 'भुगतान इतिहास',
      noPayments: 'अभी तक कोई भुगतान दर्ज नहीं है।',
      colDate: 'तारीख',
      colAmount: 'राशि',
      colMethod: 'तरीका',
      colReference: 'संदर्भ',
      colStatus: 'स्थिति',
      setupRequiredTitle: 'Razorpay क्रेडेंशियल्स सेट नहीं हैं',
      setupRequiredDesc: 'वास्तविक ₹49/माह UPI और आवर्ती भुगतान संसाधित करने के लिए सर्वर पर Razorpay क्रेडेंशियल्स जोड़ें।',
      setupStep1: 'Razorpay डैशबोर्ड में ₹49/माह प्लान बनाएं (Subscriptions → Plans) और Plan ID कॉपी करें।',
      setupStep2: 'सर्वर पर निम्न एनवायरनमेंट सीक्रेट्स जोड़ें (Settings → Secrets):',
      setupStep3: 'सर्वर को पुनः आरंभ करें। सक्रियण से पहले भुगतान सर्वर पर HMAC-SHA256 से सत्यापित किया जाता है।',
      missingVarsLabel: 'अनुपस्थित सर्वर वेरिएबल्स:',
      verifiedSuccess: 'भुगतान सत्यापित हो गया और VoiceSpend AI प्रीमियम सक्रिय है!',
      paymentFailed: 'भुगतान सत्यापन विफल रहा।',
      cancelledByUser: 'भुगतान पूरा होने से पहले चेकआउट बंद कर दिया गया।',
      noAutoChargeNote: 'Razorpay चेकआउट में आपकी स्पष्ट अनुमति के बिना कोई शुल्क नहीं लिया जाएगा।',
    },
    common: {
      loading: 'लोड हो रहा है…',
      error: 'कुछ गलत हो गया',
      retry: 'पुनः प्रयास करें',
      close: 'बंद करें',
      save: 'सहेजें',
      aiNotConfigured: 'सर्वर पर AI असिस्टेंट अभी कॉन्फ़िगर नहीं है। कृपया Settings → Secrets में GEMINI_API_KEY जांचें।',
      aiError: 'अभी AI असिस्टेंट से संपर्क नहीं हो पा रहा है। कृपया पुनः प्रयास करें।',
      serverError: 'सर्वर त्रुटि हुई। कृपया पुनः प्रयास करें।',
      networkError: 'नेटवर्क त्रुटि। कृपया अपना कनेक्शन जांचें।',
      subRequiredToast: 'नए खर्च और AI सुविधाओं के लिए कृपया ₹49/माह की सदस्यता लें।',
      languageName: 'हिंदी',
      currencySymbol: '₹',
      rupees: 'रुपये',
    },
  },
};

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function formatDateLocalized(isoDate: string | null | undefined, lang: Language): string {
  if (!isoDate) return '—';
  const locale = lang === 'mr' ? 'mr-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(parsed);
}
