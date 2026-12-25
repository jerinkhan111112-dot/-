export type UserRole = 'user' | 'admin' | 'employee';

export type EmployeeSpecialty =
  | 'Glitch Support'
  | 'Payment Reports'
  | 'All Problem Support';

export type LangCode =
  | 'en'
  | 'bn'
  | 'hi'
  | 'es'
  | 'ar'
  | 'id'
  | 'fr'
  | 'de'
  | 'pt'
  | 'ja'
  | 'zh'
  | 'tr';

export interface UserPublic {
  id: string;
  username: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  authProvider: 'password' | 'google';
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
  twoFactorEnabled: boolean;
  security: {
    recoveryEmail: string | null;
    recoveryEmailVerified: boolean;
    authenticatorEnabled: boolean;
    securityQuestion: string | null;
    backupCodesCount: number;
    passkeyEnabled: boolean;
  };
  hasSecretCode: boolean;
  secretRequestPending: boolean;
  isPinnedSupport: boolean;
  blockedUserIds: string[];
  rejectedUserIds: string[];
  banned?: boolean;
}

export interface AdminUserView extends UserPublic {
  secretCode: string;
  projectCount: number;
}

export type ProjectStatus = 'active' | 'frozen' | 'stopped' | 'deactivated' | 'banned';

export type KeyExpireOption =
  | '1 Hour'
  | '3 Hour'
  | '6 Hour'
  | '12 Hour'
  | '24 Hour'
  | '3 Day'
  | '7 Day'
  | '14 Day'
  | '30 Day';

export type CreationTimeOption = '12 Hour' | 'Any Time';
export type LoadSpeedOption = 'Low' | 'High' | 'Fast [NVA1.0]';

export interface GeneratedKeyRecord {
  id: string;
  key: string;
  createdAt: number;
  expiresAt: number;
  expireLabel: KeyExpireOption;
  used: boolean;
  usedAt?: number;
}

export interface ProjectRecord {
  id: string;
  ownerId: string;
  ownerUsername: string;
  ownerSecretCode: string;
  name: string;
  startupCode: string;
  creationTime: CreationTimeOption;
  loadSpeed: LoadSpeedOption;
  expireOption: KeyExpireOption;
  tier: 'standard' | 'pro';
  status: ProjectStatus;
  frozenUntil: number | null;
  stoppedAt: number | null;
  stopEscalationAcknowledged: boolean;
  stopExtendedDays: number; // tracks 0..7+ days stopped
  deactivatedAt: number | null;
  dailyLimit: number;
  rolloverBonus: number;
  usedToday: number;
  totalCreatedKeys: number;
  lastResetDate: string;
  createdAt: number;
  keys: GeneratedKeyRecord[];
  banReason?: string;
}

export interface DeviceSession {
  id: string;
  userId: string;
  deviceName: string;
  browserName: string;
  location: string;
  createdAt: number;
  lastActiveAt: number;
  isCurrent?: boolean;
}

export interface LoginApprovalRequest {
  id: string;
  userId: string;
  deviceName: string;
  browserName: string;
  location: string;
  status: 'pending' | 'approved' | 'denied';
  createdAt: number;
  token?: string;
}

export type PackageCategory = 'blue_badge' | 'premium' | 'project_limit' | 'coins';

export interface StorePackage {
  id: string;
  category: PackageCategory;
  title: string;
  subtitle: string;
  description: string;
  amount: number; // coins or keys or projects or days
  durationDays: number | null; // null = permanent
  price: number;
  currency: 'COIN' | 'TK';
  discountActive: boolean;
  discountPrice?: number;
  benefits?: string[];
  active: boolean;
}

export interface RedeemCodeRecord {
  id: string;
  code: string;
  packageId: string;
  packageTitle: string;
  category: PackageCategory;
  createdAt: number;
  redeemed: boolean;
  redeemedBy?: string;
  redeemedAt?: number;
}

export interface ChatAttachment {
  name: string;
  type: string;
  size: number;
  dataUrl?: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  receiverId: string;
  text: string;
  attachment?: ChatAttachment;
  createdAt: number;
  read: boolean;
}

export interface ConversationSummary {
  peer: {
    id: string;
    username: string;
    name: string;
    avatar?: string;
    role: UserRole;
    blueBadge: boolean;
    isPinnedSupport: boolean;
    supportSpecialty?: EmployeeSpecialty;
  };
  lastMessage: ChatMessage | null;
  unreadCount: number;
  isRequest: boolean;
  sentCountByPeer: number;
  accepted: boolean;
}

export interface SupportReport {
  id: string;
  reporterId: string;
  reporterUsername: string;
  targetSupportUsername: string;
  reportedUserId?: string;
  reportedUsername?: string;
  subject: string;
  message: string;
  status: 'Pending' | 'Report Checked & Solved';
  reply?: string;
  repliedBy?: string;
  repliedAt?: number;
  createdAt: number;
}

export interface SecretCodeRequest {
  id: string;
  userId: string;
  username: string;
  oldSecretCode: string;
  status: 'pending' | 'resolved';
  createdAt: number;
  resolvedAt?: number;
  newSecretCode?: string;
}

export interface GeoInfo {
  countryCode: string;
  countryName: string;
  defaultLang: LangCode;
  preferredLangs: [LangCode, LangCode];
}

export type PublishConfigCategory =
  | 'google_seo'
  | 'ai_api'
  | 'auth_oauth'
  | 'payments'
  | 'domain_hosting'
  | 'custom';

export interface PublishConfigItem {
  id: string;
  key: string;
  title: string;
  description: string;
  placeholder: string;
  category: PublishConfigCategory;
  value: string;
  hasValue?: boolean;
  isSecret: boolean;
  isPublicSeo?: boolean;
  isCustom?: boolean;
  updatedAt: number | null;
}

export interface PublicSiteMeta {
  headline: string;
  pinnedSupportUsername: string;
  maintenanceMode?: boolean;
  maintenanceMessage?: string;
  seo?: {
    siteUrl?: string;
    title?: string;
    description?: string;
    googleSiteVerification?: string;
    ga4Id?: string;
  };
}
