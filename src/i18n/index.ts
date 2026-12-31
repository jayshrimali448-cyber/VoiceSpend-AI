import type { ExpenseCategory, IncomeSource, Language, PaymentMethod, ReminderCategory } from '../types';

export interface LanguageMeta {
  code: Language;
  nativeLabel: string;
  englishLabel: string;
  speechLocale: string;
  intlLocale: string;
  basic: boolean; // included in Free plan (3 basic languages)
}

export const LANGUAGES: LanguageMeta[] = [
  { code: 'en', nativeLabel: 'English', englishLabel: 'English', speechLocale: 'en-IN', intlLocale: 'en-IN', basic: true },
  { code: 'mr', nativeLabel: 'मराठी', englishLabel: 'Marathi', speechLocale: 'mr-IN', intlLocale: 'mr-IN', basic: true },
  { code: 'hi', nativeLabel: 'हिंदी', englishLabel: 'Hindi', speechLocale: 'hi-IN', intlLocale: 'hi-IN', basic: true },
  { code: 'gu', nativeLabel: 'ગુજરાતી', englishLabel: 'Gujarati', speechLocale: 'gu-IN', intlLocale: 'gu-IN', basic: false },
  { code: 'ta', nativeLabel: 'தமிழ்', englishLabel: 'Tamil', speechLocale: 'ta-IN', intlLocale: 'ta-IN', basic: false },
  { code: 'te', nativeLabel: 'తెలుగు', englishLabel: 'Telugu', speechLocale: 'te-IN', intlLocale: 'te-IN', basic: false },
  { code: 'kn', nativeLabel: 'ಕನ್ನಡ', englishLabel: 'Kannada', speechLocale: 'kn-IN', intlLocale: 'kn-IN', basic: false },
  { code: 'bn', nativeLabel: 'বাংলা', englishLabel: 'Bengali', speechLocale: 'bn-IN', intlLocale: 'bn-IN', basic: false },
  { code: 'ml', nativeLabel: 'മലയാളം', englishLabel: 'Malayalam', speechLocale: 'ml-IN', intlLocale: 'ml-IN', basic: false },
  { code: 'pa', nativeLabel: 'ਪੰਜਾਬੀ', englishLabel: 'Punjabi', speechLocale: 'pa-IN', intlLocale: 'pa-IN', basic: false },
];

export function getLanguageMeta(lang: Language): LanguageMeta {
  return LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];
}

export function formatCurrency(amount: number, lang: Language = 'en'): string {
  const meta = getLanguageMeta(lang);
  try {
    return new Intl.NumberFormat(meta.intlLocale, {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: Math.abs(amount) % 1 === 0 ? 0 : 2,
    }).format(Number.isFinite(amount) ? amount : 0);
  } catch {
    return `₹${Math.round(amount || 0).toLocaleString('en-IN')}`;
  }
}

export function formatDateLocalized(isoDate: string, lang: Language = 'en'): string {
  if (!isoDate) return '';
  const d = new Date(`${isoDate.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  const meta = getLanguageMeta(lang);
  try {
    return new Intl.DateTimeFormat(meta.intlLocale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(d);
  } catch {
    return isoDate;
  }
}

export interface TranslationDict {
  nav: {
    dashboard: string;
    expenses: string;
    income: string;
    groups: string;
    voice: string;
    scanner: string;
    advisor: string;
    budgets: string;
    goals: string;
    reports: string;
    reminders: string;
    plans: string;
    payments: string;
    profile: string;
    settings: string;
    admin: string;
    logout: string;
  };
  common: {
    save: string;
    cancel: string;
    delete: string;
    edit: string;
    add: string;
    search: string;
    filter: string;
    reset: string;
    loading: string;
    confirm: string;
    close: string;
    exportCsv: string;
    exportExcel: string;
    exportPdf: string;
    amount: string;
    category: string;
    date: string;
    description: string;
    notes: string;
    paymentMethod: string;
    tags: string;
    status: string;
    actions: string;
    noData: string;
    upgradeToPro: string;
    proFeatureNote: string;
    total: string;
    remaining: string;
  };
  dashboard: {
    title: string;
    totalBalance: string;
    monthlyIncome: string;
    monthlyExpenses: string;
    totalSavings: string;
    remainingBudget: string;
    recentTransactions: string;
    expenseCategories: string;
    incomeVsExpense: string;
    monthlySpending: string;
    savingsTrend: string;
    budgetProgress: string;
    friendsSummary: string;
    upcomingReminders: string;
    aiInsights: string;
    rangeToday: string;
    rangeWeek: string;
    rangeMonth: string;
    rangeLastMonth: string;
    rangeYear: string;
    rangeCustom: string;
  };
  auth: {
    loginTitle: string;
    signupTitle: string;
    forgotTitle: string;
    email: string;
    password: string;
    fullName: string;
    preferredLanguage: string;
    signIn: string;
    createAccount: string;
    continueGoogle: string;
    forgotPassword: string;
    sendResetLink: string;
    resetSent: string;
    noAccount: string;
    haveAccount: string;
    backToHome: string;
    verifyEmailBanner: string;
    resendVerification: string;
  };
  voice: {
    title: string;
    subtitle: string;
    tapToSpeak: string;
    listening: string;
    processing: string;
    recordingFallback: string;
    tapToStop: string;
    typeOrSpeak: string;
    analyze: string;
    reviewEntries: string;
    confirmSaveAll: string;
    unsupportedBrowser: string;
    savedCount: string;
    autoDetect: string;
    permissionDeniedTitle: string;
    permissionDeniedHelp: string;
    httpsRequired: string;
    noSpeech: string;
    useAudioFallback: string;
    detectedLabel: string;
  };
  groups: {
    addExpense: string;
    editExpense: string;
    deleteExpense: string;
    confirmDelete: string;
    expenseName: string;
    expenseNamePlaceholder: string;
    totalAmount: string;
    amountPerPerson: string;
    selectMembers: string;
    whoPaid: string;
    singlePayer: string;
    multiPayer: string;
    expenseDate: string;
    category: string;
    splitMethod: string;
    splitPerPerson: string;
    splitEqual: string;
    splitCustom: string;
    splitPercentage: string;
    totalGroupExpenses: string;
    totalPending: string;
    membersCount: string;
    memberBalances: string;
    contribution: string;
    share: string;
    pendingBalance: string;
    toReceive: string;
    toPay: string;
    settledUp: string;
    optimalTransfers: string;
    markPaid: string;
    markUnpaid: string;
    paid: string;
    unpaid: string;
    allPaid: string;
    transactionHistory: string;
    paidBy: string;
    noExpensesYet: string;
    inviteCodeLabel: string;
    copyCode: string;
    copied: string;
    whatsappShare: string;
    groupReport: string;
    addMemberPlaceholder: string;
    emailOptional: string;
    settlementHistory: string;
    confirmPaid: string;
    recordPending: string;
    noSettlementsYet: string;
    createGroup: string;
    joinGroup: string;
    inviteInputPlaceholder: string;
    openGroupDetails: string;
    teaExampleHint: string;
    liveSyncLabel: string;
  };
  categories: Record<ExpenseCategory, string>;
  paymentMethods: Record<PaymentMethod, string>;
  incomeSources: Record<IncomeSource, string>;
  reminderCategories: Record<ReminderCategory, string>;
}

const EN: TranslationDict = {
  nav: {
    dashboard: 'Dashboard',
    expenses: 'My Expenses',
    income: 'My Income',
    groups: 'Friends Groups',
    voice: 'Voice Tracker',
    scanner: 'Bill Scanner',
    advisor: 'AI Advisor',
    budgets: 'Budget Planner',
    goals: 'Savings Goals',
    reports: 'Reports',
    reminders: 'Reminders',
    plans: 'Plans & Billing',
    payments: 'Payment History',
    profile: 'Profile',
    settings: 'Settings',
    admin: 'Admin Panel',
    logout: 'Sign Out',
  },
  common: {
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    add: 'Add',
    search: 'Search',
    filter: 'Filter',
    reset: 'Reset',
    loading: 'Loading...',
    confirm: 'Confirm',
    close: 'Close',
    exportCsv: 'Export CSV',
    exportExcel: 'Export Excel',
    exportPdf: 'Print / PDF',
    amount: 'Amount (₹)',
    category: 'Category',
    date: 'Date',
    description: 'Description',
    notes: 'Notes',
    paymentMethod: 'Payment Method',
    tags: 'Tags',
    status: 'Status',
    actions: 'Actions',
    noData: 'No records yet.',
    upgradeToPro: 'Upgrade to Pro',
    proFeatureNote: 'Available on Pro Monthly (₹49), Quarterly (₹129), or Yearly (₹399).',
    total: 'Total',
    remaining: 'Remaining',
  },
  dashboard: {
    title: 'Financial Overview',
    totalBalance: 'Total Balance',
    monthlyIncome: 'Monthly Income',
    monthlyExpenses: 'Monthly Expenses',
    totalSavings: 'Net Savings',
    remainingBudget: 'Remaining Budget',
    recentTransactions: 'Recent Transactions',
    expenseCategories: 'Expense Categories',
    incomeVsExpense: 'Income vs Expense',
    monthlySpending: 'Monthly Spending',
    savingsTrend: 'Savings Trend',
    budgetProgress: 'Budget Progress',
    friendsSummary: 'Friends Groups',
    upcomingReminders: 'Upcoming Reminders',
    aiInsights: 'Quick Insights',
    rangeToday: 'Today',
    rangeWeek: 'This Week',
    rangeMonth: 'This Month',
    rangeLastMonth: 'Last Month',
    rangeYear: 'This Year',
    rangeCustom: 'Custom',
  },
  auth: {
    loginTitle: 'Sign in to VoiceSpend AI',
    signupTitle: 'Create your free account',
    forgotTitle: 'Reset your password',
    email: 'Email address',
    password: 'Password',
    fullName: 'Full name',
    preferredLanguage: 'Preferred language',
    signIn: 'Sign In',
    createAccount: 'Create Account',
    continueGoogle: 'Continue with Google',
    forgotPassword: 'Forgot password?',
    sendResetLink: 'Send Reset Link',
    resetSent: 'Password reset link sent to your email.',
    noAccount: 'New to VoiceSpend AI?',
    haveAccount: 'Already have an account?',
    backToHome: 'Back to home',
    verifyEmailBanner: 'Please verify your email address to protect your account.',
    resendVerification: 'Resend Email',
  },
  voice: {
    title: 'AI Voice Expense Tracker',
    subtitle: 'Speak naturally in Marathi, Hindi, or English to log single or multiple expenses.',
    tapToSpeak: 'Tap to Speak',
    listening: 'Listening... speak now',
    processing: 'Transcribing & extracting expense...',
    recordingFallback: 'Recording audio...',
    tapToStop: 'Tap to Stop',
    typeOrSpeak: 'Or type an expense here (manual fallback)...',
    analyze: 'Analyze',
    reviewEntries: 'Review before saving',
    confirmSaveAll: 'Confirm & Save All',
    unsupportedBrowser: 'Live speech recognition is unavailable here. Switching to voice recording mode.',
    savedCount: 'entries saved successfully.',
    autoDetect: 'Auto (MR/HI/EN)',
    permissionDeniedTitle: 'Microphone permission blocked',
    permissionDeniedHelp: 'Click the lock/settings icon in your browser address bar, set Microphone to Allow, then tap the mic button again.',
    httpsRequired: 'Microphone requires a secure HTTPS connection.',
    noSpeech: 'No speech detected. Please speak clearly closer to the mic or type below.',
    useAudioFallback: 'Record Audio (Fallback)',
    detectedLabel: 'Detected',
  },
  groups: {
    addExpense: 'Add Expense',
    editExpense: 'Edit Expense',
    deleteExpense: 'Delete Expense',
    confirmDelete: 'Confirm Delete?',
    expenseName: 'Expense Name',
    expenseNamePlaceholder: 'e.g. Tea, Snacks, Lunch, Travel, Shopping',
    totalAmount: 'Total Amount (₹)',
    amountPerPerson: 'Amount per Person (₹)',
    selectMembers: 'Select Group Members',
    whoPaid: 'Who Paid?',
    singlePayer: 'Single payer',
    multiPayer: 'Multiple payers',
    expenseDate: 'Expense Date',
    category: 'Category',
    splitMethod: 'Split Method',
    splitPerPerson: 'Per Person',
    splitEqual: 'Equal Total',
    splitCustom: 'Custom ₹',
    splitPercentage: 'Percent %',
    totalGroupExpenses: 'Total Group Expenses',
    totalPending: 'Pending Balance',
    membersCount: 'members',
    memberBalances: 'Member Contributions & Balances',
    contribution: 'Paid',
    share: 'Share',
    pendingBalance: 'Balance',
    toReceive: 'To receive',
    toPay: 'Pending',
    settledUp: 'Settled',
    optimalTransfers: 'Who Owes Whom',
    markPaid: 'Mark Paid',
    markUnpaid: 'Mark Unpaid',
    paid: 'Paid',
    unpaid: 'Unpaid',
    allPaid: 'All Paid',
    transactionHistory: 'Expense Transaction History',
    paidBy: 'Paid by',
    noExpensesYet: 'No group expenses added yet. Tap "Add Expense" to start splitting.',
    inviteCodeLabel: 'Invite code for friends',
    copyCode: 'Copy Code',
    copied: 'Copied',
    whatsappShare: 'WhatsApp Share',
    groupReport: 'Group Report',
    addMemberPlaceholder: 'Add friend name',
    emailOptional: 'Email (opt)',
    settlementHistory: 'Settlement History',
    confirmPaid: 'Mark Paid',
    recordPending: 'Record Pending',
    noSettlementsYet: 'No settlements recorded yet.',
    createGroup: 'Create Group',
    joinGroup: 'Join Group',
    inviteInputPlaceholder: 'Have a friend\'s invite code? Enter code to join...',
    openGroupDetails: 'Open Group Details',
    teaExampleHint: 'Tip: Enter ₹10 per person with 3 members → Total automatically becomes ₹30.',
    liveSyncLabel: 'Synced live for all group members',
  },
  categories: {
    food: 'Food',
    shopping: 'Shopping',
    travel: 'Travel',
    petrol: 'Petrol',
    rent: 'Rent',
    electricity: 'Electricity',
    education: 'Education',
    medical: 'Medical',
    entertainment: 'Entertainment',
    recharge: 'Recharge',
    bills: 'Bills',
    others: 'Others',
  },
  paymentMethods: {
    cash: 'Cash',
    upi: 'UPI',
    google_pay: 'Google Pay',
    phonepe: 'PhonePe',
    paytm: 'Paytm',
    debit_card: 'Debit Card',
    credit_card: 'Credit Card',
    bank_transfer: 'Bank Transfer',
  },
  incomeSources: {
    salary: 'Salary',
    freelancing: 'Freelancing',
    business: 'Business',
    pocket_money: 'Pocket Money',
    gifts: 'Gifts',
    other: 'Other',
  },
  reminderCategories: {
    electricity: 'Electricity',
    recharge: 'Mobile Recharge',
    internet: 'Internet',
    rent: 'Rent',
    emi: 'EMI',
    insurance: 'Insurance',
    netflix: 'Subscriptions',
    other: 'Other',
  },
};

const MR: TranslationDict = {
  nav: {
    dashboard: 'डॅशबोर्ड',
    expenses: 'माझे खर्च',
    income: 'माझे उत्पन्न',
    groups: 'मित्र गट',
    voice: 'व्हॉइस ट्रॅकर',
    scanner: 'बिल स्कॅनर',
    advisor: 'AI सल्लागार',
    budgets: 'बजेट नियोजक',
    goals: 'बचत ध्येये',
    reports: 'अहवाल',
    reminders: 'स्मरणपत्रे',
    plans: 'प्लॅन आणि बिलिंग',
    payments: 'पेमेंट इतिहास',
    profile: 'प्रोफाइल',
    settings: 'सेटिंग्ज',
    admin: 'अ‍ॅडमिन पॅनेल',
    logout: 'बाहेर पडा',
  },
  common: {
    save: 'जतन करा',
    cancel: 'रद्द करा',
    delete: 'हटवा',
    edit: 'बदला',
    add: 'जोडा',
    search: 'शोधा',
    filter: 'फिल्टर',
    reset: 'रीसेट',
    loading: 'लोड होत आहे...',
    confirm: 'खात्री करा',
    close: 'बंद करा',
    exportCsv: 'CSV डाउनलोड',
    exportExcel: 'Excel डाउनलोड',
    exportPdf: 'प्रिंट / PDF',
    amount: 'रक्कम (₹)',
    category: 'श्रेणी',
    date: 'तारीख',
    description: 'तपशील',
    notes: 'नोंदी',
    paymentMethod: 'पेमेंट पद्धत',
    tags: 'टॅग्ज',
    status: 'स्थिती',
    actions: 'कृती',
    noData: 'अजून नोंदी नाहीत.',
    upgradeToPro: 'Pro मध्ये अपग्रेड करा',
    proFeatureNote: 'हे फीचर Pro मासिक (₹49), तिमाही (₹129) किंवा वार्षिक (₹399) प्लॅनवर उपलब्ध आहे.',
    total: 'एकूण',
    remaining: 'शिल्लक',
  },
  dashboard: {
    title: 'आर्थिक आढावा',
    totalBalance: 'एकूण शिल्लक',
    monthlyIncome: 'मासिक उत्पन्न',
    monthlyExpenses: 'मासिक खर्च',
    totalSavings: 'निव्वळ बचत',
    remainingBudget: 'उर्वरित बजेट',
    recentTransactions: 'अलीकडील व्यवहार',
    expenseCategories: 'खर्चाच्या श्रेण्या',
    incomeVsExpense: 'उत्पन्न विरुद्ध खर्च',
    monthlySpending: 'मासिक खर्च आलेख',
    savingsTrend: 'बचत आलेख',
    budgetProgress: 'बजेट प्रगती',
    friendsSummary: 'मित्र गट सारांश',
    upcomingReminders: 'आगामी बिल स्मरणपत्रे',
    aiInsights: 'आर्थिक निष्कर्ष',
    rangeToday: 'आज',
    rangeWeek: 'हा आठवडा',
    rangeMonth: 'हा महिना',
    rangeLastMonth: 'मागील महिना',
    rangeYear: 'हे वर्ष',
    rangeCustom: 'कस्टम',
  },
  auth: {
    loginTitle: 'VoiceSpend AI मध्ये साइन इन करा',
    signupTitle: 'तुमचे मोफत खाते तयार करा',
    forgotTitle: 'पासवर्ड रीसेट करा',
    email: 'ईमेल पत्ता',
    password: 'पासवर्ड',
    fullName: 'पूर्ण नाव',
    preferredLanguage: 'पसंतीची भाषा',
    signIn: 'साइन इन',
    createAccount: 'खाते तयार करा',
    continueGoogle: 'Google ने सुरू ठेवा',
    forgotPassword: 'पासवर्ड विसरलात?',
    sendResetLink: 'रीसेट लिंक पाठवा',
    resetSent: 'पासवर्ड रीसेट लिंक तुमच्या ईमेलवर पाठवली आहे.',
    noAccount: 'VoiceSpend AI वर नवीन आहात?',
    haveAccount: 'आधीच खाते आहे?',
    backToHome: 'मुख्य पृष्ठावर जा',
    verifyEmailBanner: 'कृपया तुमचा ईमेल पत्ता पडताळून घ्या.',
    resendVerification: 'पुन्हा ईमेल पाठवा',
  },
  voice: {
    title: 'AI व्हॉइस खर्च ट्रॅकर',
    subtitle: 'मराठी, हिंदी किंवा इंग्रजीत सहज बोलून तुमचे खर्च किंवा उत्पन्न नोंदवा.',
    tapToSpeak: 'बोलण्यासाठी दाबा',
    listening: 'ऐकत आहे... कृपया बोला',
    processing: 'ऑडिओ वाचून खर्च शोधत आहे...',
    recordingFallback: 'ऑडिओ रेकॉर्ड होत आहे...',
    tapToStop: 'थांबवण्यासाठी दाबा',
    typeOrSpeak: 'किंवा तुमचा खर्च येथे टाइप करा...',
    analyze: 'विश्लेषण करा',
    reviewEntries: 'जतन करण्यापूर्वी तपासा',
    confirmSaveAll: 'खात्री करून सर्व जतन करा',
    unsupportedBrowser: 'या ब्राउझरमध्ये थेट स्पीच उपलब्ध नाही. ऑडिओ रेकॉर्डिंग मोड वापरला जाईल.',
    savedCount: 'नोंदी यशस्वीपणे जतन झाल्या.',
    autoDetect: 'ऑटो (मराठी/हिंदी/EN)',
    permissionDeniedTitle: 'मायक्रोफोन परवानगी नाकारली आहे',
    permissionDeniedHelp: 'ब्राउझरच्या अ‍ॅड्रेस बारमधील लॉक/सेटिंग्ज आयकॉनवर क्लिक करून Microphone "Allow" करा आणि पुन्हा प्रयत्न करा.',
    httpsRequired: 'मायक्रोफोनसाठी सुरक्षित HTTPS कनेक्शन आवश्यक आहे.',
    noSpeech: 'आवाज ऐकू आला नाही. कृपया माइकजवळ स्पष्ट बोला किंवा खाली टाइप करा.',
    useAudioFallback: 'ऑडिओ रेकॉर्ड करा (पर्याय)',
    detectedLabel: 'ओळखलेली भाषा',
  },
  groups: {
    addExpense: 'खर्च जोडा',
    editExpense: 'खर्च बदला',
    deleteExpense: 'खर्च हटवा',
    confirmDelete: 'हटवायचे का?',
    expenseName: 'खर्चाचे नाव',
    expenseNamePlaceholder: 'उदा. चहा, नाश्ता, जेवण, प्रवास, खरेदी',
    totalAmount: 'एकूण रक्कम (₹)',
    amountPerPerson: 'प्रति व्यक्ती रक्कम (₹)',
    selectMembers: 'गटातील सदस्य निवडा',
    whoPaid: 'पैसे कोणी दिले?',
    singlePayer: 'एकाने दिले',
    multiPayer: 'अनेकांनी दिले',
    expenseDate: 'खर्चाची तारीख',
    category: 'श्रेणी',
    splitMethod: 'वाटप पद्धत',
    splitPerPerson: 'प्रति व्यक्ती',
    splitEqual: 'समान एकूण',
    splitCustom: 'कस्टम ₹',
    splitPercentage: 'टक्के %',
    totalGroupExpenses: 'एकूण गट खर्च',
    totalPending: 'बाकी रक्कम',
    membersCount: 'सदस्य',
    memberBalances: 'सदस्यांचे योगदान आणि बाकी',
    contribution: 'दिले',
    share: 'वाटा',
    pendingBalance: 'शिल्लक',
    toReceive: 'येणे बाकी',
    toPay: 'देणे बाकी',
    settledUp: 'हिशोब पूर्ण',
    optimalTransfers: 'कोणी कोणाला द्यायचे',
    markPaid: 'Paid करा',
    markUnpaid: 'Unpaid करा',
    paid: 'Paid (जमा)',
    unpaid: 'Unpaid (बाकी)',
    allPaid: 'सर्व Paid',
    transactionHistory: 'खर्चाचा व्यवहार इतिहास',
    paidBy: 'पैसे देणारा',
    noExpensesYet: 'अजून कोणताही गट खर्च जोडलेला नाही. सुरू करण्यासाठी "खर्च जोडा" दाबा.',
    inviteCodeLabel: 'मित्रांसाठी आमंत्रण कोड',
    copyCode: 'कोड कॉपी करा',
    copied: 'कॉपी झाले',
    whatsappShare: 'WhatsApp शेअर',
    groupReport: 'गट अहवाल',
    addMemberPlaceholder: 'मित्राचे नाव जोडा',
    emailOptional: 'ईमेल (ऐच्छिक)',
    settlementHistory: 'सेटलमेंट इतिहास',
    confirmPaid: 'Paid चिन्हांकित करा',
    recordPending: 'बाकी नोंदवा',
    noSettlementsYet: 'अजून कोणतेही सेटलमेंट नाही.',
    createGroup: 'गट तयार करा',
    joinGroup: 'गटात सामील व्हा',
    inviteInputPlaceholder: 'मित्राचा आमंत्रण कोड आहे? सामील होण्यासाठी कोड टाका...',
    openGroupDetails: 'गटाचा तपशील पहा',
    teaExampleHint: 'उदाहरण: 3 सदस्यांसाठी प्रति व्यक्ती ₹10 टाका → एकूण खर्च आपोआप ₹30 होईल.',
    liveSyncLabel: 'सर्व सदस्यांसाठी थेट सिंक होत आहे',
  },
  categories: {
    food: 'जेवण / अन्न',
    shopping: 'खरेदी',
    travel: 'प्रवास',
    petrol: 'पेट्रोल',
    rent: 'भाडे',
    electricity: 'वीज बिल',
    education: 'शिक्षण',
    medical: 'वैद्यकीय',
    entertainment: 'मनोरंजन',
    recharge: 'रिचार्ज',
    bills: 'बिले',
    others: 'इतर',
  },
  paymentMethods: {
    cash: 'रोख',
    upi: 'UPI',
    google_pay: 'Google Pay',
    phonepe: 'PhonePe',
    paytm: 'Paytm',
    debit_card: 'डेबिट कार्ड',
    credit_card: 'क्रेडिट कार्ड',
    bank_transfer: 'बँक ट्रान्सफर',
  },
  incomeSources: {
    salary: 'पगार',
    freelancing: 'फ्रीलान्सिंग',
    business: 'व्यवसाय',
    pocket_money: 'पॉकेट मनी',
    gifts: 'भेटवस्तू',
    other: 'इतर',
  },
  reminderCategories: {
    electricity: 'वीज बिल',
    recharge: 'मोबाईल रिचार्ज',
    internet: 'इंटरनेट',
    rent: 'भाडे',
    emi: 'EMI',
    insurance: 'विमा',
    netflix: 'सबस्क्रिप्शन',
    other: 'इतर',
  },
};

const HI: TranslationDict = {
  nav: {
    dashboard: 'डैशबोर्ड',
    expenses: 'मेरे खर्च',
    income: 'मेरी आय',
    groups: 'फ्रेंड्स ग्रुप',
    voice: 'वॉइस ट्रैकर',
    scanner: 'बिल स्कैनर',
    advisor: 'AI सलाहकार',
    budgets: 'बजट प्लानर',
    goals: 'बचत लक्ष्य',
    reports: 'रिपोर्ट',
    reminders: 'रिमाइंडर',
    plans: 'प्लान व बिलिंग',
    payments: 'भुगतान इतिहास',
    profile: 'प्रोफाइल',
    settings: 'सेटिंग्स',
    admin: 'एडमिन पैनल',
    logout: 'लॉग आउट',
  },
  common: {
    save: 'सहेजें',
    cancel: 'रद्द करें',
    delete: 'हटाएं',
    edit: 'बदलें',
    add: 'जोड़ें',
    search: 'खोजें',
    filter: 'फ़िल्टर',
    reset: 'रीसेट',
    loading: 'लोड हो रहा है...',
    confirm: 'पुष्टि करें',
    close: 'बंद करें',
    exportCsv: 'CSV डाउनलोड',
    exportExcel: 'Excel डाउनलोड',
    exportPdf: 'प्रिंट / PDF',
    amount: 'राशि (₹)',
    category: 'श्रेणी',
    date: 'तारीख',
    description: 'विवरण',
    notes: 'नोट्स',
    paymentMethod: 'भुगतान माध्यम',
    tags: 'टैग्स',
    status: 'स्थिति',
    actions: 'क्रियाएं',
    noData: 'अभी कोई रिकॉर्ड नहीं है।',
    upgradeToPro: 'Pro में अपग्रेड करें',
    proFeatureNote: 'यह सुविधा Pro मासिक (₹49), तिमाही (₹129) या वार्षिक (₹399) प्लान में उपलब्ध है।',
    total: 'कुल',
    remaining: 'शेष',
  },
  dashboard: {
    title: 'वित्तीय सारांश',
    totalBalance: 'कुल बैलेंस',
    monthlyIncome: 'मासिक आय',
    monthlyExpenses: 'मासिक खर्च',
    totalSavings: 'शुद्ध बचत',
    remainingBudget: 'शेष बजट',
    recentTransactions: 'हाल के लेनदेन',
    expenseCategories: 'खर्च श्रेणियां',
    incomeVsExpense: 'आय बनाम खर्च',
    monthlySpending: 'मासिक खर्च ग्राफ',
    savingsTrend: 'बचत ग्राफ',
    budgetProgress: 'बजट प्रगति',
    friendsSummary: 'फ्रेंड्स ग्रुप सारांश',
    upcomingReminders: 'आगामी बिल रिमाइंडर',
    aiInsights: 'वित्तीय सुझाव',
    rangeToday: 'आज',
    rangeWeek: 'यह सप्ताह',
    rangeMonth: 'यह महीना',
    rangeLastMonth: 'पिछला महीना',
    rangeYear: 'यह वर्ष',
    rangeCustom: 'कस्टम',
  },
  auth: {
    loginTitle: 'VoiceSpend AI में साइन इन करें',
    signupTitle: 'अपना मुफ़्त खाता बनाएं',
    forgotTitle: 'पासवर्ड रीसेट करें',
    email: 'ईमेल पता',
    password: 'पासवर्ड',
    fullName: 'पूरा नाम',
    preferredLanguage: 'पसंदीदा भाषा',
    signIn: 'साइन इन',
    createAccount: 'खाता बनाएं',
    continueGoogle: 'Google से जारी रखें',
    forgotPassword: 'पासवर्ड भूल गए?',
    sendResetLink: 'रीसेट लिंक भेजें',
    resetSent: 'पासवर्ड रीसेट लिंक आपके ईमेल पर भेज दिया गया है।',
    noAccount: 'VoiceSpend AI पर नए हैं?',
    haveAccount: 'पहले से खाता है?',
    backToHome: 'होम पेज पर लौटें',
    verifyEmailBanner: 'कृपया अपने खाते की सुरक्षा के लिए ईमेल सत्यापित करें।',
    resendVerification: 'ईमेल फिर से भेजें',
  },
  voice: {
    title: 'AI वॉइस खर्च ट्रैकर',
    subtitle: 'मराठी, हिंदी या अंग्रेज़ी में सहज बोलकर खर्च या आय दर्ज करें।',
    tapToSpeak: 'बोलने के लिए दबाएं',
    listening: 'सुन रहा है... कृपया बोलें',
    processing: 'ऑडियो सुनकर खर्च निकाल रहा है...',
    recordingFallback: 'ऑडियो रिकॉर्ड हो रहा है...',
    tapToStop: 'रोकने के लिए दबाएं',
    typeOrSpeak: 'या अपना खर्च यहाँ टाइप करें...',
    analyze: 'विश्लेषण करें',
    reviewEntries: 'सहेजने से पहले जांचें',
    confirmSaveAll: 'पुष्टि करें और सहेजें',
    unsupportedBrowser: 'इस ब्राउज़र में लाइव स्पीच उपलब्ध नहीं है। ऑडियो रिकॉर्डिंग मोड उपयोग होगा।',
    savedCount: 'प्रविष्टियाँ सफलतापूर्वक सहेजी गईं।',
    autoDetect: 'ऑटो (MR/HI/EN)',
    permissionDeniedTitle: 'माइक्रोफ़ोन अनुमति ब्लॉक है',
    permissionDeniedHelp: 'ब्राउज़र के एड्रेस बार में लॉक/सेटिंग आइकन पर क्लिक करें, Microphone को "Allow" करें और फिर कोशिश करें।',
    httpsRequired: 'माइक्रोफ़ोन के लिए सुरक्षित HTTPS कनेक्शन आवश्यक है।',
    noSpeech: 'आवाज़ सुनाई नहीं दी। माइक के पास स्पष्ट बोलें या नीचे टाइप करें।',
    useAudioFallback: 'ऑडियो रिकॉर्ड करें (विकल्प)',
    detectedLabel: 'पहचानी गई भाषा',
  },
  groups: {
    addExpense: 'खर्च जोड़ें',
    editExpense: 'खर्च बदलें',
    deleteExpense: 'खर्च हटाएं',
    confirmDelete: 'हटाएं?',
    expenseName: 'खर्च का नाम',
    expenseNamePlaceholder: 'जैसे: चाय, नाश्ता, लंच, यात्रा, शॉपिंग',
    totalAmount: 'कुल राशि (₹)',
    amountPerPerson: 'प्रति व्यक्ति राशि (₹)',
    selectMembers: 'ग्रुप सदस्य चुनें',
    whoPaid: 'पैसे किसने दिए?',
    singlePayer: 'एक सदस्य',
    multiPayer: 'कई सदस्य',
    expenseDate: 'खर्च की तारीख',
    category: 'श्रेणी',
    splitMethod: 'बांटने का तरीका',
    splitPerPerson: 'प्रति व्यक्ति',
    splitEqual: 'कुल बराबर',
    splitCustom: 'कस्टम ₹',
    splitPercentage: 'प्रतिशत %',
    totalGroupExpenses: 'कुल ग्रुप खर्च',
    totalPending: 'बकाया राशि',
    membersCount: 'सदस्य',
    memberBalances: 'सदस्य योगदान और बकाया',
    contribution: 'दिया',
    share: 'हिस्सा',
    pendingBalance: 'बैलेंस',
    toReceive: 'लेना है',
    toPay: 'देना है',
    settledUp: 'हिसाब पूरा',
    optimalTransfers: 'किसे कितना देना है',
    markPaid: 'Paid करें',
    markUnpaid: 'Unpaid करें',
    paid: 'Paid (भुगतान)',
    unpaid: 'Unpaid (बाकी)',
    allPaid: 'सभी Paid',
    transactionHistory: 'खर्च लेनदेन इतिहास',
    paidBy: 'भुगतानकर्ता',
    noExpensesYet: 'अभी कोई ग्रुप खर्च नहीं जोड़ा गया है। शुरू करने के लिए "खर्च जोड़ें" दबाएं।',
    inviteCodeLabel: 'दोस्तों के लिए आमंत्रण कोड',
    copyCode: 'कोड कॉपी करें',
    copied: 'कॉपी हो गया',
    whatsappShare: 'WhatsApp शेयर',
    groupReport: 'ग्रुप रिपोर्ट',
    addMemberPlaceholder: 'दोस्त का नाम जोड़ें',
    emailOptional: 'ईमेल (वैकल्पिक)',
    settlementHistory: 'सेटलमेंट इतिहास',
    confirmPaid: 'Paid चिह्नित करें',
    recordPending: 'बकाया दर्ज करें',
    noSettlementsYet: 'अभी कोई सेटलमेंट दर्ज नहीं है।',
    createGroup: 'ग्रुप बनाएं',
    joinGroup: 'ग्रुप जॉइन करें',
    inviteInputPlaceholder: 'दोस्त का इनवाइट कोड है? जॉइन करने के लिए कोड डालें...',
    openGroupDetails: 'ग्रुप विवरण खोलें',
    teaExampleHint: 'उदाहरण: 3 सदस्यों के लिए प्रति व्यक्ति ₹10 डालें → कुल खर्च अपने आप ₹30 होगा।',
    liveSyncLabel: 'सभी सदस्यों के लिए लाइव सिंक हो रहा है',
  },
  categories: {
    food: 'खाना',
    shopping: 'खरीदारी',
    travel: 'यात्रा',
    petrol: 'पेट्रोल',
    rent: 'किराया',
    electricity: 'बिजली बिल',
    education: 'शिक्षा',
    medical: 'स्वास्थ्य',
    entertainment: 'मनोरंजन',
    recharge: 'रिचार्ज',
    bills: 'बिल',
    others: 'अन्य',
  },
  paymentMethods: {
    cash: 'नकद',
    upi: 'UPI',
    google_pay: 'Google Pay',
    phonepe: 'PhonePe',
    paytm: 'Paytm',
    debit_card: 'डेबिट कार्ड',
    credit_card: 'क्रेडिट कार्ड',
    bank_transfer: 'बैंक ट्रांसफर',
  },
  incomeSources: {
    salary: 'वेतन',
    freelancing: 'फ्रीलांसिंग',
    business: 'व्यवसाय',
    pocket_money: 'पॉकेट मनी',
    gifts: 'उपहार',
    other: 'अन्य',
  },
  reminderCategories: {
    electricity: 'बिजली',
    recharge: 'मोबाइल रिचार्ज',
    internet: 'इंटरनेट',
    rent: 'किराया',
    emi: 'EMI',
    insurance: 'बीमा',
    netflix: 'सब्सक्रिप्शन',
    other: 'अन्य',
  },
};

function mergeLang(
  nav: Partial<TranslationDict['nav']>,
  dashboard: Partial<TranslationDict['dashboard']>,
  common: Partial<TranslationDict['common']>,
  voice: Partial<TranslationDict['voice']>
): TranslationDict {
  return {
    ...EN,
    nav: { ...EN.nav, ...nav },
    dashboard: { ...EN.dashboard, ...dashboard },
    common: { ...EN.common, ...common },
    voice: { ...EN.voice, ...voice },
  };
}

const GU = mergeLang(
  { dashboard: 'ડેશબોર્ડ', expenses: 'મારા ખર્ચ', income: 'મારી આવક', groups: 'મિત્ર જૂથો', voice: 'વોઇસ ટ્રેકર', scanner: 'બિલ સ્કેનર', advisor: 'AI સલાહકાર', budgets: 'બજેટ', goals: 'બચત લક્ષ્યો', reports: 'રિપોર્ટ', reminders: 'રિમાઇન્ડર', plans: 'પ્લાન', payments: 'ચૂકવણી', profile: 'પ્રોફાઇલ', settings: 'સેટિંગ્સ', logout: 'લૉગ આઉટ' },
  { title: 'નાણાકીય સારાંશ', totalBalance: 'કુલ બેલેન્સ', monthlyIncome: 'માસિક આવક', monthlyExpenses: 'માસિક ખર્ચ', totalSavings: 'બચત', remainingBudget: 'બાકી બજેટ', recentTransactions: 'તાજેતરના વ્યવહારો' },
  { save: 'સાચવો', cancel: 'રદ કરો', delete: 'કાઢી નાખો', edit: 'ફેરફાર કરો', add: 'ઉમેરો', search: 'શોધો' },
  { title: 'AI વોઇસ ખર્ચ ટ્રેકર', tapToSpeak: 'બોલવા માટે દબાવો', listening: 'સાંભળી રહ્યું છે...', confirmSaveAll: 'બધા સાચવો' }
);

const TA = mergeLang(
  { dashboard: 'டாஷ்போர்டு', expenses: 'என் செலவுகள்', income: 'என் வருமானம்', groups: 'நண்பர் குழுக்கள்', voice: 'குரல் பதிவு', scanner: 'பில் ஸ்கேனர்', advisor: 'AI ஆலோசகர்', budgets: 'பட்ஜெட்', goals: 'சேமிப்பு இலக்கு', reports: 'அறிக்கைகள்', reminders: 'நினைவூட்டல்கள்', plans: 'திட்டங்கள்', payments: 'கட்டண வரலாறு', profile: 'சுயவிவரம்', settings: 'அமைப்புகள்', logout: 'வெளியேறு' },
  { title: 'நிதி சுருக்கம்', totalBalance: 'மொத்த இருப்பு', monthlyIncome: 'மாத வருமானம்', monthlyExpenses: 'மாத செலவு', totalSavings: 'சேமிப்பு', remainingBudget: 'மீதமுள்ள பட்ஜெட்', recentTransactions: 'சமீபத்திய பரிவர்த்தனைகள்' },
  { save: 'சேமி', cancel: 'ரத்து செய்', delete: 'நீக்கு', edit: 'திருத்து', add: 'சேர்', search: 'தேடு' },
  { title: 'AI குரல் செலவு கண்காணிப்பு', tapToSpeak: 'பேச தட்டவும்', listening: 'கேட்கிறது...', confirmSaveAll: 'உறுதிப்படுத்தி சேமி' }
);

const TE = mergeLang(
  { dashboard: 'డ్యాష్‌బోర్డ్', expenses: 'నా ఖర్చులు', income: 'నా ఆదాయం', groups: 'స్నేహితుల గ్రూపులు', voice: 'వాయిస్ ట్రాకర్', scanner: 'బిల్ స్కానర్', advisor: 'AI సలహాదారు', budgets: 'బడ్జెట్', goals: 'పొదుపు లక్ష్యాలు', reports: 'నివేదికలు', reminders: 'రిమైండర్లు', plans: 'ప్లాన్‌లు', payments: 'చెల్లింపు చరిత్ర', profile: 'ప్రొఫైల్', settings: 'సెట్టింగ్‌లు', logout: 'లాగ్ అవుట్' },
  { title: 'ఆర్థిక సారాంశం', totalBalance: 'మొత్తం నిల్వ', monthlyIncome: 'నెలవారీ ఆదాయం', monthlyExpenses: 'నెలవారీ ఖర్చులు', totalSavings: 'పొదుపు', remainingBudget: 'మిగిలిన బడ్జెట్', recentTransactions: 'ఇటీవలి లావాదేవీలు' },
  { save: 'సేవ్ చేయి', cancel: 'రద్దు చేయి', delete: 'తొలగించు', edit: 'సవరించు', add: 'జోడించు', search: 'వెతకండి' },
  { title: 'AI వాయిస్ ఖర్చు ట్రాకర్', tapToSpeak: 'మాట్లాడటానికి నొక్కండి', listening: 'వింటోంది...', confirmSaveAll: 'నిర్ధారించి సేవ్ చేయి' }
);

const KN = mergeLang(
  { dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್', expenses: 'ನನ್ನ ವೆಚ್ಚಗಳು', income: 'ನನ್ನ ಆದಾಯ', groups: 'ಸ್ನೇಹಿತರ ಗುಂಪುಗಳು', voice: 'ಧ್ವನಿ ಟ್ರ್ಯಾಕರ್', scanner: 'ಬಿಲ್ ಸ್ಕ್ಯಾನರ್', advisor: 'AI ಸಲಹೆಗಾರ', budgets: 'ಬಜೆಟ್', goals: 'ಉಳಿತಾಯ ಗುರಿಗಳು', reports: 'ವರದಿಗಳು', reminders: 'ಜ್ಞಾಪನೆಗಳು', plans: 'ಯೋಜನೆಗಳು', payments: 'ಪಾವತಿ ಇತಿಹಾಸ', profile: 'ಪ್ರೊಫೈಲ್', settings: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು', logout: 'ಲಾಗ್ ಔಟ್' },
  { title: 'ಆರ್ಥಿಕ ಅವಲೋಕನ', totalBalance: 'ಒಟ್ಟು ಬಾಕಿ', monthlyIncome: 'ಮಾಸಿಕ ಆದಾಯ', monthlyExpenses: 'ಮಾಸಿಕ ವೆಚ್ಚ', totalSavings: 'ಉಳಿತಾಯ', remainingBudget: 'ಉಳಿದ ಬಜೆಟ್', recentTransactions: 'ಇತ್ತೀಚಿನ ವಹಿವಾಟುಗಳು' },
  { save: 'ಉಳಿಸಿ', cancel: 'ರದ್ದುಮಾಡಿ', delete: 'ಅಳಿಸಿ', edit: 'ಸಂಪಾದಿಸಿ', add: 'ಸೇರಿಸಿ', search: 'ಹುಡುಕಿ' },
  { title: 'AI ಧ್ವನಿ ವೆಚ್ಚ ಟ್ರ್ಯಾಕರ್', tapToSpeak: 'ಮಾತನಾಡಲು ಒತ್ತಿರಿ', listening: 'ಕೇಳುತ್ತಿದೆ...', confirmSaveAll: 'ದೃಢೀಕರಿಸಿ ಉಳಿಸಿ' }
);

const BN = mergeLang(
  { dashboard: 'ড্যাশবোর্ড', expenses: 'আমার খরচ', income: 'আমার আয়', groups: 'বন্ধুদের গ্রুপ', voice: 'ভয়েস ট্র্যাকার', scanner: 'বিল স্ক্যানার', advisor: 'AI পরামর্শদাতা', budgets: 'বাজেট', goals: 'সঞ্চয় লক্ষ্য', reports: 'রিপোর্ট', reminders: 'রিমাইন্ডার', plans: 'প্ল্যান', payments: 'পেমেন্ট ইতিহাস', profile: 'প্রোফাইল', settings: 'সেটিংস', logout: 'লগ আউট' },
  { title: 'আর্থিক সারসংক্ষেপ', totalBalance: 'মোট ব্যালেন্স', monthlyIncome: 'মাসিক আয়', monthlyExpenses: 'মাসিক খরচ', totalSavings: 'সঞ্চয়', remainingBudget: 'বাকি বাজেট', recentTransactions: 'সাম্প্রতিক লেনদেন' },
  { save: 'সংরক্ষণ', cancel: 'বাতিল', delete: 'মুছুন', edit: 'সম্পাদনা', add: 'যোগ করুন', search: 'খুঁজুন' },
  { title: 'AI ভয়েস খরচ ট্র্যাকার', tapToSpeak: 'বলতে ট্যাপ করুন', listening: 'শুনছে...', confirmSaveAll: 'নিশ্চিত করে সংরক্ষণ করুন' }
);

const ML = mergeLang(
  { dashboard: 'ഡാഷ്‌ബോർഡ്', expenses: 'എന്റെ ചെലവുകൾ', income: 'എന്റെ വരുമാനം', groups: 'സുഹൃത്ത് ഗ്രൂപ്പുകൾ', voice: 'വോയ്‌സ് ട്രാക്കർ', scanner: 'ബിൽ സ്കാനർ', advisor: 'AI ഉപദേശകൻ', budgets: 'ബജറ്റ്', goals: 'സമ്പാദ്യ ലക്ഷ്യങ്ങൾ', reports: 'റിപ്പോർട്ടുകൾ', reminders: 'ഓർമ്മപ്പെടുത്തലുകൾ', plans: 'പ്ലാനുകൾ', payments: 'പേയ്‌മെന്റ് ചരിത്രം', profile: 'പ്രൊഫൈൽ', settings: 'ക്രമീകരണങ്ങൾ', logout: 'ലോഗ് ഔട്ട്' },
  { title: 'സാമ്പത്തിക അവലോകനം', totalBalance: 'ആകെ ബാലൻസ്', monthlyIncome: 'മാസ വരുമാനം', monthlyExpenses: 'മാസ ചെലവ്', totalSavings: 'സമ്പാദ്യം', remainingBudget: 'ബാക്കിയുള്ള ബജറ്റ്', recentTransactions: 'സമീപകാല ഇടപാടുകൾ' },
  { save: 'സേവ് ചെയ്യുക', cancel: 'റദ്ദാക്കുക', delete: 'നീക്കം ചെയ്യുക', edit: 'എഡിറ്റ് ചെയ്യുക', add: 'ചേർക്കുക', search: 'തിരയുക' },
  { title: 'AI വോയ്‌സ് ചെലവ് ട്രാക്കർ', tapToSpeak: 'സംസാരിക്കാൻ അമർത്തുക', listening: 'കേൾക്കുന്നു...', confirmSaveAll: 'സ്ഥിരീകരിച്ച് സേവ് ചെയ്യുക' }
);

const PA = mergeLang(
  { dashboard: 'ਡੈਸ਼ਬੋਰਡ', expenses: 'ਮੇਰੇ ਖਰਚੇ', income: 'ਮੇਰੀ ਆਮਦਨ', groups: 'ਦੋਸਤਾਂ ਦੇ ਗਰੁੱਪ', voice: 'ਵੌਇਸ ਟਰੈਕਰ', scanner: 'ਬਿੱਲ ਸਕੈਨਰ', advisor: 'AI ਸਲਾਹਕਾਰ', budgets: 'ਬਜਟ', goals: 'ਬਚਤ ਟੀਚੇ', reports: 'ਰਿਪੋਰਟਾਂ', reminders: 'ਰੀਮਾਈਂਡਰ', plans: 'ਪਲਾਨ', payments: 'ਭੁਗਤਾਨ ਇਤਿਹਾਸ', profile: 'ਪ੍ਰੋਫਾਈਲ', settings: 'ਸੈਟਿੰਗਾਂ', logout: 'ਲੌਗ ਆਉਟ' },
  { title: 'ਵਿੱਤੀ ਸਾਰ', totalBalance: 'ਕੁੱਲ ਬੈਲੇਂਸ', monthlyIncome: 'ਮਹੀਨਾਵਾਰ ਆਮਦਨ', monthlyExpenses: 'ਮਹੀਨਾਵਾਰ ਖਰਚੇ', totalSavings: 'ਬਚਤ', remainingBudget: 'ਬਾਕੀ ਬਜਟ', recentTransactions: 'ਹਾਲੀਆ ਲੈਣ-ਦੇਣ' },
  { save: 'ਸੰਭਾਲੋ', cancel: 'ਰੱਦ ਕਰੋ', delete: 'ਮਿਟਾਓ', edit: 'ਸੋਧੋ', add: 'ਸ਼ਾਮਲ ਕਰੋ', search: 'ਖੋਜੋ' },
  { title: 'AI ਵੌਇਸ ਖਰਚ ਟਰੈਕਰ', tapToSpeak: 'ਬੋਲਣ ਲਈ ਦਬਾਓ', listening: 'ਸੁਣ ਰਿਹਾ ਹੈ...', confirmSaveAll: 'ਪੁਸ਼ਟੀ ਕਰਕੇ ਸੰਭਾਲੋ' }
);

const DICTS: Record<Language, TranslationDict> = {
  en: EN,
  mr: MR,
  hi: HI,
  gu: GU,
  ta: TA,
  te: TE,
  kn: KN,
  bn: BN,
  ml: ML,
  pa: PA,
};

export function getT(lang: Language): TranslationDict {
  return DICTS[lang] || EN;
}
