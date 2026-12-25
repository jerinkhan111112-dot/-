import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import type {
  AdminUserView,
  ChatMessage,
  CreationTimeOption,
  DeviceSession,
  EmployeeSpecialty,
  GeneratedKeyRecord,
  KeyExpireOption,
  LoadSpeedOption,
  LoginApprovalRequest,
  PackageCategory,
  ProjectRecord,
  PublishConfigCategory,
  PublishConfigItem,
  RedeemCodeRecord,
  SecretCodeRequest,
  StorePackage,
  SupportReport,
  UserPublic,
  UserRole,
} from './src/types';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'nova_store.json');

interface StoredUser {
  id: string;
  username: string;
  name: string;
  email: string;
  phone: string;
  authProvider?: 'password' | 'google';
  passwordHash: string;
  passwordSalt: string;
  role: UserRole;
  avatar?: string;
  coins: number;
  dailyKeyLimit: number;
  projectLimit: number;
  planName: string;
  planExpiresAt: number | null;
  blueBadge: boolean;
  blueBadgeExpiresAt: number | null;
  blueBadgeTrialUsed: boolean;
  supportSpecialty?: EmployeeSpecialty;
  deviceName: string;
  signupAt: number;
  lastNameChangeAt: number | null;
  lastUsernameChangeAt: number | null;
  secretCode: string;
  secretRequestPending: boolean;
  isPinnedSupport: boolean;
  blockedUserIds: string[];
  rejectedUserIds: string[];
  banned?: boolean;
  twoFactorEnabled: boolean;
  security: {
    recoveryEmail: string | null;
    recoveryEmailVerified: boolean;
    authenticatorEnabled: boolean;
    authenticatorSecret: string | null;
    securityQuestion: string | null;
    securityAnswerHash: string | null;
    securityAnswerSalt: string | null;
    backupCodes: string[];
    passkeyEnabled: boolean;
  };
}

interface StoredSession {
  token: string;
  userId: string;
  deviceName: string;
  browserName: string;
  location: string;
  createdAt: number;
  lastActiveAt: number;
}

interface NvreKeyRecord {
  key: string;
  createdAt: number;
  used: boolean;
  usedBy?: string;
  paid: boolean;
  planLabel?: string;
  priceLabel?: string;
  issuedBy?: string;
}

interface NvrePurchaseCode {
  code: string;
  planLabel: string;
  priceLabel: string;
  createdAt: number;
  redeemed: boolean;
  issuedKey?: string;
}

interface PairingCodeRecord {
  code: string;
  userId: string;
  expiresAt: number;
  used: boolean;
}

interface OtpRecord {
  identifier: string; // email or username
  purpose: 'reset' | 'recovery_email' | '2fa';
  code: string;
  expiresAt: number;
}

interface ChatRelation {
  key: string; // sorted `${idA}:${idB}`
  initiatorId: string;
  recipientId: string;
  accepted: boolean;
  sentByInitiator: number;
}

interface NovaStore {
  headline: string;
  users: StoredUser[];
  sessions: StoredSession[];
  projects: ProjectRecord[];
  nvreKeys: NvreKeyRecord[];
  nvrePurchaseCodes?: NvrePurchaseCode[];
  pairingCodes: PairingCodeRecord[];
  loginApprovals: LoginApprovalRequest[];
  otps: OtpRecord[];
  packages: StorePackage[];
  redeemCodes: RedeemCodeRecord[];
  messages: ChatMessage[];
  chatRelations: ChatRelation[];
  reports: SupportReport[];
  secretRequests: SecretCodeRequest[];
  pinnedSupportUsername: string;
  publishConfigs?: PublishConfigItem[];
  maintenanceMode?: boolean;
  maintenanceMessage?: string;
}

function createDefaultPublishConfigs(): PublishConfigItem[] {
  return [
    {
      id: 'pub-site-url',
      key: 'public_site_url',
      title: 'Public Website URL / Custom Domain',
      description: 'Your live HTTPS domain used for Google sitemap, canonical URLs, and API guide links.',
      placeholder: 'https://nova-exe.com',
      category: 'domain_hosting',
      value: '',
      isSecret: false,
      isPublicSeo: true,
      updatedAt: null,
    },
    {
      id: 'pub-seo-title',
      key: 'seo_meta_title',
      title: 'Google Search SEO Title',
      description: 'Headline shown on Google Search results and browser tabs.',
      placeholder: 'Developer NoVa.Exe — Fast 24/7 Key Generation API',
      category: 'google_seo',
      value: 'Developer NoVa.Exe',
      isSecret: false,
      isPublicSeo: true,
      updatedAt: null,
    },
    {
      id: 'pub-seo-desc',
      key: 'seo_meta_description',
      title: 'Google Search Meta Description',
      description: 'Short summary displayed under your site link in Google Search results.',
      placeholder: 'Fast, secure developer API platform for login key generation, verification, quota control, and live management.',
      category: 'google_seo',
      value: 'Fast, secure developer API platform for login key generation, verification, quota control, and live management.',
      isSecret: false,
      isPublicSeo: true,
      updatedAt: null,
    },
    {
      id: 'pub-gsc',
      key: 'google_site_verification',
      title: 'Google Search Console Verification Code',
      description: 'Paste the content token from Google Search Console HTML tag verification so Google indexes your site.',
      placeholder: 'e.g. abc123XYZ_verification_token',
      category: 'google_seo',
      value: '',
      isSecret: false,
      isPublicSeo: true,
      updatedAt: null,
    },
    {
      id: 'pub-ga4',
      key: 'ga4_measurement_id',
      title: 'Google Analytics (GA4) Measurement ID',
      description: 'Track live visitors and traffic after publishing to Google.',
      placeholder: 'G-XXXXXXXXXX',
      category: 'google_seo',
      value: '',
      isSecret: false,
      isPublicSeo: true,
      updatedAt: null,
    },
    {
      id: 'pub-adsense',
      key: 'google_adsense_id',
      title: 'Google AdSense Publisher ID',
      description: 'Optional publisher ID if you plan to monetize public pages with Google Ads.',
      placeholder: 'ca-pub-0000000000000000',
      category: 'google_seo',
      value: '',
      isSecret: false,
      isPublicSeo: false,
      updatedAt: null,
    },
    {
      id: 'pub-google-oauth-id',
      key: 'google_oauth_client_id',
      title: 'Google OAuth Client ID',
      description: 'Needed for production Google Sign-In in Google Cloud Console (authorized redirect URIs required).',
      placeholder: '123456789-xxxx.apps.googleusercontent.com',
      category: 'auth_oauth',
      value: '',
      isSecret: false,
      isPublicSeo: false,
      updatedAt: null,
    },
    {
      id: 'pub-google-oauth-secret',
      key: 'google_oauth_client_secret',
      title: 'Google OAuth Client Secret',
      description: 'Private OAuth secret stored strictly on the server and masked in Admin view.',
      placeholder: 'GOCSPX-xxxxxxxxxxxxxxxx',
      category: 'auth_oauth',
      value: '',
      isSecret: true,
      isPublicSeo: false,
      updatedAt: null,
    },
    {
      id: 'pub-ai-api-key',
      key: 'ai_api_key',
      title: 'AI Service API Key',
      description: 'Save your AI provider API key (Gemini, OpenAI, etc.) securely on the server when you connect AI features.',
      placeholder: 'AIza... or sk-...',
      category: 'ai_api',
      value: '',
      isSecret: true,
      isPublicSeo: false,
      updatedAt: null,
    },
    {
      id: 'pub-ai-endpoint',
      key: 'ai_model_endpoint',
      title: 'AI Model / Provider Endpoint',
      description: 'Optional custom model name or server endpoint URL for your AI integration.',
      placeholder: 'gemini-2.5-flash or https://api.example.com/v1',
      category: 'ai_api',
      value: '',
      isSecret: false,
      isPublicSeo: false,
      updatedAt: null,
    },
    {
      id: 'pub-payment-secret',
      key: 'payment_gateway_secret',
      title: 'Payment Gateway API Key / Secret',
      description: 'Private credential for automated bKash / Nagad / SSLCommerz / Stripe payments after launch.',
      placeholder: 'Enter live merchant secret key',
      category: 'payments',
      value: '',
      isSecret: true,
      isPublicSeo: false,
      updatedAt: null,
    },
    {
      id: 'pub-support-email',
      key: 'support_contact_email',
      title: 'Official Support Contact Email',
      description: 'Displayed for Google trust signals, verification checks, and customer inquiries.',
      placeholder: 'support@nova-exe.com',
      category: 'domain_hosting',
      value: '',
      isSecret: false,
      isPublicSeo: false,
      updatedAt: null,
    },
    {
      id: 'pub-webhook-url',
      key: 'webhook_url',
      title: 'Notification / Webhook URL',
      description: 'Optional Discord/Telegram/server webhook for order alerts or system notifications.',
      placeholder: 'https://hooks.example.com/notify',
      category: 'domain_hosting',
      value: '',
      isSecret: true,
      isPublicSeo: false,
      updatedAt: null,
    },
  ];
}

function maskSecretValue(val: string): string {
  if (!val) return '';
  if (val.length <= 6) return '••••••';
  return `••••••••${val.slice(-4)}`;
}

function ensurePublishConfigs(s: NovaStore): PublishConfigItem[] {
  const defaults = createDefaultPublishConfigs();
  if (!Array.isArray(s.publishConfigs) || s.publishConfigs.length === 0) {
    s.publishConfigs = defaults;
    return s.publishConfigs;
  }
  const existingKeys = new Set(s.publishConfigs.map((c) => c.key));
  for (const d of defaults) {
    if (!existingKeys.has(d.key)) {
      s.publishConfigs.push(d);
    }
  }
  return s.publishConfigs;
}

function toAdminPublishConfigView(item: PublishConfigItem): PublishConfigItem {
  return {
    ...item,
    hasValue: Boolean(item.value && item.value.trim().length > 0),
    value: item.isSecret && item.value ? maskSecretValue(item.value) : item.value,
  };
}

function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const realSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, realSalt, 64).toString('hex');
  return { hash, salt: realSalt };
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function randomAlphaNum(len: number): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(len);
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function generateBase32Secret(byteLen = 16): string {
  const bytes = crypto.randomBytes(byteLen);
  let bits = 0;
  let value = 0;
  let output = '';
  for (let i = 0; i < bytes.length; i++) {
    value = (value << 8) | bytes[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function decodeBase32(input: string): Buffer {
  const clean = input.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (let i = 0; i < clean.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(clean[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

function computeTotpCode(secret: string, counterOffset = 0): string {
  const key = decodeBase32(secret);
  const counter = Math.floor(Date.now() / 1000 / 30) + counterOffset;
  const buf = Buffer.alloc(8);
  buf.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
  buf.writeUInt32BE(counter >>> 0, 4);
  const hmac = crypto.createHmac('sha1', key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(code % 1000000).padStart(6, '0');
}

function verifyTotpCode(secret: string | null, token: string): boolean {
  if (!secret || !/^\d{6}$/.test(token)) return false;
  for (const offset of [-1, 0, 1]) {
    if (computeTotpCode(secret, offset) === token) {
      return true;
    }
  }
  return false;
}

function generateSecretCode(): string {
  return `NVS-${randomAlphaNum(5)}-${randomAlphaNum(5)}`;
}

function generateNvreKey(): string {
  return `NVRE-${randomAlphaNum(4)}-${randomAlphaNum(4)}-${randomAlphaNum(4)}`;
}

function generateRedeemCode(prefix = 'NOVA'): string {
  return `${prefix}-${randomAlphaNum(4)}-${randomAlphaNum(4)}-${randomAlphaNum(4)}`;
}

function todayKey(): string {
  // Quota resets at 4:00 AM daily
  const now = new Date();
  const adjusted = new Date(now.getTime() - 4 * 60 * 60 * 1000);
  return adjusted.toISOString().slice(0, 10);
}

function expireDurationMs(label: KeyExpireOption): number {
  const hour = 60 * 60 * 1000;
  const day = 24 * hour;
  switch (label) {
    case '1 Hour': return hour;
    case '3 Hour': return 3 * hour;
    case '6 Hour': return 6 * hour;
    case '12 Hour': return 12 * hour;
    case '24 Hour': return 24 * hour;
    case '3 Day': return 3 * day;
    case '7 Day': return 7 * day;
    case '14 Day': return 14 * day;
    case '30 Day': return 30 * day;
    default: return 24 * hour;
  }
}

function defaultPackages(): StorePackage[] {
  return [
    {
      id: 'badge-trial',
      category: 'blue_badge',
      title: '3 Day Free Trial',
      subtitle: 'Verified Blue Badge',
      description: 'Try the official verified blue badge free for 3 days.',
      amount: 3,
      durationDays: 3,
      price: 0,
      currency: 'COIN',
      discountActive: false,
      benefits: ['Blue verified mark on profile & Inbox', 'Priority support routing', 'Early access to key tools'],
      active: true,
    },
    {
      id: 'badge-2m',
      category: 'blue_badge',
      title: '2 Months Verified',
      subtitle: 'Verified Blue Badge',
      description: 'Official developer blue badge with cashback rewards.',
      amount: 60,
      durationDays: 60,
      price: 30,
      currency: 'COIN',
      discountActive: false,
      benefits: ['5% coin cashback reward', 'Fast dedicated support queue', 'Verified badge across chats', 'Custom pro API tag'],
      active: true,
    },
    {
      id: 'badge-4m',
      category: 'blue_badge',
      title: '4 Months Verified',
      subtitle: 'Verified Blue Badge',
      description: 'Best-value verified developer identity package.',
      amount: 120,
      durationDays: 120,
      price: 60,
      currency: 'COIN',
      discountActive: true,
      discountPrice: 50,
      benefits: ['10% coin cashback reward', 'Instant priority support', 'Verified badge across chats', 'Bonus rollover shield'],
      active: true,
    },
    {
      id: 'prem-300',
      category: 'premium',
      title: '300 Keys / Day',
      subtitle: '14 Days Access',
      description: 'Daily high-speed generation quota for growing apps.',
      amount: 300,
      durationDays: 14,
      price: 20,
      currency: 'COIN',
      discountActive: false,
      active: true,
    },
    {
      id: 'prem-400',
      category: 'premium',
      title: '400 Keys / Day',
      subtitle: '20 Days Access',
      description: 'Extended quota with automatic unused key rollover.',
      amount: 400,
      durationDays: 20,
      price: 40,
      currency: 'COIN',
      discountActive: false,
      active: true,
    },
    {
      id: 'prem-unlimited',
      category: 'premium',
      title: 'Unlimited Keys',
      subtitle: 'Permanent Plan',
      description: 'Lifetime unlimited key generation across all projects.',
      amount: 999999,
      durationDays: null,
      price: 195,
      currency: 'COIN',
      discountActive: true,
      discountPrice: 175,
      active: true,
    },
    {
      id: 'proj-10',
      category: 'project_limit',
      title: '10 Projects',
      subtitle: 'Workspace Slot Upgrade',
      description: 'Create and manage up to 10 API key projects.',
      amount: 10,
      durationDays: null,
      price: 50,
      currency: 'COIN',
      discountActive: false,
      active: true,
    },
    {
      id: 'proj-20',
      category: 'project_limit',
      title: '20 Projects',
      subtitle: 'Workspace Slot Upgrade',
      description: 'Create and manage up to 20 API key projects.',
      amount: 20,
      durationDays: null,
      price: 80,
      currency: 'COIN',
      discountActive: false,
      active: true,
    },
    {
      id: 'proj-50',
      category: 'project_limit',
      title: '50 Projects',
      subtitle: 'Workspace Slot Upgrade',
      description: 'Built for multi-app developer teams.',
      amount: 50,
      durationDays: null,
      price: 140,
      currency: 'COIN',
      discountActive: false,
      active: true,
    },
    {
      id: 'proj-100',
      category: 'project_limit',
      title: '100 Projects',
      subtitle: 'Enterprise Workspace',
      description: 'Maximum project capacity with dedicated tracking.',
      amount: 100,
      durationDays: null,
      price: 200,
      currency: 'COIN',
      discountActive: false,
      active: true,
    },
    {
      id: 'coins-20',
      category: 'coins',
      title: '20 NoVa Coins',
      subtitle: 'Starter Coin Pack',
      description: 'Instant coin top-up via verified redeem code.',
      amount: 20,
      durationDays: null,
      price: 40,
      currency: 'TK',
      discountActive: false,
      active: true,
    },
    {
      id: 'coins-45',
      category: 'coins',
      title: '45 NoVa Coins',
      subtitle: 'Popular Pack',
      description: 'Extra value bundle for upgrades and reactivations.',
      amount: 45,
      durationDays: null,
      price: 60,
      currency: 'TK',
      discountActive: false,
      active: true,
    },
    {
      id: 'coins-70',
      category: 'coins',
      title: '70 NoVa Coins',
      subtitle: 'Developer Pack',
      description: 'Ideal for Verified Badge and quota boosts.',
      amount: 70,
      durationDays: null,
      price: 100,
      currency: 'TK',
      discountActive: false,
      active: true,
    },
    {
      id: 'coins-200',
      category: 'coins',
      title: '200 NoVa Coins',
      subtitle: 'Studio Pack',
      description: 'Enough coins for Permanent Unlimited & upgrades.',
      amount: 200,
      durationDays: null,
      price: 300,
      currency: 'TK',
      discountActive: true,
      discountPrice: 270,
      active: true,
    },
  ];
}

function createInitialStore(): NovaStore {
  const adminUser = process.env.ADMIN_USERNAME || 'NoVa.Exe-Admin';
  const adminPass = process.env.ADMIN_PASSWORD || 'Novaexe13-96';
  const adminCred = hashPassword(adminPass);
  const supportCred = hashPassword(crypto.randomBytes(16).toString('hex'));

  const admin: StoredUser = {
    id: 'usr-admin',
    username: adminUser,
    name: 'NoVa.Exe Administrator',
    email: 'admin@nova.exe',
    phone: '+8801700000000',
    passwordHash: adminCred.hash,
    passwordSalt: adminCred.salt,
    role: 'admin',
    coins: 5000,
    dailyKeyLimit: 999999,
    projectLimit: 100,
    planName: 'Unlimited Permanent',
    planExpiresAt: null,
    blueBadge: true,
    blueBadgeExpiresAt: null,
    blueBadgeTrialUsed: true,
    deviceName: 'NoVa.Exe Core Server',
    signupAt: Date.now() - 86400000 * 30,
    lastNameChangeAt: null,
    lastUsernameChangeAt: null,
    secretCode: 'NVS-ADMIN-CORE1',
    secretRequestPending: false,
    isPinnedSupport: false,
    blockedUserIds: [],
    rejectedUserIds: [],
    twoFactorEnabled: false,
    security: {
      recoveryEmail: 'admin@nova.exe',
      recoveryEmailVerified: true,
      authenticatorEnabled: false,
      authenticatorSecret: null,
      securityQuestion: null,
      securityAnswerHash: null,
      securityAnswerSalt: null,
      backupCodes: [],
      passkeyEnabled: false,
    },
  };

  const support: StoredUser = {
    id: 'usr-support',
    username: 'nova.support',
    name: 'NoVa.Exe Help Center',
    email: 'support@nova.exe',
    phone: '+8801700000001',
    passwordHash: supportCred.hash,
    passwordSalt: supportCred.salt,
    role: 'employee',
    avatar: '/assets/aistudio/IMG_5282_0aecb5ca.png',
    coins: 0,
    dailyKeyLimit: 200,
    projectLimit: 1,
    planName: 'Support Account',
    planExpiresAt: null,
    blueBadge: true,
    blueBadgeExpiresAt: null,
    blueBadgeTrialUsed: true,
    supportSpecialty: 'All Problem Support',
    deviceName: 'Help Desk Workstation',
    signupAt: Date.now() - 86400000 * 25,
    lastNameChangeAt: null,
    lastUsernameChangeAt: null,
    secretCode: 'NVS-SUPP-HELP1',
    secretRequestPending: false,
    isPinnedSupport: true,
    blockedUserIds: [],
    rejectedUserIds: [],
    twoFactorEnabled: false,
    security: {
      recoveryEmail: null,
      recoveryEmailVerified: false,
      authenticatorEnabled: false,
      authenticatorSecret: null,
      securityQuestion: null,
      securityAnswerHash: null,
      securityAnswerSalt: null,
      backupCodes: [],
      passkeyEnabled: false,
    },
  };

  const adminProject: ProjectRecord = {
    id: 'prj-admin-core',
    ownerId: admin.id,
    ownerUsername: admin.username,
    ownerSecretCode: admin.secretCode,
    name: 'CoreAuthPro',
    startupCode: 'NOBAE',
    creationTime: 'Any Time',
    loadSpeed: 'Fast [NVA1.0]',
    expireOption: '24 Hour',
    tier: 'pro',
    status: 'active',
    frozenUntil: null,
    stoppedAt: null,
    stopEscalationAcknowledged: false,
    stopExtendedDays: 0,
    deactivatedAt: null,
    dailyLimit: 999999,
    rolloverBonus: 0,
    usedToday: 4,
    totalCreatedKeys: 4,
    lastResetDate: todayKey(),
    createdAt: Date.now() - 86400000 * 10,
    keys: [],
  };

  const packages = defaultPackages();
  const sampleRedeem: RedeemCodeRecord = {
    id: 'rdm-welcome',
    code: 'NOVA-WELCOME-45C',
    packageId: 'coins-45',
    packageTitle: '45 NoVa Coins',
    category: 'coins',
    createdAt: Date.now(),
    redeemed: false,
  };

  return {
    headline: 'Welcome to Developer NoVa.Exe — Fast 24/7 Key Generation API · Daily quota refreshes automatically at 4:00 AM with unused key rollover.',
    users: [admin, support],
    sessions: [],
    projects: [adminProject],
    nvreKeys: [],
    pairingCodes: [],
    loginApprovals: [],
    otps: [],
    packages,
    redeemCodes: [sampleRedeem],
    messages: [],
    chatRelations: [],
    reports: [],
    secretRequests: [],
    pinnedSupportUsername: 'nova.support',
    publishConfigs: createDefaultPublishConfigs(),
    maintenanceMode: false,
    maintenanceMessage: 'Scheduled maintenance is in progress. Please check back shortly.',
  };
}

function loadStore(): NovaStore {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as NovaStore;
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.packages)) {
        // Ensure configured admin env override updates admin password if set
        if (process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD) {
          const admin = parsed.users.find((u) => u.role === 'admin');
          if (admin) {
            admin.username = process.env.ADMIN_USERNAME;
            const c = hashPassword(process.env.ADMIN_PASSWORD);
            admin.passwordHash = c.hash;
            admin.passwordSalt = c.salt;
          }
        }
        ensurePublishConfigs(parsed);
        if (typeof parsed.maintenanceMode !== 'boolean') parsed.maintenanceMode = false;
        if (!parsed.maintenanceMessage) {
          parsed.maintenanceMessage = 'Scheduled maintenance is in progress. Please check back shortly.';
        }
        return parsed;
      }
    }
  } catch (err) {
    console.error('Failed to load store, recreating:', err);
  }
  const initial = createInitialStore();
  saveStore(initial);
  return initial;
}

function saveStore(s: NovaStore): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(s, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save store:', err);
  }
}

const store = loadStore();

function toPublicUser(u: StoredUser): UserPublic {
  return {
    id: u.id,
    username: u.username,
    name: u.name,
    email: u.email,
    phone: u.phone,
    role: u.role,
    authProvider: u.authProvider || (u.phone === 'Google Verified' ? 'google' : 'password'),
    avatar: u.avatar,
    coins: u.coins,
    dailyKeyLimit: u.dailyKeyLimit,
    projectLimit: u.projectLimit,
    planName: u.planName,
    planExpiresAt: u.planExpiresAt,
    blueBadge: u.blueBadge && (!u.blueBadgeExpiresAt || u.blueBadgeExpiresAt > Date.now()),
    blueBadgeExpiresAt: u.blueBadgeExpiresAt,
    blueBadgeTrialUsed: u.blueBadgeTrialUsed,
    supportSpecialty: u.supportSpecialty,
    deviceName: u.deviceName,
    signupAt: u.signupAt,
    lastNameChangeAt: u.lastNameChangeAt,
    lastUsernameChangeAt: u.lastUsernameChangeAt,
    twoFactorEnabled: u.twoFactorEnabled,
    security: {
      recoveryEmail: u.security.recoveryEmail,
      recoveryEmailVerified: u.security.recoveryEmailVerified,
      authenticatorEnabled: u.security.authenticatorEnabled,
      securityQuestion: u.security.securityQuestion,
      backupCodesCount: u.security.backupCodes.length,
      passkeyEnabled: u.security.passkeyEnabled,
    },
    hasSecretCode: Boolean(u.secretCode),
    secretRequestPending: u.secretRequestPending,
    isPinnedSupport: u.username.toLowerCase() === store.pinnedSupportUsername.toLowerCase() || u.isPinnedSupport,
    blockedUserIds: u.blockedUserIds,
    rejectedUserIds: u.rejectedUserIds,
    banned: u.banned,
  };
}

function toAdminUserView(u: StoredUser): AdminUserView {
  return {
    ...toPublicUser(u),
    secretCode: u.secretCode,
    projectCount: store.projects.filter((p) => p.ownerId === u.id).length,
  };
}

function parseDeviceFromUA(ua = ''): { deviceName: string; browserName: string } {
  let browserName = 'Web Browser';
  if (/Edg\//i.test(ua)) browserName = 'Microsoft Edge';
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browserName = 'Google Chrome';
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browserName = 'Apple Safari';
  else if (/Firefox\//i.test(ua)) browserName = 'Mozilla Firefox';

  let deviceName = 'Desktop Workstation';
  if (/iPhone/i.test(ua)) deviceName = 'iPhone';
  else if (/iPad/i.test(ua)) deviceName = 'iPad';
  else if (/Android/i.test(ua)) deviceName = 'Android Device';
  else if (/Macintosh|Mac OS/i.test(ua)) deviceName = 'MacBook / macOS';
  else if (/Windows/i.test(ua)) deviceName = 'Windows PC';
  else if (/Linux/i.test(ua)) deviceName = 'Linux Desktop';

  return { deviceName, browserName };
}

function issueSession(user: StoredUser, req: express.Request, customDevice?: string, customBrowser?: string, customLocation?: string): StoredSession {
  const parsed = parseDeviceFromUA(String(req.headers['user-agent'] || ''));
  const session: StoredSession = {
    token: crypto.randomBytes(32).toString('hex'),
    userId: user.id,
    deviceName: customDevice || parsed.deviceName,
    browserName: customBrowser || parsed.browserName,
    location: customLocation || 'Detected Region',
    createdAt: Date.now(),
    lastActiveAt: Date.now(),
  };
  store.sessions.push(session);
  saveStore(store);
  return session;
}

const SESSION_COOKIE_NAME = 'nova_session';

function parseCookies(header: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}

function isHttpsRequest(req: express.Request): boolean {
  const proto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  return req.secure || proto.includes('https');
}

function setSessionCookie(res: express.Response, req: express.Request, token: string): void {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'Max-Age=2592000',
  ];
  if (isHttpsRequest(req)) {
    parts.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(res: express.Response, req: express.Request): void {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
  ];
  if (isHttpsRequest(req)) {
    parts.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function isSameOriginOrCustomHeader(req: express.Request): boolean {
  const xrw = String(req.headers['x-requested-with'] || '');
  if (xrw === 'XMLHttpRequest') return true;
  const origin = String(req.headers.origin || '');
  if (!origin) return false;
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const forwardedHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim().toLowerCase();
    const host = String(req.headers.host || '').toLowerCase();
    return Boolean(originHost && (originHost === forwardedHost || originHost === host));
  } catch {
    return false;
  }
}

function getAuthSession(req: express.Request): { session: StoredSession; user: StoredUser } | null {
  const header = String(req.headers.authorization || '');
  const bearerToken = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  let token = bearerToken;
  let usedCookie = false;

  if (!token) {
    const cookies = parseCookies(String(req.headers.cookie || ''));
    const cookieToken = String(cookies[SESSION_COOKIE_NAME] || '').trim();
    if (cookieToken) {
      token = cookieToken;
      usedCookie = true;
    }
  }
  if (!token) return null;

  if (usedCookie && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method.toUpperCase())) {
    if (!isSameOriginOrCustomHeader(req)) return null;
  }

  const session = store.sessions.find((s) => s.token === token);
  if (!session) return null;
  const user = store.users.find((u) => u.id === session.userId);
  if (!user || user.banned) return null;
  session.lastActiveAt = Date.now();
  return { session, user };
}

function normalizeProjectRollover(p: ProjectRecord, owner?: StoredUser): void {
  const tk = todayKey();
  if (p.lastResetDate !== tk) {
    // Carry unused keys over to next day
    const totalAvailable = p.dailyLimit + p.rolloverBonus;
    const unused = Math.max(0, totalAvailable - p.usedToday);
    p.rolloverBonus = Math.min(unused, p.dailyLimit * 5); // cap extreme runaway
    p.usedToday = 0;
    p.lastResetDate = tk;
  }
  if (owner) {
    if (owner.planExpiresAt && owner.planExpiresAt < Date.now()) {
      owner.dailyKeyLimit = 200;
      owner.planName = 'Free Plan';
      owner.planExpiresAt = null;
    }
    p.dailyLimit = owner.dailyKeyLimit;
  }
  if (p.status === 'frozen' && p.frozenUntil && p.frozenUntil <= Date.now()) {
    p.status = 'active';
    p.frozenUntil = null;
  }
  if (p.status === 'stopped' && p.stoppedAt) {
    const daysElapsed = Math.floor((Date.now() - p.stoppedAt) / (24 * 60 * 60 * 1000));
    if (daysElapsed > p.stopExtendedDays) {
      p.stopExtendedDays = daysElapsed;
    }
    if (p.stopExtendedDays >= 7 && p.status === 'stopped') {
      p.status = 'deactivated';
      p.deactivatedAt = p.deactivatedAt || Date.now();
    }
  }
}

function generateUniqueKey(project: ProjectRecord): string {
  const existing = new Set(project.keys.map((k) => k.key));
  const useThreeSegments = project.keys.length >= 25;
  for (let attempt = 0; attempt < 25; attempt++) {
    const seg1 = randomAlphaNum(5);
    const seg2 = randomAlphaNum(5);
    const seg3 = randomAlphaNum(5);
    const candidate = useThreeSegments
      ? `${project.startupCode}-${seg1}-${seg2}-${seg3}`
      : `${project.startupCode}-${seg1}-${seg2}`;
    if (!existing.has(candidate)) {
      return candidate;
    }
  }
  return `${project.startupCode}-${randomAlphaNum(5)}-${randomAlphaNum(5)}-${randomAlphaNum(5)}`;
}

function relationKey(a: string, b: string): string {
  return [a, b].sort().join(':');
}

function formatCountdownShort(ms: number): string {
  const safe = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
}

function generateSimilarUsernames(base: string): string[] {
  const clean = base.replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 14) || 'nova.dev';
  const taken = new Set(store.users.map((u) => u.username.toLowerCase()));
  const candidates = [
    `${clean}_dev`,
    `${clean}.exe`,
    `${clean}${Math.floor(10 + Math.random() * 89)}`,
    `${clean}_nova`,
    `${clean}x`,
    `${clean}_${randomAlphaNum(2).toLowerCase()}`,
  ];
  const unique: string[] = [];
  for (const c of candidates) {
    if (!taken.has(c.toLowerCase()) && !unique.includes(c)) {
      unique.push(c);
    }
    if (unique.length === 3) break;
  }
  while (unique.length < 3) {
    const c = `${clean}${Math.floor(100 + Math.random() * 899)}`;
    if (!taken.has(c.toLowerCase()) && !unique.includes(c)) unique.push(c);
  }
  return unique;
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '55mb' }));

// Geo & Site Metadata
app.get('/api/geo', (req, res) => {
  const langHeader = String(req.headers['accept-language'] || '').toLowerCase();
  const countryHeader = String(req.headers['x-appengine-country'] || req.headers['cf-ipcountry'] || '').toUpperCase();

  let countryCode = countryHeader || '';
  if (!countryCode) {
    if (langHeader.includes('bn')) countryCode = 'BD';
    else if (langHeader.includes('hi')) countryCode = 'IN';
    else if (langHeader.includes('es')) countryCode = 'ES';
    else if (langHeader.includes('ar')) countryCode = 'SA';
    else if (langHeader.includes('id')) countryCode = 'ID';
    else countryCode = 'BD';
  }

  const map: Record<string, { name: string; def: string; prefs: [string, string] }> = {
    BD: { name: 'Bangladesh', def: 'bn', prefs: ['en', 'bn'] },
    IN: { name: 'India', def: 'hi', prefs: ['en', 'hi'] },
    US: { name: 'United States', def: 'en', prefs: ['en', 'es'] },
    GB: { name: 'United Kingdom', def: 'en', prefs: ['en', 'fr'] },
    SA: { name: 'Saudi Arabia', def: 'ar', prefs: ['en', 'ar'] },
    ES: { name: 'Spain', def: 'es', prefs: ['en', 'es'] },
    ID: { name: 'Indonesia', def: 'id', prefs: ['en', 'id'] },
    FR: { name: 'France', def: 'fr', prefs: ['en', 'fr'] },
    DE: { name: 'Germany', def: 'de', prefs: ['en', 'de'] },
  };
  const info = map[countryCode] || { name: 'Bangladesh', def: 'en', prefs: ['en', 'bn'] };
  res.json({
    countryCode,
    countryName: info.name,
    defaultLang: info.def,
    preferredLangs: info.prefs,
  });
});

app.get('/api/site/meta', (_req, res) => {
  const cfgs = ensurePublishConfigs(store);
  const valOf = (k: string) => cfgs.find((c) => c.key === k && !c.isSecret)?.value?.trim() || '';
  res.json({
    headline: store.headline,
    pinnedSupportUsername: store.pinnedSupportUsername,
    maintenanceMode: Boolean(store.maintenanceMode),
    maintenanceMessage: store.maintenanceMessage || '',
    seo: {
      siteUrl: valOf('public_site_url'),
      title: valOf('seo_meta_title') || 'Developer NoVa.Exe',
      description:
        valOf('seo_meta_description') ||
        'Fast, secure developer API platform for login key generation, verification, quota control, and live management.',
      googleSiteVerification: valOf('google_site_verification'),
      ga4Id: valOf('ga4_measurement_id'),
    },
  });
});

// SEO crawl helpers for Google publishing
app.get('/robots.txt', (req, res) => {
  const cfgs = ensurePublishConfigs(store);
  const configuredUrl = cfgs.find((c) => c.key === 'public_site_url')?.value?.trim() || '';
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim();
  const baseUrl = (configuredUrl || `${proto}://${req.get('host')}`).replace(/\/+$/, '');
  res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${baseUrl}/sitemap.xml\n`);
});

app.get('/sitemap.xml', (req, res) => {
  const cfgs = ensurePublishConfigs(store);
  const configuredUrl = cfgs.find((c) => c.key === 'public_site_url')?.value?.trim() || '';
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim();
  const baseUrl = (configuredUrl || `${proto}://${req.get('host')}`).replace(/\/+$/, '');
  const safeBase = baseUrl.replace(/[<>&"']/g, '');
  const nowIso = new Date().toISOString().slice(0, 10);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${safeBase}/</loc>\n    <lastmod>${nowIso}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>\n</urlset>\n`;
  res.type('application/xml').send(xml);
});

// Paid NVRE Key Plans & Verification (NO free key generation)
const NVRE_PLANS = [
  { id: 'nvre-single', title: 'Single Developer NVRE Key', priceTk: 150, keys: 1, subtitle: '1-time registration key for 1 account' },
  { id: 'nvre-studio', title: 'Studio NVRE Key', priceTk: 390, keys: 1, subtitle: 'Priority verification + starter bonus coins' },
  { id: 'nvre-agency', title: 'Enterprise Onboarding Key', priceTk: 750, keys: 1, subtitle: 'Fast-track review + dedicated support desk' },
];

app.get('/api/nvre/plans', (_req, res) => {
  res.json({ plans: NVRE_PLANS });
});

app.post('/api/nvre/purchase-verify', (req, res) => {
  const paymentCode = String(req.body?.paymentCode || '').trim().toUpperCase();
  if (!paymentCode) {
    return res.status(400).json({ error: 'Enter a valid paid NVRE Purchase Code.' });
  }
  if (!store.nvrePurchaseCodes) store.nvrePurchaseCodes = [];
  const voucher = store.nvrePurchaseCodes.find((c) => c.code.toUpperCase() === paymentCode);
  if (voucher) {
    if (voucher.redeemed) {
      return res.status(400).json({ error: 'This paid purchase code has already been used.' });
    }
    const key = generateNvreKey();
    voucher.redeemed = true;
    voucher.issuedKey = key;
    store.nvreKeys.unshift({
      key,
      createdAt: Date.now(),
      used: false,
      paid: true,
      planLabel: voucher.planLabel,
      priceLabel: voucher.priceLabel,
      issuedBy: 'Paid Voucher',
    });
    saveStore(store);
    return res.json({ key, planLabel: voucher.planLabel, priceLabel: voucher.priceLabel });
  }
  // Allow redeeming an unused paid NVRE key directly to validate it
  const existing = store.nvreKeys.find((k) => k.key.toUpperCase() === paymentCode && k.paid);
  if (existing && !existing.used) {
    return res.json({ key: existing.key, planLabel: existing.planLabel || 'Paid NVRE Key', priceLabel: existing.priceLabel || 'Paid' });
  }
  return res.status(402).json({
    error: 'Payment verification failed. NVRE Keys are paid—contact Admin or Support to purchase a valid NVRE Key or Voucher.',
  });
});

// Username availability check + 3 similar suggestions
app.post('/api/auth/check-username', (req, res) => {
  const username = String(req.body?.username || '').trim();
  if (!username) {
    return res.json({ available: false, suggestions: [] });
  }
  const exists = store.users.some((u) => u.username.toLowerCase() === username.toLowerCase());
  if (exists) {
    return res.json({
      available: false,
      suggestions: generateSimilarUsernames(username),
    });
  }
  return res.json({ available: true, suggestions: [] });
});

// Signup
app.post('/api/auth/signup', (req, res) => {
  const username = String(req.body?.username || '').trim();
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const phone = String(req.body?.phone || '').trim();
  const password = String(req.body?.password || '');
  const nvreKey = String(req.body?.nvreKey || '').trim().toUpperCase();
  const agreedTerms = Boolean(req.body?.agreedTerms);
  const customDevice = String(req.body?.deviceName || '').trim();

  if (!username || !name || !email || !phone || !password || !nvreKey) {
    return res.status(400).json({ error: 'All signup fields are required.' });
  }
  if (!agreedTerms) {
    return res.status(400).json({ error: 'You must agree to the Terms & Conditions.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }
  if (store.users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
    return res.status(409).json({
      error: 'Username already exists.',
      suggestions: generateSimilarUsernames(username),
    });
  }
  const keyRec = store.nvreKeys.find((k) => k.key.toUpperCase() === nvreKey && k.paid);
  if (!keyRec) {
    return res.status(402).json({ error: 'Invalid or unpaid NVRE Key. Please purchase a verified paid NVRE Key.' });
  }
  if (keyRec.used) {
    return res.status(400).json({ error: 'This paid NVRE Key has already been used.' });
  }

  keyRec.used = true;
  keyRec.usedBy = username;

  const cred = hashPassword(password);
  const parsed = parseDeviceFromUA(String(req.headers['user-agent'] || ''));
  const user: StoredUser = {
    id: `usr-${crypto.randomBytes(6).toString('hex')}`,
    username,
    name,
    email,
    phone,
    authProvider: 'password',
    passwordHash: cred.hash,
    passwordSalt: cred.salt,
    role: 'user',
    coins: 25,
    dailyKeyLimit: 200,
    projectLimit: 1,
    planName: 'Free Plan',
    planExpiresAt: null,
    blueBadge: false,
    blueBadgeExpiresAt: null,
    blueBadgeTrialUsed: false,
    deviceName: customDevice || parsed.deviceName,
    signupAt: Date.now(),
    lastNameChangeAt: null,
    lastUsernameChangeAt: null,
    secretCode: generateSecretCode(),
    secretRequestPending: false,
    isPinnedSupport: false,
    blockedUserIds: [],
    rejectedUserIds: [],
    twoFactorEnabled: false,
    security: {
      recoveryEmail: null,
      recoveryEmailVerified: false,
      authenticatorEnabled: false,
      authenticatorSecret: null,
      securityQuestion: null,
      securityAnswerHash: null,
      securityAnswerSalt: null,
      backupCodes: [],
      passkeyEnabled: false,
    },
  };
  store.users.push(user);

  // Welcome starter project for smooth onboarding
  const starterProject: ProjectRecord = {
    id: `prj-${crypto.randomBytes(5).toString('hex')}`,
    ownerId: user.id,
    ownerUsername: user.username,
    ownerSecretCode: user.secretCode,
    name: 'StarterApp',
    startupCode: 'NOVA',
    creationTime: 'Any Time',
    loadSpeed: 'High',
    expireOption: '24 Hour',
    tier: 'standard',
    status: 'active',
    frozenUntil: null,
    stoppedAt: null,
    stopEscalationAcknowledged: false,
    stopExtendedDays: 0,
    deactivatedAt: null,
    dailyLimit: user.dailyKeyLimit,
    rolloverBonus: 0,
    usedToday: 0,
    totalCreatedKeys: 0,
    lastResetDate: todayKey(),
    createdAt: Date.now(),
    keys: [],
  };
  store.projects.push(starterProject);

  const session = issueSession(user, req, customDevice || parsed.deviceName);
  saveStore(store);
  setSessionCookie(res, req, session.token);

  res.json({ token: session.token, user: toPublicUser(user) });
});

// Google Sign-In / Sign-Up (seamless email-verified demo identity flow)
app.post('/api/auth/google', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const name = String(req.body?.name || '').trim() || email.split('@')[0];
  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'Please provide a valid Google email.' });
  }
  let user = store.users.find((u) => u.email.toLowerCase() === email);
  if (!user) {
    let baseUsername = email.split('@')[0].replace(/[^a-zA-Z0-9._-]/g, '');
    if (store.users.some((u) => u.username.toLowerCase() === baseUsername.toLowerCase())) {
      baseUsername = `${baseUsername}${Math.floor(10 + Math.random() * 89)}`;
    }
    const cred = hashPassword(crypto.randomBytes(18).toString('hex'));
    const parsed = parseDeviceFromUA(String(req.headers['user-agent'] || ''));
    user = {
      id: `usr-${crypto.randomBytes(6).toString('hex')}`,
      username: baseUsername,
      name,
      email,
      phone: 'Google Verified',
      authProvider: 'google',
      passwordHash: cred.hash,
      passwordSalt: cred.salt,
      role: 'user',
      coins: 25,
      dailyKeyLimit: 200,
      projectLimit: 1,
      planName: 'Free Plan',
      planExpiresAt: null,
      blueBadge: false,
      blueBadgeExpiresAt: null,
      blueBadgeTrialUsed: false,
      deviceName: parsed.deviceName,
      signupAt: Date.now(),
      lastNameChangeAt: null,
      lastUsernameChangeAt: null,
      secretCode: generateSecretCode(),
      secretRequestPending: false,
      isPinnedSupport: false,
      blockedUserIds: [],
      rejectedUserIds: [],
      twoFactorEnabled: false,
      security: {
        recoveryEmail: email,
        recoveryEmailVerified: true,
        authenticatorEnabled: false,
        authenticatorSecret: null,
        securityQuestion: null,
        securityAnswerHash: null,
        securityAnswerSalt: null,
        backupCodes: [],
        passkeyEnabled: false,
      },
    };
    store.users.push(user);
  }
  if (user.banned) {
    return res.status(403).json({ error: 'This account has been suspended by Admin.' });
  }
  const session = issueSession(user, req);
  saveStore(store);
  setSessionCookie(res, req, session.token);
  res.json({ token: session.token, user: toPublicUser(user) });
});

// Login (supports username or phone)
app.post('/api/auth/login', (req, res) => {
  const identifier = String(req.body?.identifier || '').trim();
  const password = String(req.body?.password || '');
  if (!identifier || !password) {
    return res.status(400).json({ error: 'Please enter username/phone and password.' });
  }
  const user = store.users.find(
    (u) =>
      u.username.toLowerCase() === identifier.toLowerCase() ||
      u.phone.toLowerCase() === identifier.toLowerCase()
  );
  if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid username/phone or password.' });
  }
  if (user.banned) {
    return res.status(403).json({ error: 'Your account has been suspended by Admin.' });
  }
  if (user.twoFactorEnabled) {
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    store.otps.push({
      identifier: user.username.toLowerCase(),
      purpose: '2fa',
      code: otp,
      expiresAt: Date.now() + 5 * 60 * 1000,
    });
    saveStore(store);
    return res.json({
      requires2FA: true,
      userId: user.id,
      username: user.username,
      methods: {
        authenticator: user.security.authenticatorEnabled,
        emailOtp: user.security.recoveryEmailVerified,
        passkey: user.security.passkeyEnabled,
        backupCode: user.security.backupCodes.length > 0,
        securityQuestion: Boolean(user.security.securityQuestion),
      },
      securityQuestion: user.security.securityQuestion,
      sandboxOtpPreview: otp,
    });
  }
  const session = issueSession(user, req);
  setSessionCookie(res, req, session.token);
  res.json({ token: session.token, user: toPublicUser(user) });
});

// Verify 2FA login
app.post('/api/auth/verify-2fa', (req, res) => {
  const userId = String(req.body?.userId || '');
  const method = String(req.body?.method || '');
  const value = String(req.body?.value || '').trim();
  const user = store.users.find((u) => u.id === userId);
  if (!user) return res.status(404).json({ error: 'Account not found.' });

  let verified = false;
  if (method === 'emailOtp') {
    const matchIdx = store.otps.findIndex(
      (o) => o.identifier === user.username.toLowerCase() && o.purpose === '2fa' && o.code === value && o.expiresAt > Date.now()
    );
    if (matchIdx >= 0) {
      verified = true;
      store.otps.splice(matchIdx, 1);
    }
  } else if (method === 'authenticator') {
    verified = verifyTotpCode(user.security.authenticatorSecret, value);
  } else if (method === 'backupCode') {
    const idx = user.security.backupCodes.findIndex((c) => c === value.toUpperCase());
    if (idx >= 0) {
      verified = true;
      user.security.backupCodes.splice(idx, 1);
    }
  } else if (method === 'securityQuestion') {
    if (user.security.securityAnswerHash && user.security.securityAnswerSalt) {
      verified = verifyPassword(value.toLowerCase(), user.security.securityAnswerSalt, user.security.securityAnswerHash);
    }
  } else if (method === 'passkey') {
    verified = user.security.passkeyEnabled && value.length >= 3;
  }

  if (!verified) {
    return res.status(401).json({ error: 'Verification failed. Please enter a valid code or answer.' });
  }
  const session = issueSession(user, req);
  saveStore(store);
  setSessionCookie(res, req, session.token);
  res.json({ token: session.token, user: toPublicUser(user) });
});

// Forgot password flow
app.post('/api/auth/forgot/find', (req, res) => {
  const username = String(req.body?.username || '').trim();
  const user = store.users.find((u) => u.username.toLowerCase() === username.toLowerCase());
  if (!user) {
    return res.status(404).json({ error: 'Account not found with that username.' });
  }
  const masked = user.email.replace(/^(.{2}).*(@.*)$/, '$1***$2');
  res.json({ found: true, username: user.username, maskedEmail: masked });
});

app.post('/api/auth/forgot/send-otp', (req, res) => {
  const username = String(req.body?.username || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const user = store.users.find(
    (u) => u.username.toLowerCase() === username.toLowerCase() && u.email.toLowerCase() === email
  );
  if (!user) {
    return res.status(400).json({ error: 'Email does not match this account.' });
  }
  const code = String(Math.floor(100000 + Math.random() * 900000));
  store.otps.push({
    identifier: user.username.toLowerCase(),
    purpose: 'reset',
    code,
    expiresAt: Date.now() + 10 * 60 * 1000,
  });
  saveStore(store);
  res.json({ sent: true, sandboxOtpPreview: code });
});

app.post('/api/auth/forgot/reset', (req, res) => {
  const username = String(req.body?.username || '').trim();
  const otp = String(req.body?.otp || '').trim();
  const newPassword = String(req.body?.newPassword || '');
  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters.' });
  }
  const user = store.users.find((u) => u.username.toLowerCase() === username.toLowerCase());
  if (!user) return res.status(404).json({ error: 'Account not found.' });

  const idx = store.otps.findIndex(
    (o) => o.identifier === user.username.toLowerCase() && o.purpose === 'reset' && o.code === otp && o.expiresAt > Date.now()
  );
  if (idx < 0) return res.status(400).json({ error: 'Invalid or expired verification code.' });
  store.otps.splice(idx, 1);

  const cred = hashPassword(newPassword);
  user.passwordHash = cred.hash;
  user.passwordSalt = cred.salt;
  const session = issueSession(user, req);
  saveStore(store);
  setSessionCookie(res, req, session.token);
  res.json({ token: session.token, user: toPublicUser(user) });
});

// Me & Logout
app.get('/api/auth/me', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Session expired. Please log in again.' });
  res.json({ token: auth.session.token, user: toPublicUser(auth.user) });
});

app.post('/api/auth/logout', (req, res) => {
  const auth = getAuthSession(req);
  if (auth) {
    store.sessions = store.sessions.filter((s) => s.token !== auth.session.token);
    saveStore(store);
  }
  clearSessionCookie(res, req);
  res.json({ ok: true });
});

// Quick Login QR / Pairing Code
app.post('/api/devices/pairing/create', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const code = String(Math.floor(10000 + Math.random() * 89999)); // 5-digit pairing code
  const expiresAt = Date.now() + 60 * 1000; // 1 minute
  store.pairingCodes.push({ code, userId: auth.user.id, expiresAt, used: false });
  saveStore(store);
  res.json({ code, qrPayload: `NOVA-LOGIN:${code}`, expiresAt });
});

app.post('/api/auth/quick-login/request', (req, res) => {
  const raw = String(req.body?.code || '').trim();
  const code = raw.replace('NOVA-LOGIN:', '').trim();
  const pair = store.pairingCodes.find((p) => p.code === code);
  if (!pair) return res.status(404).json({ error: 'Pairing key not found.' });
  if (pair.used || pair.expiresAt <= Date.now()) {
    return res.status(400).json({ error: 'QR Code & Key expired. Please retry on the signed-in device.' });
  }
  pair.used = true;
  const parsed = parseDeviceFromUA(String(req.headers['user-agent'] || ''));
  const approval: LoginApprovalRequest = {
    id: `apr-${crypto.randomBytes(5).toString('hex')}`,
    userId: pair.userId,
    deviceName: String(req.body?.deviceName || parsed.deviceName),
    browserName: parsed.browserName,
    location: 'Dhaka, Bangladesh',
    status: 'pending',
    createdAt: Date.now(),
  };
  store.loginApprovals.push(approval);
  saveStore(store);
  res.json({ requestId: approval.id, status: 'pending' });
});

app.get('/api/auth/quick-login/status/:id', (req, res) => {
  const approval = store.loginApprovals.find((a) => a.id === req.params.id);
  if (!approval) return res.status(404).json({ error: 'Login request not found.' });
  if (approval.status === 'approved' && approval.token) {
    const user = store.users.find((u) => u.id === approval.userId);
    setSessionCookie(res, req, approval.token);
    return res.json({ status: 'approved', token: approval.token, user: user ? toPublicUser(user) : undefined });
  }
  return res.json({ status: approval.status });
});

app.get('/api/devices', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const sessions: DeviceSession[] = store.sessions
    .filter((s) => s.userId === auth.user.id)
    .map((s) => ({
      id: s.token.slice(0, 14),
      userId: s.userId,
      deviceName: s.deviceName,
      browserName: s.browserName,
      location: s.location,
      createdAt: s.createdAt,
      lastActiveAt: s.lastActiveAt,
      isCurrent: s.token === auth.session.token,
    }));
  const pendingApprovals = store.loginApprovals.filter(
    (a) => a.userId === auth.user.id && a.status === 'pending'
  );
  res.json({ sessions, pendingApprovals });
});

app.post('/api/devices/approvals/:id/respond', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const approve = Boolean(req.body?.approve);
  const approval = store.loginApprovals.find(
    (a) => a.id === req.params.id && a.userId === auth.user.id
  );
  if (!approval) return res.status(404).json({ error: 'Approval request not found.' });
  if (approve) {
    approval.status = 'approved';
    const newSession = issueSession(auth.user, req, approval.deviceName, approval.browserName, approval.location);
    approval.token = newSession.token;
  } else {
    approval.status = 'denied';
  }
  saveStore(store);
  res.json({ status: approval.status });
});

app.post('/api/devices/logout', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const ids: string[] = Array.isArray(req.body?.sessionIds) ? req.body.sessionIds : [];
  store.sessions = store.sessions.filter(
    (s) => !(s.userId === auth.user.id && s.token !== auth.session.token && ids.includes(s.token.slice(0, 14)))
  );
  saveStore(store);
  res.json({ ok: true });
});

// Secret Code reveal (password OR matching Google account verification) & rotation request
app.post('/api/account/reveal-secret', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const provider = auth.user.authProvider || (auth.user.phone === 'Google Verified' ? 'google' : 'password');
  const googleEmail = typeof req.body?.googleEmail === 'string' ? req.body.googleEmail.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (googleEmail || provider === 'google') {
    if (!googleEmail || googleEmail !== auth.user.email.toLowerCase()) {
      return res.status(401).json({ error: 'Verify Failed' });
    }
    return res.json({ secretCode: auth.user.secretCode });
  }

  if (!verifyPassword(password, auth.user.passwordSalt, auth.user.passwordHash)) {
    return res.status(401).json({ error: 'Incorrect account password.' });
  }
  res.json({ secretCode: auth.user.secretCode });
});

app.post('/api/account/request-secret-change', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  if (auth.user.secretRequestPending) {
    return res.status(400).json({ error: 'A secret code change request is already pending.' });
  }
  auth.user.secretRequestPending = true;
  store.secretRequests.push({
    id: `srq-${crypto.randomBytes(5).toString('hex')}`,
    userId: auth.user.id,
    username: auth.user.username,
    oldSecretCode: auth.user.secretCode,
    status: 'pending',
    createdAt: Date.now(),
  });
  saveStore(store);
  res.json({ ok: true, user: toPublicUser(auth.user) });
});

// Profile updates (Name 7-day cooldown, Username 60-day cooldown, Avatar, Password)
app.post('/api/account/update-profile', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : undefined;
  const username = typeof req.body?.username === 'string' ? req.body.username.trim() : undefined;
  const avatar = typeof req.body?.avatar === 'string' ? req.body.avatar : undefined;

  if (avatar !== undefined) {
    auth.user.avatar = avatar.startsWith('data:image/') || avatar.startsWith('/') ? avatar : auth.user.avatar;
  }

  if (name !== undefined && name !== auth.user.name) {
    const sevenDays = 7 * 24 * 60 * 60 * 1000;
    if (auth.user.lastNameChangeAt && Date.now() - auth.user.lastNameChangeAt < sevenDays) {
      const waitDays = Math.ceil((sevenDays - (Date.now() - auth.user.lastNameChangeAt)) / (24 * 60 * 60 * 1000));
      return res.status(400).json({ error: `You can change your name again in ${waitDays} day(s).` });
    }
    if (!name) return res.status(400).json({ error: 'Name cannot be empty.' });
    auth.user.name = name;
    auth.user.lastNameChangeAt = Date.now();
  }

  if (username !== undefined && username !== auth.user.username) {
    const sixtyDays = 60 * 24 * 60 * 60 * 1000;
    if (auth.user.lastUsernameChangeAt && Date.now() - auth.user.lastUsernameChangeAt < sixtyDays) {
      const waitDays = Math.ceil((sixtyDays - (Date.now() - auth.user.lastUsernameChangeAt)) / (24 * 60 * 60 * 1000));
      return res.status(400).json({ error: `You can change your username again in ${waitDays} day(s).` });
    }
    if (store.users.some((u) => u.id !== auth.user.id && u.username.toLowerCase() === username.toLowerCase())) {
      return res.status(409).json({ error: 'Username is already taken.' });
    }
    auth.user.username = username;
    auth.user.lastUsernameChangeAt = Date.now();
    store.projects.forEach((p) => {
      if (p.ownerId === auth.user.id) p.ownerUsername = username;
    });
  }

  saveStore(store);
  res.json({ user: toPublicUser(auth.user) });
});

app.post('/api/account/change-password', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const oldPassword = String(req.body?.oldPassword || '');
  const newPassword = String(req.body?.newPassword || '');
  if (!verifyPassword(oldPassword, auth.user.passwordSalt, auth.user.passwordHash)) {
    return res.status(400).json({ error: 'Old password is incorrect.' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters.' });
  }
  const cred = hashPassword(newPassword);
  auth.user.passwordHash = cred.hash;
  auth.user.passwordSalt = cred.salt;
  saveStore(store);
  res.json({ ok: true });
});

// Security & 2FA
app.post('/api/security/recovery-email/send-otp', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!email.includes('@')) return res.status(400).json({ error: 'Enter a valid email address.' });
  const code = String(Math.floor(100000 + Math.random() * 900000));
  store.otps.push({
    identifier: `${auth.user.id}:${email}`,
    purpose: 'recovery_email',
    code,
    expiresAt: Date.now() + 10 * 60 * 1000,
  });
  saveStore(store);
  res.json({ sent: true, sandboxOtpPreview: code });
});

app.post('/api/security/recovery-email/verify', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const email = String(req.body?.email || '').trim().toLowerCase();
  const otp = String(req.body?.otp || '').trim();
  const idx = store.otps.findIndex(
    (o) => o.identifier === `${auth.user.id}:${email}` && o.purpose === 'recovery_email' && o.code === otp && o.expiresAt > Date.now()
  );
  if (idx < 0) return res.status(400).json({ error: 'Invalid or expired OTP code.' });
  store.otps.splice(idx, 1);
  auth.user.security.recoveryEmail = email;
  auth.user.security.recoveryEmailVerified = true;
  saveStore(store);
  res.json({ user: toPublicUser(auth.user) });
});

// Real 2-Step Authenticator App Setup (QR + Manual Setup Key + TOTP Verification)
app.post('/api/security/authenticator/setup', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const secret = generateBase32Secret(16);
  auth.user.security.authenticatorSecret = secret;
  saveStore(store);
  const issuer = encodeURIComponent('NoVa.Exe');
  const label = encodeURIComponent(`NoVa.Exe:${auth.user.username}`);
  const otpauthUrl = `otpauth://totp/${label}?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`;
  res.json({ secret, otpauthUrl });
});

app.post('/api/security/authenticator/verify', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const code = String(req.body?.code || '').trim().replace(/\s+/g, '');
  if (!verifyTotpCode(auth.user.security.authenticatorSecret, code)) {
    return res.status(400).json({ error: 'Authenticator Setup Failed. Try Again.' });
  }
  auth.user.security.authenticatorEnabled = true;
  saveStore(store);
  res.json({ ok: true, user: toPublicUser(auth.user) });
});

app.post('/api/security/question', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const question = String(req.body?.question || '').trim();
  const answer = String(req.body?.answer || '').trim().toLowerCase();
  if (!question || !answer) return res.status(400).json({ error: 'Question and answer are required.' });
  const cred = hashPassword(answer);
  auth.user.security.securityQuestion = question;
  auth.user.security.securityAnswerHash = cred.hash;
  auth.user.security.securityAnswerSalt = cred.salt;
  saveStore(store);
  res.json({ user: toPublicUser(auth.user) });
});

app.post('/api/security/backup-codes', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const codes = Array.from({ length: 6 }, () => `${randomAlphaNum(4)}-${randomAlphaNum(4)}`);
  auth.user.security.backupCodes = codes;
  saveStore(store);
  res.json({ codes, user: toPublicUser(auth.user) });
});

app.post('/api/security/passkey', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  auth.user.security.passkeyEnabled = Boolean(req.body?.enabled);
  saveStore(store);
  res.json({ user: toPublicUser(auth.user) });
});

app.post('/api/security/remove-method', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const method = String(req.body?.method || '');
  if (method === 'recoveryEmail') {
    auth.user.security.recoveryEmail = null;
    auth.user.security.recoveryEmailVerified = false;
    auth.user.twoFactorEnabled = false;
  } else if (method === 'authenticator') {
    auth.user.security.authenticatorEnabled = false;
    auth.user.security.authenticatorSecret = null;
    auth.user.twoFactorEnabled = false;
  } else if (method === 'question') {
    auth.user.security.securityQuestion = null;
    auth.user.security.securityAnswerHash = null;
    auth.user.security.securityAnswerSalt = null;
  } else if (method === 'backupCodes') {
    auth.user.security.backupCodes = [];
  } else if (method === 'passkey') {
    auth.user.security.passkeyEnabled = false;
  }
  saveStore(store);
  res.json({ user: toPublicUser(auth.user) });
});

app.post('/api/security/toggle-2fa', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const enable = Boolean(req.body?.enable);
  if (enable) {
    if (!auth.user.security.authenticatorEnabled || !auth.user.security.recoveryEmailVerified) {
      return res.status(400).json({
        error: 'You must configure both Authenticator App and a verified Recovery Email before enabling 2-Step Verification.',
      });
    }
  }
  auth.user.twoFactorEnabled = enable;
  saveStore(store);
  res.json({ user: toPublicUser(auth.user) });
});

// Projects CRUD & Lifecycle
app.get('/api/projects', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const projects = store.projects.filter((p) => p.ownerId === auth.user.id);
  projects.forEach((p) => normalizeProjectRollover(p, auth.user));
  saveStore(store);
  res.json({
    projects,
    projectLimit: auth.user.projectLimit,
    dailyKeyLimit: auth.user.dailyKeyLimit,
    ownerSecretCode: auth.user.secretCode,
  });
});

app.post('/api/projects', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const currentCount = store.projects.filter((p) => p.ownerId === auth.user.id).length;
  if (currentCount >= auth.user.projectLimit && auth.user.role !== 'admin') {
    return res.status(400).json({
      error: `Project limit reached (${auth.user.projectLimit} max). Upgrade your Project Limit in Settings.`,
    });
  }
  const name = String(req.body?.name || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
  const startupCode = String(req.body?.startupCode || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  const creationTime: CreationTimeOption = req.body?.creationTime === '12 Hour' ? '12 Hour' : 'Any Time';
  const loadSpeed: LoadSpeedOption =
    req.body?.loadSpeed === 'Fast [NVA1.0]' || req.body?.loadSpeed === 'High' ? req.body.loadSpeed : 'Low';
  const expireOption: KeyExpireOption = req.body?.expireOption || '24 Hour';

  if (!name || !startupCode) {
    return res.status(400).json({ error: 'Project Name and Key Startup Code are required.' });
  }
  const isProTier = auth.user.role === 'admin' || (loadSpeed === 'Fast [NVA1.0]' && auth.user.planName !== 'Free Plan');
  const project: ProjectRecord = {
    id: `prj-${crypto.randomBytes(5).toString('hex')}`,
    ownerId: auth.user.id,
    ownerUsername: auth.user.username,
    ownerSecretCode: auth.user.secretCode,
    name,
    startupCode,
    creationTime,
    loadSpeed,
    expireOption,
    tier: isProTier ? 'pro' : 'standard',
    status: 'active',
    frozenUntil: null,
    stoppedAt: null,
    stopEscalationAcknowledged: false,
    stopExtendedDays: 0,
    deactivatedAt: null,
    dailyLimit: auth.user.dailyKeyLimit,
    rolloverBonus: 0,
    usedToday: 0,
    totalCreatedKeys: 0,
    lastResetDate: todayKey(),
    createdAt: Date.now(),
    keys: [],
  };
  store.projects.push(project);
  saveStore(store);
  res.json({ project });
});

app.post('/api/projects/:id/freeze', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const project = store.projects.find((p) => p.id === req.params.id && p.ownerId === auth.user.id);
  if (!project) return res.status(404).json({ error: 'Project not found.' });
  const minutes = Math.min(15 * 60, Math.max(1, Number(req.body?.minutes || 60)));
  project.status = 'frozen';
  project.frozenUntil = Date.now() + minutes * 60 * 1000;
  saveStore(store);
  res.json({
    project,
    toast: `KEY GENERATION WAS PAUSED Until ${formatCountdownShort(minutes * 60 * 1000)}`,
  });
});

app.post('/api/projects/:id/stop', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const project = store.projects.find((p) => p.id === req.params.id && p.ownerId === auth.user.id);
  if (!project) return res.status(404).json({ error: 'Project not found.' });
  project.status = 'stopped';
  project.frozenUntil = null;
  project.stoppedAt = project.stoppedAt || Date.now();
  project.stopExtendedDays = Math.max(project.stopExtendedDays, Number(req.body?.simulateDays ?? 0));
  saveStore(store);
  res.json({
    project,
    toast: 'THE KEY GENERATION WAS STOPPED FOR ISSUE',
  });
});

app.post('/api/projects/:id/start', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const project = store.projects.find((p) => p.id === req.params.id && p.ownerId === auth.user.id);
  if (!project) return res.status(404).json({ error: 'Project not found.' });
  if (project.status === 'banned') {
    return res.status(403).json({ error: 'This project is banned by Admin.' });
  }
  if (project.status === 'deactivated') {
    return res.status(400).json({ error: 'This project is deactivated. Reactivate it with NoVa Coins.' });
  }
  project.status = 'active';
  project.frozenUntil = null;
  project.stoppedAt = null;
  project.stopExtendedDays = 0;
  project.stopEscalationAcknowledged = false;
  saveStore(store);
  res.json({ project });
});

app.post('/api/projects/:id/stop-ack', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const project = store.projects.find((p) => p.id === req.params.id && p.ownerId === auth.user.id);
  if (!project) return res.status(404).json({ error: 'Project not found.' });
  project.stopEscalationAcknowledged = true;
  if (typeof req.body?.setDays === 'number') {
    project.stopExtendedDays = req.body.setDays;
    if (project.stopExtendedDays >= 7) {
      project.status = 'deactivated';
      project.deactivatedAt = Date.now();
    }
  }
  saveStore(store);
  res.json({ project });
});

app.post('/api/projects/:id/reactivate', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const project = store.projects.find((p) => p.id === req.params.id && p.ownerId === auth.user.id);
  if (!project) return res.status(404).json({ error: 'Project not found.' });
  const extraDays = Math.max(1, project.stopExtendedDays - 6);
  const cost = extraDays * 30;
  if (auth.user.coins < cost) {
    return res.status(400).json({ error: `Not enough NoVa Coins. Need ${cost} Coins to reactivate.` });
  }
  auth.user.coins -= cost;
  project.status = 'active';
  project.stoppedAt = null;
  project.stopExtendedDays = 0;
  project.deactivatedAt = null;
  project.stopEscalationAcknowledged = false;
  saveStore(store);
  res.json({ project, user: toPublicUser(auth.user), cost });
});

app.delete('/api/projects/:id', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const idx = store.projects.findIndex(
    (p) => p.id === req.params.id && (p.ownerId === auth.user.id || auth.user.role === 'admin')
  );
  if (idx < 0) return res.status(404).json({ error: 'Project not found.' });
  store.projects.splice(idx, 1);
  saveStore(store);
  res.json({ ok: true });
});

// REAL KEY GENERATION & VERIFICATION PUBLIC API ENDPOINTS
function handleGetKey(req: express.Request, res: express.Response, requirePro = false) {
  const { secretCode, projectName } = req.params;
  const project = store.projects.find(
    (p) =>
      p.ownerSecretCode === secretCode &&
      p.name.toLowerCase() === projectName.toLowerCase()
  );
  if (!project) {
    return res.status(404).json({ ok: false, error: 'Project or secret code not found.' });
  }
  const owner = store.users.find((u) => u.id === project.ownerId);
  normalizeProjectRollover(project, owner);

  if (requirePro && project.tier !== 'pro') {
    return res.status(403).json({ ok: false, error: 'Pro endpoint requires Fast/Admin project tier.' });
  }
  if (project.status === 'banned') {
    return res.status(403).json({ ok: false, toast: 'THIS PROJECT IS BANNED BY ADMIN.' });
  }
  if (project.status === 'deactivated') {
    return res.status(403).json({ ok: false, toast: 'PROJECT DEACTIVATED. REACTIVATE WITH NOVA COINS.' });
  }
  if (project.status === 'frozen' && project.frozenUntil && project.frozenUntil > Date.now()) {
    const countdown = formatCountdownShort(project.frozenUntil - Date.now());
    return res.status(423).json({
      ok: false,
      status: 'frozen',
      frozenUntil: project.frozenUntil,
      countdown,
      toast: `KEY GENERATION WAS PAUSED Until ${countdown}`,
    });
  }
  if (project.status === 'stopped') {
    return res.status(423).json({
      ok: false,
      status: 'stopped',
      toast: 'THE KEY GENERATION WAS STOPPED FOR ISSUE',
    });
  }
  const totalAvailable = project.dailyLimit + project.rolloverBonus;
  if (project.usedToday >= totalAvailable) {
    return res.status(429).json({
      ok: false,
      status: 'limit_reached',
      toast: "LIMIT REACHED. CAN'T GENERATE KEY. CONTACT YOUR ADMIN TO SOLVE THIS.",
    });
  }

  const keyStr = generateUniqueKey(project);
  const now = Date.now();
  const expiresAt = now + expireDurationMs(project.expireOption);
  const rec: GeneratedKeyRecord = {
    id: `key-${crypto.randomBytes(4).toString('hex')}`,
    key: keyStr,
    createdAt: now,
    expiresAt,
    expireLabel: project.expireOption,
    used: false,
  };
  project.keys.unshift(rec);
  if (project.keys.length > 500) project.keys.pop();
  project.usedToday += 1;
  project.totalCreatedKeys += 1;
  saveStore(store);

  return res.json({
    ok: true,
    project: project.name,
    key: keyStr,
    package: project.expireOption,
    createdAt: now,
    expiresAt,
    usage: `${project.usedToday} / ${totalAvailable}`,
  });
}

function handleVerifyKey(req: express.Request, res: express.Response) {
  const { secretCode } = req.params;
  const keyInput = String(req.query.key || req.body?.key || '').trim().toUpperCase();
  const isLiveCheck = String(req.query.liveCheck || '') === '1';
  if (!keyInput) {
    return res.status(400).json({ ok: false, status: 'not_found', toast: 'Please enter a valid key.' });
  }
  const userProjects = store.projects.filter((p) => p.ownerSecretCode === secretCode);
  if (userProjects.length === 0) {
    return res.status(404).json({ ok: false, status: 'not_found', toast: 'Project deleted or invalid secret code. Key login blocked.' });
  }
  for (const project of userProjects) {
    const found = project.keys.find((k) => k.key.toUpperCase() === keyInput);
    if (found) {
      const owner = store.users.find((u) => u.id === project.ownerId);
      normalizeProjectRollover(project, owner);

      if (project.status === 'banned') {
        return res.status(403).json({
          ok: false,
          status: 'banned',
          project: project.name,
          toast: 'THIS PROJECT IS BANNED BY ADMIN. Login blocked.',
        });
      }
      if (project.status === 'deactivated') {
        return res.status(403).json({
          ok: false,
          status: 'deactivated',
          project: project.name,
          toast: 'PROJECT DEACTIVATED. Key login disabled.',
        });
      }
      if (project.status === 'frozen' && project.frozenUntil && project.frozenUntil > Date.now()) {
        const countdown = formatCountdownShort(project.frozenUntil - Date.now());
        return res.status(423).json({
          ok: false,
          status: 'frozen',
          project: project.name,
          frozenUntil: project.frozenUntil,
          countdown,
          toast: `KEY IS FROZEN / PAUSED Until ${countdown}. Login blocked.`,
        });
      }
      if (project.status === 'stopped') {
        return res.status(423).json({
          ok: false,
          status: 'stopped',
          project: project.name,
          toast: 'THE KEY WAS STOPPED FOR ISSUE. Login blocked.',
        });
      }
      if (found.expiresAt <= Date.now()) {
        return res.status(410).json({
          ok: false,
          status: 'expired',
          project: project.name,
          toast: 'THE KEY WAS EXPIRED! PLEASE TRY AGAIN WITH A VALID KEY.',
        });
      }
      if (!isLiveCheck) {
        found.used = true;
        found.usedAt = Date.now();
        saveStore(store);
      }
      return res.json({
        ok: true,
        status: 'valid',
        project: project.name,
        key: found.key,
        package: found.expireLabel,
        expiresAt: found.expiresAt,
        remainingMs: found.expiresAt - Date.now(),
        toast: `SUCCESSFULLY LOGIN — VALID FOR ${found.expireLabel}`,
      });
    }
  }
  return res.status(404).json({ ok: false, status: 'not_found', toast: 'Key deleted or does not exist! Login blocked.' });
}

app.get('/api/v1/:secretCode/:projectName/getkey', (req, res) => handleGetKey(req, res, false));
app.post('/api/v1/:secretCode/:projectName/getkey', (req, res) => handleGetKey(req, res, false));
app.get('/api/v1/:secretCode/:projectName/getkeypro', (req, res) => handleGetKey(req, res, true));
app.post('/api/v1/:secretCode/:projectName/getkeypro', (req, res) => handleGetKey(req, res, true));
app.get('/api/v1/:secretCode/verify', handleVerifyKey);
app.post('/api/v1/:secretCode/verify', handleVerifyKey);
app.get('/api/v1/:secretCode/verify-fast', handleVerifyKey);
app.post('/api/v1/:secretCode/verify-fast', handleVerifyKey);

// Simulate expiring a key for developer testing
app.post('/api/projects/:id/keys/:keyId/expire-now', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const project = store.projects.find((p) => p.id === req.params.id && p.ownerId === auth.user.id);
  if (!project) return res.status(404).json({ error: 'Project not found.' });
  const k = project.keys.find((x) => x.id === req.params.keyId);
  if (k) {
    k.expiresAt = Date.now() - 1000;
    saveStore(store);
  }
  res.json({ ok: true });
});

// Storefront, Packages & Redeem Codes
app.get('/api/store/packages', (_req, res) => {
  res.json({ packages: store.packages.filter((p) => p.active) });
});

app.post('/api/store/buy', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const packageId = String(req.body?.packageId || '');
  const pkg = store.packages.find((p) => p.id === packageId && p.active);
  if (!pkg) return res.status(404).json({ error: 'Package not found.' });
  if (pkg.currency === 'TK') {
    return res.status(400).json({ error: 'Coin packs are purchased via Redeem Code verification.' });
  }
  const effectivePrice = pkg.discountActive && typeof pkg.discountPrice === 'number' ? pkg.discountPrice : pkg.price;

  if (pkg.id === 'badge-trial' && auth.user.blueBadgeTrialUsed) {
    return res.status(400).json({ error: 'Free 3-day trial has already been used on this account.' });
  }
  if (auth.user.coins < effectivePrice) {
    return res.status(400).json({ error: `Insufficient NoVa Coins. Need ${effectivePrice} Coins.` });
  }
  auth.user.coins -= effectivePrice;

  if (pkg.category === 'blue_badge') {
    auth.user.blueBadge = true;
    auth.user.blueBadgeExpiresAt = pkg.durationDays ? Date.now() + pkg.durationDays * 86400000 : null;
    if (pkg.price === 0) auth.user.blueBadgeTrialUsed = true;
    if (pkg.price === 30) auth.user.coins += 2; // 5% cashback reward
    if (pkg.price === 60) auth.user.coins += 6; // 10% cashback reward
  } else if (pkg.category === 'premium') {
    auth.user.dailyKeyLimit = pkg.amount;
    auth.user.planName = pkg.title;
    auth.user.planExpiresAt = pkg.durationDays ? Date.now() + pkg.durationDays * 86400000 : null;
    store.projects.forEach((p) => {
      if (p.ownerId === auth.user.id) p.dailyLimit = auth.user.dailyKeyLimit;
    });
  } else if (pkg.category === 'project_limit') {
    auth.user.projectLimit = Math.max(auth.user.projectLimit, pkg.amount);
  }
  saveStore(store);
  res.json({ user: toPublicUser(auth.user), message: `Successfully activated ${pkg.title}!` });
});

app.post('/api/store/redeem', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const code = String(req.body?.code || '').trim().toUpperCase();
  const rdm = store.redeemCodes.find((r) => r.code.toUpperCase() === code);
  if (!rdm) return res.status(404).json({ error: 'Invalid redeem code.' });
  if (rdm.redeemed) return res.status(400).json({ error: 'This redeem code has already been redeemed.' });

  const pkg = store.packages.find((p) => p.id === rdm.packageId);
  if (!pkg) return res.status(404).json({ error: 'Linked package no longer exists.' });

  rdm.redeemed = true;
  rdm.redeemedBy = auth.user.username;
  rdm.redeemedAt = Date.now();

  let grantedText = pkg.title;
  if (pkg.category === 'coins') {
    auth.user.coins += pkg.amount;
    grantedText = `${pkg.amount} NoVa Coins`;
  } else if (pkg.category === 'blue_badge') {
    auth.user.blueBadge = true;
    auth.user.blueBadgeExpiresAt = pkg.durationDays ? Date.now() + pkg.durationDays * 86400000 : null;
  } else if (pkg.category === 'premium') {
    auth.user.dailyKeyLimit = pkg.amount;
    auth.user.planName = pkg.title;
    auth.user.planExpiresAt = pkg.durationDays ? Date.now() + pkg.durationDays * 86400000 : null;
    store.projects.forEach((p) => {
      if (p.ownerId === auth.user.id) p.dailyLimit = auth.user.dailyKeyLimit;
    });
  } else if (pkg.category === 'project_limit') {
    auth.user.projectLimit = Math.max(auth.user.projectLimit, pkg.amount);
  }
  saveStore(store);
  res.json({
    ok: true,
    user: toPublicUser(auth.user),
    grantedText,
    amount: pkg.amount,
    category: pkg.category,
  });
});

// Inbox / Messaging
app.get('/api/inbox/search', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const q = String(req.query.q || '').trim().toLowerCase();
  const results = store.users
    .filter((u) => u.id !== auth.user.id && (!q || u.username.toLowerCase().includes(q) || u.name.toLowerCase().includes(q)))
    .slice(0, 20)
    .map((u) => ({
      id: u.id,
      username: u.username,
      name: u.name,
      avatar: u.avatar,
      role: u.role,
      blueBadge: u.blueBadge,
      isPinnedSupport: u.username.toLowerCase() === store.pinnedSupportUsername.toLowerCase() || u.isPinnedSupport,
      supportSpecialty: u.supportSpecialty,
    }));
  res.json({ users: results });
});

app.get('/api/inbox/conversations', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const myId = auth.user.id;
  const peers = new Set<string>();

  // Always include pinned support account at top
  const pinnedUser = store.users.find(
    (u) => u.username.toLowerCase() === store.pinnedSupportUsername.toLowerCase()
  );
  if (pinnedUser && pinnedUser.id !== myId) {
    peers.add(pinnedUser.id);
  }
  // Support employees see all users who messaged any support account
  store.messages.forEach((m) => {
    if (m.senderId === myId) peers.add(m.receiverId);
    if (m.receiverId === myId) peers.add(m.senderId);
    if (auth.user.role === 'employee' && pinnedUser && m.receiverId === pinnedUser.id) {
      peers.add(m.senderId);
    }
  });

  const list = Array.from(peers)
    .filter((pid) => !auth.user.blockedUserIds.includes(pid) && !auth.user.rejectedUserIds.includes(pid))
    .map((pid) => {
      const peerUser = store.users.find((u) => u.id === pid);
      if (!peerUser) return null;
      const convoMsgs = store.messages.filter(
        (m) =>
          (m.senderId === myId && m.receiverId === pid) ||
          (m.senderId === pid && m.receiverId === myId)
      );
      const lastMessage = convoMsgs[convoMsgs.length - 1] || null;
      const isSupportPeer =
        peerUser.username.toLowerCase() === store.pinnedSupportUsername.toLowerCase() ||
        peerUser.role === 'employee' ||
        peerUser.role === 'admin' ||
        auth.user.role === 'employee' ||
        auth.user.role === 'admin';
      const rel = store.chatRelations.find((r) => r.key === relationKey(myId, pid));
      const accepted = isSupportPeer || !rel ? (isSupportPeer ? true : false) : rel.accepted;
      const isRequest =
        !isSupportPeer &&
        rel !== undefined &&
        !rel.accepted &&
        rel.recipientId === myId;
      const unreadCount = convoMsgs.filter((m) => m.receiverId === myId && !m.read).length;

      return {
        peer: {
          id: peerUser.id,
          username: peerUser.username,
          name: peerUser.name,
          avatar: peerUser.avatar,
          role: peerUser.role,
          blueBadge: peerUser.blueBadge,
          isPinnedSupport:
            peerUser.username.toLowerCase() === store.pinnedSupportUsername.toLowerCase() ||
            peerUser.isPinnedSupport,
          supportSpecialty: peerUser.supportSpecialty,
        },
        lastMessage,
        unreadCount,
        isRequest,
        sentCountByPeer: rel ? rel.sentByInitiator : convoMsgs.filter((m) => m.senderId === pid).length,
        accepted,
      };
    })
    .filter(Boolean)
    .sort((a, b) => {
      if (a!.peer.isPinnedSupport !== b!.peer.isPinnedSupport) return a!.peer.isPinnedSupport ? -1 : 1;
      const ta = a!.lastMessage?.createdAt || 0;
      const tb = b!.lastMessage?.createdAt || 0;
      return tb - ta;
    });

  res.json({ conversations: list });
});

app.get('/api/inbox/messages/:peerId', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const peerId = req.params.peerId;
  const msgs = store.messages.filter(
    (m) =>
      (m.senderId === auth.user.id && m.receiverId === peerId) ||
      (m.senderId === peerId && m.receiverId === auth.user.id)
  );
  msgs.forEach((m) => {
    if (m.receiverId === auth.user.id) m.read = true;
  });
  const rel = store.chatRelations.find((r) => r.key === relationKey(auth.user.id, peerId));
  const peer = store.users.find((u) => u.id === peerId);
  const isSupport =
    peer?.username.toLowerCase() === store.pinnedSupportUsername.toLowerCase() ||
    peer?.role === 'employee' ||
    peer?.role === 'admin' ||
    auth.user.role === 'employee' ||
    auth.user.role === 'admin';
  saveStore(store);
  res.json({
    messages: msgs,
    relation: rel || null,
    isSupport,
    limitReached: !isSupport && rel && !rel.accepted && rel.initiatorId === auth.user.id && rel.sentByInitiator >= 7,
  });
});

app.post('/api/inbox/send', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const receiverId = String(req.body?.receiverId || '');
  const text = String(req.body?.text || '').trim();
  const attachment = req.body?.attachment;
  if (!receiverId || (!text && !attachment)) {
    return res.status(400).json({ error: 'Message content is required.' });
  }
  if (attachment && Number(attachment.size || 0) > 40 * 1024 * 1024) {
    return res.status(400).json({ error: 'Maximum document size is 40 MB.' });
  }
  const peer = store.users.find((u) => u.id === receiverId);
  if (!peer) return res.status(404).json({ error: 'Recipient not found.' });
  if (peer.blockedUserIds.includes(auth.user.id)) {
    return res.status(403).json({ error: 'You cannot send messages to this user.' });
  }

  const isSupport =
    peer.username.toLowerCase() === store.pinnedSupportUsername.toLowerCase() ||
    peer.role === 'employee' ||
    peer.role === 'admin' ||
    auth.user.role === 'employee' ||
    auth.user.role === 'admin';

  const rKey = relationKey(auth.user.id, receiverId);
  let rel = store.chatRelations.find((r) => r.key === rKey);
  if (!rel) {
    rel = {
      key: rKey,
      initiatorId: auth.user.id,
      recipientId: receiverId,
      accepted: isSupport,
      sentByInitiator: 0,
    };
    store.chatRelations.push(rel);
  }
  if (!isSupport && !rel.accepted && rel.initiatorId === auth.user.id) {
    if (rel.sentByInitiator >= 7) {
      return res.status(429).json({
        error: 'Request Sent. Please Wait for Accept to Continue Chat.',
        limitReached: true,
      });
    }
    rel.sentByInitiator += 1;
  }

  const msg: ChatMessage = {
    id: `msg-${crypto.randomBytes(5).toString('hex')}`,
    senderId: auth.user.id,
    receiverId,
    text,
    attachment: attachment
      ? {
          name: String(attachment.name || 'file'),
          type: String(attachment.type || 'application/octet-stream'),
          size: Number(attachment.size || 0),
          dataUrl: typeof attachment.dataUrl === 'string' && (attachment.dataUrl.startsWith('data:') ? attachment.dataUrl : undefined) || undefined,
        }
      : undefined,
    createdAt: Date.now(),
    read: false,
  };
  store.messages.push(msg);
  saveStore(store);
  res.json({ message: msg, relation: rel });
});

app.post('/api/inbox/request/:peerId/respond', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const peerId = req.params.peerId;
  const accept = Boolean(req.body?.accept);
  const rel = store.chatRelations.find((r) => r.key === relationKey(auth.user.id, peerId));
  if (!rel) return res.status(404).json({ error: 'Request not found.' });
  if (accept) {
    rel.accepted = true;
    auth.user.rejectedUserIds = auth.user.rejectedUserIds.filter((id) => id !== peerId);
  } else {
    if (!auth.user.rejectedUserIds.includes(peerId)) auth.user.rejectedUserIds.push(peerId);
  }
  saveStore(store);
  res.json({ ok: true, user: toPublicUser(auth.user) });
});

app.post('/api/inbox/user/:peerId/block', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const peerId = req.params.peerId;
  const unblock = Boolean(req.body?.unblock);
  if (unblock) {
    auth.user.blockedUserIds = auth.user.blockedUserIds.filter((id) => id !== peerId);
  } else if (!auth.user.blockedUserIds.includes(peerId)) {
    auth.user.blockedUserIds.push(peerId);
  }
  saveStore(store);
  res.json({ user: toPublicUser(auth.user) });
});

app.post('/api/inbox/user/:peerId/unreject', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  auth.user.rejectedUserIds = auth.user.rejectedUserIds.filter((id) => id !== req.params.peerId);
  saveStore(store);
  res.json({ user: toPublicUser(auth.user) });
});

app.delete('/api/inbox/conversation/:peerId', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const peerId = req.params.peerId;
  store.messages = store.messages.filter(
    (m) =>
      !(
        (m.senderId === auth.user.id && m.receiverId === peerId) ||
        (m.senderId === peerId && m.receiverId === auth.user.id)
      )
  );
  saveStore(store);
  res.json({ ok: true });
});

app.get('/api/inbox/lists', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const blocked = store.users
    .filter((u) => auth.user.blockedUserIds.includes(u.id))
    .map((u) => ({ id: u.id, username: u.username, name: u.name }));
  const rejected = store.users
    .filter((u) => auth.user.rejectedUserIds.includes(u.id))
    .map((u) => ({ id: u.id, username: u.username, name: u.name }));
  res.json({ blocked, rejected });
});

// Reports (User + Support Employees + Admin)
app.get('/api/reports/mine', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const mine = store.reports.filter((r) => r.reporterId === auth.user.id);
  const supportAccounts = store.users
    .filter(
      (u) =>
        u.role === 'employee' ||
        u.username.toLowerCase() === store.pinnedSupportUsername.toLowerCase()
    )
    .map((u) => ({
      id: u.id,
      username: u.username,
      name: u.name,
      avatar: u.avatar,
      supportSpecialty: u.supportSpecialty || 'All Problem Support',
    }));
  res.json({ reports: mine, supportAccounts });
});

app.post('/api/reports', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const subject = String(req.body?.subject || '').trim() || 'General Support Report';
  const message = String(req.body?.message || '').trim();
  if (!message) return res.status(400).json({ error: 'Please describe your issue.' });
  const report: SupportReport = {
    id: `rpt-${crypto.randomBytes(5).toString('hex')}`,
    reporterId: auth.user.id,
    reporterUsername: auth.user.username,
    targetSupportUsername: String(req.body?.targetSupportUsername || store.pinnedSupportUsername),
    reportedUserId: req.body?.reportedUserId,
    reportedUsername: req.body?.reportedUsername,
    subject,
    message,
    status: 'Pending',
    createdAt: Date.now(),
  };
  store.reports.unshift(report);
  saveStore(store);
  res.json({ report });
});

// Employee & Admin Report Manage
app.get('/api/staff/reports', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth || (auth.user.role !== 'admin' && auth.user.role !== 'employee')) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  res.json({ reports: store.reports });
});

app.post('/api/staff/reports/:id/reply', (req, res) => {
  const auth = getAuthSession(req);
  if (!auth || (auth.user.role !== 'admin' && auth.user.role !== 'employee')) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  const report = store.reports.find((r) => r.id === req.params.id);
  if (!report) return res.status(404).json({ error: 'Report not found.' });
  const reply = String(req.body?.reply || '').trim();
  if (!reply) return res.status(400).json({ error: 'Reply text is required.' });
  report.reply = reply;
  report.repliedBy = auth.user.username;
  report.repliedAt = Date.now();
  report.status = 'Report Checked & Solved';
  saveStore(store);
  res.json({ report });
});

// ADMIN ROUTES
function requireAdmin(req: express.Request, res: express.Response): { session: StoredSession; user: StoredUser } | null {
  const auth = getAuthSession(req);
  if (!auth || auth.user.role !== 'admin') {
    res.status(403).json({ error: 'Admin access required.' });
    return null;
  }
  return auth;
}

app.get('/api/admin/overview', (req, res) => {
  if (!requireAdmin(req, res)) return;
  const cfgs = ensurePublishConfigs(store);
  res.json({
    headline: store.headline,
    pinnedSupportUsername: store.pinnedSupportUsername,
    maintenanceMode: Boolean(store.maintenanceMode),
    maintenanceMessage: store.maintenanceMessage || '',
    stats: {
      totalUsers: store.users.filter((u) => u.role === 'user').length,
      totalEmployees: store.users.filter((u) => u.role === 'employee').length,
      totalProjects: store.projects.length,
      totalGeneratedKeys: store.projects.reduce((s, p) => s + p.totalCreatedKeys, 0),
      pendingSecretRequests: store.secretRequests.filter((r) => r.status === 'pending').length,
      pendingReports: store.reports.filter((r) => r.status === 'Pending').length,
      pausedOrStoppedProjects: store.projects.filter((p) => p.status === 'frozen' || p.status === 'stopped' || p.status === 'deactivated').length,
      bannedProjects: store.projects.filter((p) => p.status === 'banned').length,
      unusedPaidNvreKeys: store.nvreKeys.filter((k) => k.paid && !k.used).length,
      publishConfigured: cfgs.filter((c) => c.value && c.value.trim().length > 0).length,
      publishTotal: cfgs.length,
    },
    users: store.users.map(toAdminUserView),
    projects: store.projects,
    packages: store.packages,
    redeemCodes: store.redeemCodes,
    nvreKeys: store.nvreKeys,
    nvrePurchaseCodes: store.nvrePurchaseCodes || [],
    secretRequests: store.secretRequests,
    reports: store.reports,
  });
});

// Admin Publish Management (Google SEO, AI API keys, OAuth, Payments, Custom Configs)
app.get('/api/admin/publish-config', (req, res) => {
  if (!requireAdmin(req, res)) return;
  const cfgs = ensurePublishConfigs(store);
  res.json({
    items: cfgs.map(toAdminPublishConfigView),
    configuredCount: cfgs.filter((c) => c.value && c.value.trim().length > 0).length,
    totalCount: cfgs.length,
    maintenanceMode: Boolean(store.maintenanceMode),
    maintenanceMessage: store.maintenanceMessage || '',
  });
});

app.post('/api/admin/publish-config', (req, res) => {
  if (!requireAdmin(req, res)) return;
  const cfgs = ensurePublishConfigs(store);
  const title = String(req.body?.title || '').trim();
  const description = String(req.body?.description || '').trim();
  const placeholder = String(req.body?.placeholder || 'Enter value here...').trim();
  const value = String(req.body?.value || '').trim();
  const isSecret = Boolean(req.body?.isSecret);
  const allowedCats: PublishConfigCategory[] = ['google_seo', 'ai_api', 'auth_oauth', 'payments', 'domain_hosting', 'custom'];
  const rawCat = String(req.body?.category || 'custom') as PublishConfigCategory;
  const category: PublishConfigCategory = allowedCats.includes(rawCat) ? rawCat : 'custom';

  if (!title) {
    return res.status(400).json({ error: 'Please enter a title/name for this setting.' });
  }
  const slugBase = title.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 32) || 'custom_key';
  const key = cfgs.some((c) => c.key === slugBase) ? `${slugBase}_${crypto.randomBytes(2).toString('hex')}` : slugBase;
  const item: PublishConfigItem = {
    id: `pub-${crypto.randomBytes(5).toString('hex')}`,
    key,
    title,
    description: description || 'Custom website publishing or API configuration item.',
    placeholder,
    category,
    value,
    isSecret,
    isPublicSeo: false,
    isCustom: true,
    updatedAt: value ? Date.now() : null,
  };
  cfgs.push(item);
  saveStore(store);
  res.json({ item: toAdminPublishConfigView(item) });
});

app.put('/api/admin/publish-config/:id', (req, res) => {
  if (!requireAdmin(req, res)) return;
  const cfgs = ensurePublishConfigs(store);
  const item = cfgs.find((c) => c.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Configuration item not found.' });

  if (typeof req.body?.value === 'string') {
    const nextVal = req.body.value.trim();
    // Avoid accidentally overwriting a secret with its masked preview
    if (!(item.isSecret && nextVal.startsWith('••••'))) {
      item.value = nextVal;
      item.updatedAt = Date.now();
    }
  }
  if (item.isCustom) {
    if (typeof req.body?.title === 'string' && req.body.title.trim()) item.title = req.body.title.trim();
    if (typeof req.body?.description === 'string') item.description = req.body.description.trim();
    if (typeof req.body?.isSecret === 'boolean') item.isSecret = req.body.isSecret;
  }
  saveStore(store);
  res.json({ item: toAdminPublishConfigView(item) });
});

app.post('/api/admin/publish-config/:id/reveal', (req, res) => {
  if (!requireAdmin(req, res)) return;
  const cfgs = ensurePublishConfigs(store);
  const item = cfgs.find((c) => c.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Configuration item not found.' });
  res.json({ value: item.value });
});

app.delete('/api/admin/publish-config/:id', (req, res) => {
  if (!requireAdmin(req, res)) return;
  const cfgs = ensurePublishConfigs(store);
  const idx = cfgs.findIndex((c) => c.id === req.params.id);
  if (idx < 0) return res.status(404).json({ error: 'Configuration item not found.' });
  if (!cfgs[idx].isCustom) {
    return res.status(400).json({ error: 'Built-in launch fields cannot be deleted; clear their value instead.' });
  }
  cfgs.splice(idx, 1);
  saveStore(store);
  res.json({ ok: true });
});

app.post('/api/admin/maintenance', (req, res) => {
  if (!requireAdmin(req, res)) return;
  store.maintenanceMode = Boolean(req.body?.enabled);
  if (typeof req.body?.message === 'string') {
    store.maintenanceMessage = req.body.message.trim() || 'Scheduled maintenance is in progress. Please check back shortly.';
  }
  saveStore(store);
  res.json({ maintenanceMode: store.maintenanceMode, maintenanceMessage: store.maintenanceMessage });
});

app.post('/api/admin/broadcast-notice', (req, res) => {
  const auth = requireAdmin(req, res);
  if (!auth) return;
  const text = String(req.body?.message || '').trim();
  if (!text) return res.status(400).json({ error: 'Notice message cannot be empty.' });
  const recipients = store.users.filter((u) => u.id !== auth.user.id && u.role === 'user');
  const now = Date.now();
  for (const r of recipients) {
    store.messages.push({
      id: `msg-${crypto.randomBytes(5).toString('hex')}`,
      senderId: auth.user.id,
      receiverId: r.id,
      text: `[Official Announcement] ${text}`,
      createdAt: now,
      read: false,
    });
    const relKey = relationKey(auth.user.id, r.id);
    if (!store.chatRelations.some((cr) => cr.key === relKey)) {
      store.chatRelations.push({
        key: relKey,
        initiatorId: auth.user.id,
        recipientId: r.id,
        accepted: true,
        sentByInitiator: 1,
      });
    }
  }
  saveStore(store);
  res.json({ sentCount: recipients.length });
});

app.get('/api/admin/export-backup', (req, res) => {
  if (!requireAdmin(req, res)) return;
  const cfgs = ensurePublishConfigs(store);
  const safeBackup = {
    exportedAt: new Date().toISOString(),
    headline: store.headline,
    pinnedSupportUsername: store.pinnedSupportUsername,
    maintenanceMode: Boolean(store.maintenanceMode),
    users: store.users.map(toAdminUserView),
    projects: store.projects,
    packages: store.packages,
    redeemCodes: store.redeemCodes,
    nvreKeys: store.nvreKeys,
    nvrePurchaseCodes: store.nvrePurchaseCodes || [],
    reports: store.reports,
    publishConfigs: cfgs.map(toAdminPublishConfigView),
  };
  res.setHeader('Content-Disposition', 'attachment; filename="nova-exe-backup.json"');
  res.json(safeBackup);
});

app.post('/api/admin/headline', (req, res) => {
  if (!requireAdmin(req, res)) return;
  store.headline = String(req.body?.headline || '').trim();
  saveStore(store);
  res.json({ headline: store.headline });
});

app.post('/api/admin/pinned-support', (req, res) => {
  if (!requireAdmin(req, res)) return;
  const username = String(req.body?.username || '').trim();
  const user = store.users.find((u) => u.username.toLowerCase() === username.toLowerCase());
  if (!user) return res.status(404).json({ error: 'Username not found.' });
  store.users.forEach((u) => {
    u.isPinnedSupport = u.id === user.id;
  });
  store.pinnedSupportUsername = user.username;
  saveStore(store);
  res.json({ pinnedSupportUsername: store.pinnedSupportUsername });
});

app.post('/api/admin/users/:id/rotate-secret', (req, res) => {
  if (!requireAdmin(req, res)) return;
  const user = store.users.find((u) => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found.' });
  const oldCode = user.secretCode;
  const newCode = generateSecretCode();
  user.secretCode = newCode;
  user.secretRequestPending = false;
  store.projects.forEach((p) => {
    if (p.ownerId === user.id) {
      p.ownerSecretCode = newCode;
    }
  });
  store.secretRequests.forEach((sr) => {
    if (sr.userId === user.id && sr.status === 'pending') {
      sr.status = 'resolved';
      sr.resolvedAt = Date.now();
      sr.newSecretCode = newCode;
    }
  });
  saveStore(store);
  res.json({ oldCode, newCode, user: toAdminUserView(user) });
});

app.post('/api/admin/users/:id/coins', (req, res) => {
  if (!requireAdmin(req, res)) return;
  const user = store.users.find((u) => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found.' });
  const delta = Number(req.body?.delta || 0);
  user.coins = Math.max(0, user.coins + delta);
  saveStore(store);
  res.json({ user: toAdminUserView(user) });
});

app.post('/api/admin/projects/:id/ban', (req, res) => {
  if (!requireAdmin(req, res)) return;
  const project = store.projects.find((p) => p.id === req.params.id);
  if (!project) return res.status(404).json({ error: 'Project not found.' });
  const ban = Boolean(req.body?.ban);
  project.status = ban ? 'banned' : 'active';
  project.banReason = ban ? String(req.body?.reason || 'Policy violation') : undefined;
  saveStore(store);
  res.json({ project });
});

app.post('/api/admin/packages', (req, res) => {
  if (!requireAdmin(req, res)) return;
  const p = req.body as Partial<StorePackage>;
  if (!p.title || !p.category || typeof p.price !== 'number') {
    return res.status(400).json({ error: 'Package title, category, and price are required.' });
  }
  const created: StorePackage = {
    id: `pkg-${crypto.randomBytes(4).toString('hex')}`,
    category: p.category as PackageCategory,
    title: String(p.title),
    subtitle: String(p.subtitle || 'Custom Package'),
    description: String(p.description || ''),
    amount: Number(p.amount || 1),
    durationDays: p.durationDays === null ? null : Number(p.durationDays || 30),
    price: Number(p.price),
    currency: p.currency === 'TK' ? 'TK' : 'COIN',
    discountActive: Boolean(p.discountActive),
    discountPrice: typeof p.discountPrice === 'number' ? p.discountPrice : undefined,
    active: true,
  };
  store.packages.push(created);
  saveStore(store);
  res.json({ package: created });
});

app.put('/api/admin/packages/:id', (req, res) => {
  if (!requireAdmin(req, res)) return;
  const pkg = store.packages.find((x) => x.id === req.params.id);
  if (!pkg) return res.status(404).json({ error: 'Package not found.' });
  const b = req.body as Partial<StorePackage>;
  if (b.title !== undefined) pkg.title = String(b.title);
  if (b.subtitle !== undefined) pkg.subtitle = String(b.subtitle);
  if (b.description !== undefined) pkg.description = String(b.description);
  if (typeof b.amount === 'number') pkg.amount = b.amount;
  if (typeof b.price === 'number') pkg.price = b.price;
  if (b.discountActive !== undefined) pkg.discountActive = Boolean(b.discountActive);
  if (typeof b.discountPrice === 'number') pkg.discountPrice = b.discountPrice;
  if (b.active !== undefined) pkg.active = Boolean(b.active);
  saveStore(store);
  res.json({ package: pkg });
});

app.post('/api/admin/redeem-codes', (req, res) => {
  if (!requireAdmin(req, res)) return;
  const packageId = String(req.body?.packageId || '');
  const pkg = store.packages.find((p) => p.id === packageId);
  if (!pkg) return res.status(404).json({ error: 'Package not found.' });
  const rdm: RedeemCodeRecord = {
    id: `rdm-${crypto.randomBytes(4).toString('hex')}`,
    code: generateRedeemCode(pkg.category === 'coins' ? 'COIN' : 'NOVA'),
    packageId: pkg.id,
    packageTitle: pkg.title,
    category: pkg.category,
    createdAt: Date.now(),
    redeemed: false,
  };
  store.redeemCodes.unshift(rdm);
  saveStore(store);
  res.json({ redeemCode: rdm });
});

// Admin Paid NVRE Key & Voucher Generator
app.post('/api/admin/nvre-keys', (req, res) => {
  if (!requireAdmin(req, res)) return;
  const planLabel = String(req.body?.planLabel || 'Single Developer NVRE Key');
  const priceLabel = String(req.body?.priceLabel || '150 Tk');
  const key = generateNvreKey();
  const rec: NvreKeyRecord = {
    key,
    createdAt: Date.now(),
    used: false,
    paid: true,
    planLabel,
    priceLabel,
    issuedBy: 'Admin',
  };
  store.nvreKeys.unshift(rec);
  saveStore(store);
  res.json({ nvreKey: rec });
});

app.post('/api/admin/nvre-purchase-codes', (req, res) => {
  if (!requireAdmin(req, res)) return;
  if (!store.nvrePurchaseCodes) store.nvrePurchaseCodes = [];
  const planLabel = String(req.body?.planLabel || 'Single Developer NVRE Key');
  const priceLabel = String(req.body?.priceLabel || '150 Tk');
  const voucher: NvrePurchaseCode = {
    code: `NPAY-${randomAlphaNum(4)}-${randomAlphaNum(4)}`,
    planLabel,
    priceLabel,
    createdAt: Date.now(),
    redeemed: false,
  };
  store.nvrePurchaseCodes.unshift(voucher);
  saveStore(store);
  res.json({ voucher });
});

app.post('/api/admin/employees', (req, res) => {
  if (!requireAdmin(req, res)) return;
  const employeeName = String(req.body?.name || '').trim();
  const specialty = (String(req.body?.specialty || 'All Problem Support') as EmployeeSpecialty);
  if (!employeeName) return res.status(400).json({ error: 'Employee name is required.' });

  const slug = employeeName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10) || 'support';
  const username = `sup.${slug}${Math.floor(10 + Math.random() * 89)}`;
  const rawPassword = `NovaSup-${randomAlphaNum(6)}`;
  const cred = hashPassword(rawPassword);

  const emp: StoredUser = {
    id: `usr-emp-${crypto.randomBytes(4).toString('hex')}`,
    username,
    name: employeeName,
    email: `${username}@nova.exe`,
    phone: 'Support Desk',
    passwordHash: cred.hash,
    passwordSalt: cred.salt,
    role: 'employee',
    avatar: '/assets/aistudio/IMG_5282_0aecb5ca.png',
    coins: 0,
    dailyKeyLimit: 200,
    projectLimit: 1,
    planName: 'Support Employee',
    planExpiresAt: null,
    blueBadge: true,
    blueBadgeExpiresAt: null,
    blueBadgeTrialUsed: true,
    supportSpecialty: specialty,
    deviceName: 'Support Staff Console',
    signupAt: Date.now(),
    lastNameChangeAt: null,
    lastUsernameChangeAt: null,
    secretCode: generateSecretCode(),
    secretRequestPending: false,
    isPinnedSupport: false,
    blockedUserIds: [],
    rejectedUserIds: [],
    twoFactorEnabled: false,
    security: {
      recoveryEmail: null,
      recoveryEmailVerified: false,
      authenticatorEnabled: false,
      authenticatorSecret: null,
      securityQuestion: null,
      securityAnswerHash: null,
      securityAnswerSalt: null,
      backupCodes: [],
      passkeyEnabled: false,
    },
  };
  store.users.push(emp);
  saveStore(store);
  res.json({
    employee: toAdminUserView(emp),
    credentials: {
      employeeName,
      specialty,
      username,
      password: rawPassword,
    },
  });
});

// Mount Vite in dev or serve dist in production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Developer NoVa.Exe server running on http://localhost:${PORT}`);
  });
}

startServer();
