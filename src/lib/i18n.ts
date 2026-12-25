import type { LangCode } from '../types';

export interface LangOption {
  code: LangCode;
  label: string;
  native: string;
}

export const GLOBAL_LANGUAGES: LangOption[] = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'bn', label: 'Bengali', native: 'বাংলা' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी' },
  { code: 'es', label: 'Spanish', native: 'Español' },
  { code: 'ar', label: 'Arabic', native: 'العربية' },
  { code: 'id', label: 'Indonesian', native: 'Bahasa Indonesia' },
  { code: 'fr', label: 'French', native: 'Français' },
  { code: 'de', label: 'German', native: 'Deutsch' },
  { code: 'pt', label: 'Portuguese', native: 'Português' },
  { code: 'ja', label: 'Japanese', native: '日本語' },
  { code: 'zh', label: 'Chinese', native: '中文' },
  { code: 'tr', label: 'Turkish', native: 'Türkçe' },
];

export interface Dictionary {
  welcomeTo: string;
  yourCountry: string;
  chooseLanguagePrompt: string;
  confirmLanguage: string;
  moreLanguages: string;
  startDeveloping: string;
  apiSetupGuide: string;
  featureFastSafe: string;
  featureResponse: string;
  featureEasySetup: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  login: string;
  signup: string;
  navHome: string;
  navInbox: string;
  navApi: string;
  navSetting: string;
  navAdmin: string;
  navReports: string;
  dashboardOf: string;
  projectName: string;
  apiUsage: string;
  viewAllProjects: string;
  createProject: string;
  freezeApi: string;
  stopApi: string;
  manage: string;
  startTheKey: string;
  keepStopped6Days: string;
  cautionText: string;
  okay: string;
  deactivatedTitle: string;
  deactivatedWarning: string;
  reactivateWithCoins: string;
  sixDaysEndingSoon: string;
  dailyLimitLoop: string;
  secretCodeTitle: string;
  clickToReveal: string;
  requestNewCode: string;
  close: string;
  back: string;
  searchUsername: string;
  sendMessage: string;
  recentChats: string;
  messageRequests: string;
  requestLimitText: string;
  createApi: string;
  engagement: string;
  apiManagement: string;
  pauseApi: string;
  removeApi: string;
  apiCreationDate: string;
  totalCreatedKeys: string;
  devices: string;
  premiumAndCurrency: string;
  security2fa: string;
  language: string;
  support: string;
  reports: string;
  logout: string;
}

const EN: Dictionary = {
  welcomeTo: 'Welcome to',
  yourCountry: 'YOUR COUNTRY',
  chooseLanguagePrompt: 'Which language would you like to use for this website?',
  confirmLanguage: 'Confirm Language',
  moreLanguages: 'All Global Languages',
  startDeveloping: 'Start Developing',
  apiSetupGuide: 'API Setup Guide',
  featureFastSafe: 'NoVa.Exe Fast & Safest API',
  featureResponse: 'Fast Response with NoVa.Exe API 24/7',
  featureEasySetup: 'Easy to Setup, No Bug & Glitch',
  heroEyebrow: 'Developer Key Infrastructure',
  heroTitle: 'Build & Verify Login Keys with Precision',
  heroSubtitle: 'Instant generation, real-time quota rollover, and zero-friction verification endpoints for modern apps.',
  login: 'Login',
  signup: 'Sign Up',
  navHome: 'Home',
  navInbox: 'Inbox',
  navApi: 'API',
  navSetting: 'Setting',
  navAdmin: 'Admin',
  navReports: 'Reports',
  dashboardOf: 'Dashboard of',
  projectName: 'PROJECT NAME',
  apiUsage: 'API USAGE',
  viewAllProjects: 'View All Projects',
  createProject: 'Create Project',
  freezeApi: 'Freeze API',
  stopApi: 'Stop API',
  manage: 'Manage',
  startTheKey: 'Start the Key',
  keepStopped6Days: 'Keep Stopped for 6 More Days',
  cautionText:
    'Caution: If you keep this key stopped for more than 6 days without restarting it, on the 7th day your key will become unusable. You will need to unlock it with NoVa Currency (30 NoVa Coins per day — for example, on day 9 you must pay 90 NoVa Coins to reactivate this project).',
  okay: 'Okay',
  deactivatedTitle: 'Deactivated',
  deactivatedWarning: 'If you do not reactivate this project within 3 days, NoVa.Exe will automatically remove your project.',
  reactivateWithCoins: 'Reactivate Project',
  sixDaysEndingSoon: '6 Days Was Ending Soon',
  dailyLimitLoop:
    "Key Limit refreshes daily at 4:00 AM. Note: Unused keys carry over to tomorrow's limit. If your API reaches the limit, new keys cannot be generated — Toast: LIMIT REACHED. CAN'T GENERATE KEY. CONTACT YOUR ADMIN TO SOLVE THIS.",
  secretCodeTitle: 'Account Secret Code',
  clickToReveal: 'Click to verify password & reveal secret code',
  requestNewCode: 'Request Admin for New Code',
  close: 'Close',
  back: 'Back',
  searchUsername: 'Search by username...',
  sendMessage: 'Send Message',
  recentChats: 'Recent Chats',
  messageRequests: 'Message Requests',
  requestLimitText: 'Request Sent. Please Wait for Accept to Continue Chat.',
  createApi: 'Create API',
  engagement: 'Engagement',
  apiManagement: 'API Management',
  pauseApi: 'Pause API',
  removeApi: 'Remove API',
  apiCreationDate: 'API Creation Date',
  totalCreatedKeys: 'Total Created Keys',
  devices: 'Devices',
  premiumAndCurrency: 'NoVa Premium & Currency',
  security2fa: 'Security & 2FA',
  language: 'Language',
  support: 'Support',
  reports: 'Reports',
  logout: 'Logout',
};

const BN: Dictionary = {
  ...EN,
  welcomeTo: 'স্বাগতম',
  yourCountry: 'আপনার দেশ',
  chooseLanguagePrompt: 'আপনি এই ওয়েবসাইটের জন্য কোন ভাষাটি ব্যবহার করতে চান?',
  confirmLanguage: 'ভাষা নিশ্চিত করুন',
  moreLanguages: 'সকল দেশের ভাষা',
  startDeveloping: 'ডেভেলপমেন্ট শুরু করুন',
  apiSetupGuide: 'API সেটআপ গাইড',
  featureFastSafe: 'NoVa.Exe দ্রুত ও নিরাপদ API',
  featureResponse: '২৪/৭ দ্রুত রেসপন্স NoVa.Exe API',
  featureEasySetup: 'সহজ সেটআপ, বাগ ও গ্লিচ মুক্ত',
  heroEyebrow: 'ডেভেলপার কি ইনফ্রাস্ট্রাকচার',
  heroTitle: 'নির্ভুল লগইন কি তৈরি ও ভেরিফাই করুন',
  heroSubtitle: 'আধুনিক অ্যাপের জন্য দ্রুত কি জেনারেশন, দৈনিক রোলওভার কোটা এবং তাৎক্ষণিক ভেরিফিকেশন এন্ডপয়েন্ট।',
  login: 'লগইন',
  signup: 'সাইন আপ',
  navHome: 'হোম',
  navInbox: 'ইনবক্স',
  navApi: 'এপিআই',
  navSetting: 'সেটিংস',
  navAdmin: 'অ্যাডমিন',
  navReports: 'রিপোর্ট',
  dashboardOf: 'ড্যাশবোর্ড —',
  projectName: 'প্রজেক্ট নেম',
  apiUsage: 'এপিআই ব্যবহার',
  viewAllProjects: 'সকল প্রজেক্ট দেখুন',
  createProject: 'নতুন প্রজেক্ট',
  freezeApi: 'এপিআই ফ্রিজ করুন',
  stopApi: 'এপিআই বন্ধ করুন',
  manage: 'ম্যানেজ',
  startTheKey: 'কি চালু করুন',
  keepStopped6Days: 'আরো ৬ দিন বন্ধ রাখুন',
  cautionText:
    'সতর্কতা: আপনি যদি ৬ দিনের বেশি এই কি বন্ধ রাখেন এবং চালু না করেন, তবে ৭ম দিনে আপনার কি অকার্যকর হয়ে যাবে। পুনরায় চালু করতে প্রতিদিন ৩০ NoVa কারেন্সি দিতে হবে (যেমন ৯ম দিনে ৯০ NoVa কয়েন)।',
  okay: 'ঠিক আছে',
  deactivatedTitle: 'নিষ্ক্রিয়',
  deactivatedWarning: 'আগামী ৩ দিনের মধ্যে এই প্রজেক্ট পুনরায় চালু না করলে NoVa.Exe এটি স্বয়ংক্রিয়ভাবে মুছে ফেলবে।',
  reactivateWithCoins: 'প্রজেক্ট চালু করুন',
  sixDaysEndingSoon: '৬ দিন শেষ হতে চলেছে',
  secretCodeTitle: 'অ্যাকাউন্ট সিক্রেট কোড',
  clickToReveal: 'পাসওয়ার্ড দিয়ে সিক্রেট কোড দেখুন',
  requestNewCode: 'নতুন কোডের জন্য অ্যাডমিনকে অনুরোধ করুন',
  close: 'বন্ধ করুন',
  back: 'পিছনে',
  searchUsername: 'ইউজারনেম দিয়ে খুঁজুন...',
  sendMessage: 'মেসেজ পাঠান',
  recentChats: 'সাম্প্রতিক চ্যাট',
  messageRequests: 'মেসেজ রিকোয়েস্ট',
  requestLimitText: 'রিকোয়েস্ট পাঠানো হয়েছে। চ্যাট চালিয়ে যেতে অ্যাক্সেপ্টের অপেক্ষা করুন।',
  createApi: 'এপিআই তৈরি করুন',
  engagement: 'এনগেজমেন্ট',
  apiManagement: 'এপিআই ম্যানেজমেন্ট',
  pauseApi: 'এপিআই পজ করুন',
  removeApi: 'এপিআই মুছুন',
  apiCreationDate: 'এপিআই তৈরির তারিখ',
  totalCreatedKeys: 'মোট তৈরি কি',
  devices: 'ডিভাইস সমূহ',
  premiumAndCurrency: 'NoVa প্রিমিয়াম ও কারেন্সি',
  security2fa: 'সিকিউরিটি ও 2FA',
  language: 'ভাষা',
  support: 'সাপোর্ট',
  reports: 'রিপোর্টস',
  logout: 'লগআউট',
};

const HI: Dictionary = {
  ...EN,
  welcomeTo: 'स्वागत है',
  yourCountry: 'आपका देश',
  chooseLanguagePrompt: 'आप इस वेबसाइट के लिए कौन सी भाषा उपयोग करना चाहते हैं?',
  confirmLanguage: 'भाषा की पुष्टि करें',
  moreLanguages: 'सभी वैश्विक भाषाएँ',
  startDeveloping: 'डेवलपमेंट शुरू करें',
  apiSetupGuide: 'API सेटअप गाइड',
  featureFastSafe: 'NoVa.Exe तेज़ और सुरक्षित API',
  featureResponse: '24/7 तेज़ रिस्पॉन्स NoVa.Exe API',
  featureEasySetup: 'आसान सेटअप, बिना बग और ग्लिच के',
  login: 'लॉगिन',
  signup: 'साइन अप',
  navHome: 'होम',
  navInbox: 'इनबॉक्स',
  navApi: 'API',
  navSetting: 'सेटिंग',
  navAdmin: 'एडमिन',
  navReports: 'रिपोर्ट',
  dashboardOf: 'डैशबोर्ड —',
  projectName: 'प्रोजेक्ट नाम',
  apiUsage: 'API उपयोग',
  viewAllProjects: 'सभी प्रोजेक्ट देखें',
  createProject: 'प्रोजेक्ट बनाएँ',
  freezeApi: 'API फ्रीज़ करें',
  stopApi: 'API रोकें',
  manage: 'मैनेज',
  startTheKey: 'की शुरू करें',
  keepStopped6Days: '6 और दिन बंद रखें',
  cautionText:
    'चेतावनी: यदि आप 6 दिनों से अधिक समय तक इस की को बंद रखते हैं और पुनः प्रारंभ नहीं करते हैं, तो 7वें दिन आपकी की अनुपयोगी हो जाएगी। इसे फिर से सक्रिय करने के लिए प्रतिदिन 30 NoVa कॉइन देने होंगे (उदाहरण के लिए 9वें दिन 90 NoVa कॉइन)।',
  okay: 'ठीक है',
  deactivatedTitle: 'निष्क्रिय',
  deactivatedWarning: 'यदि आप 3 दिनों के भीतर इस प्रोजेक्ट को पुनः सक्रिय नहीं करते हैं, तो NoVa.Exe इसे स्वतः हटा देगा।',
  reactivateWithCoins: 'पुनः सक्रिय करें',
  sixDaysEndingSoon: '6 दिन जल्द समाप्त हो रहे हैं',
  close: 'बंद करें',
  back: 'वापस',
  devices: 'डिवाइस',
  premiumAndCurrency: 'NoVa प्रीमियम और करेंसी',
  security2fa: 'सुरक्षा और 2FA',
  language: 'भाषा',
  support: 'सपोर्ट',
  reports: 'रिपोर्ट्स',
  logout: 'लॉगआउट',
};

const ES: Dictionary = {
  ...EN,
  welcomeTo: 'Bienvenido a',
  yourCountry: 'TU PAÍS',
  chooseLanguagePrompt: '¿Qué idioma prefieres usar en este sitio web?',
  confirmLanguage: 'Confirmar idioma',
  startDeveloping: 'Comenzar a Desarrollar',
  apiSetupGuide: 'Guía de API',
  login: 'Iniciar Sesión',
  signup: 'Registrarse',
  navHome: 'Inicio',
  navInbox: 'Mensajes',
  navSetting: 'Ajustes',
  logout: 'Cerrar Sesión',
};

const AR: Dictionary = {
  ...EN,
  welcomeTo: 'مرحباً بك في',
  yourCountry: 'بلدك',
  chooseLanguagePrompt: 'أي لغة تفضل استخدامها لهذا الموقع؟',
  confirmLanguage: 'تأكيد اللغة',
  startDeveloping: 'ابدأ التطوير',
  apiSetupGuide: 'دليل إعداد API',
  login: 'تسجيل الدخول',
  signup: 'إنشاء حساب',
  navHome: 'الرئيسية',
  navInbox: 'الرسائل',
  navSetting: 'الإعدادات',
  logout: 'تسجيل الخروج',
};

const DICTS: Record<LangCode, Dictionary> = {
  en: EN,
  bn: BN,
  hi: HI,
  es: ES,
  ar: AR,
  id: EN,
  fr: EN,
  de: EN,
  pt: EN,
  ja: EN,
  zh: EN,
  tr: EN,
};

export function getDict(lang: LangCode): Dictionary {
  return DICTS[lang] || EN;
}

export function getLangLabel(code: LangCode): string {
  return GLOBAL_LANGUAGES.find((l) => l.code === code)?.native || 'English';
}
