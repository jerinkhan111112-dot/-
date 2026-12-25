import React, { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  BadgeCheck,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  Crown,
  Eye,
  EyeOff,
  FileWarning,
  Globe,
  Headphones,
  KeyRound,
  Laptop,
  Loader2,
  Lock,
  LogOut,
  Mail,
  QrCode,
  RefreshCw,
  Shield,
  ShieldCheck,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import type {
  DeviceSession,
  LangCode,
  LoginApprovalRequest,
  StorePackage,
  SupportReport,
  UserPublic,
} from '../types';
import { apiFetch, formatCountdown } from '../lib/api';
import { getDict } from '../lib/i18n';
import { NOVA_COIN, NOVA_SUPPORT_BADGE } from './NovaUI';
import { GoogleAccountPicker, GoogleGLogo } from './GoogleAccountPicker';

type SettingSub =
  | 'menu'
  | 'password_change'
  | 'password_forgot'
  | 'devices'
  | 'store'
  | 'security'
  | 'authenticator_setup'
  | 'reports';

export function SettingTab({
  user,
  lang,
  initialSub,
  onClearInitialSub,
  onUserUpdate,
  onOpenLanguage,
  onOpenSupportChat,
  onLogout,
  showToast,
}: {
  user: UserPublic;
  lang: LangCode;
  initialSub?: SettingSub | null;
  onClearInitialSub?: () => void;
  onUserUpdate: (u: UserPublic) => void;
  onOpenLanguage: () => void;
  onOpenSupportChat: () => void;
  onLogout: () => void;
  showToast: (msg: string, variant?: 'info' | 'success' | 'warning' | 'error' | 'freeze', italic?: boolean) => void;
}) {
  const dict = getDict(lang);
  const [sub, setSub] = useState<SettingSub>(initialSub || 'menu');

  // Profile fields
  const [nameInput, setNameInput] = useState(user.name);
  const [usernameInput, setUsernameInput] = useState(user.username);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [cropZoom, setCropZoom] = useState(1);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  // Password popup
  const [passPopupOpen, setPassPopupOpen] = useState(false);
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [forgotEmail, setForgotEmail] = useState(user.email);
  const [forgotOtp, setForgotOtp] = useState('');
  const [forgotPreview, setForgotPreview] = useState('');

  // Devices
  const [sessions, setSessions] = useState<DeviceSession[]>([]);
  const [selectedSessions, setSelectedSessions] = useState<string[]>([]);
  const [pairModalOpen, setPairModalOpen] = useState(false);
  const [pairData, setPairData] = useState<{ code: string; qrPayload: string; expiresAt: number } | null>(null);
  const [nowTick, setNowTick] = useState(Date.now());

  // Store & Redeem Bottom Sheet
  const [packages, setPackages] = useState<StorePackage[]>([]);
  const [buyingCoinPkg, setBuyingCoinPkg] = useState<StorePackage | null>(null);
  const [coinPreloading, setCoinPreloading] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [redeemCode, setRedeemCode] = useState('');
  const [redeemLoading, setRedeemLoading] = useState(false);

  // Security & 2FA
  const [recEmail, setRecEmail] = useState(user.security.recoveryEmail || '');
  const [recOtp, setRecOtp] = useState('');
  const [recOtpPreview, setRecOtpPreview] = useState('');
  const [authSecret, setAuthSecret] = useState('');
  const [authOtpUrl, setAuthOtpUrl] = useState('');
  const [authStep, setAuthStep] = useState<'qr' | 'verify'>('qr');
  const [authShowManual, setAuthShowManual] = useState(false);
  const [authVerifyCode, setAuthVerifyCode] = useState('');
  const [authVerifying, setAuthVerifying] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authKeyCopied, setAuthKeyCopied] = useState(false);
  const [authLoadingSetup, setAuthLoadingSetup] = useState(false);
  const [secQ, setSecQ] = useState(user.security.securityQuestion || '');
  const [secA, setSecA] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);

  // Secret Code reveal state (moved from Home to Settings)
  const isGoogleUser = user.authProvider === 'google' || user.phone === 'Google Verified';
  const [secretRevealed, setSecretRevealed] = useState<string | null>(null);
  const [secretVerifyReady, setSecretVerifyReady] = useState(false);
  const [secretPassModalOpen, setSecretPassModalOpen] = useState(false);
  const [secretPassInput, setSecretPassInput] = useState('');
  const [googleVerifyOpen, setGoogleVerifyOpen] = useState(false);
  const [secretCopied, setSecretCopied] = useState(false);
  const [secretLoading, setSecretLoading] = useState(false);

  // Reports
  const [myReports, setMyReports] = useState<SupportReport[]>([]);
  const [supportAccounts, setSupportAccounts] = useState<any[]>([]);
  const [reportSubject, setReportSubject] = useState('');
  const [reportMessage, setReportMessage] = useState('');
  const [reportTarget, setReportTarget] = useState('');

  useEffect(() => {
    if (initialSub) {
      setSub(initialSub);
      onClearInitialSub?.();
    }
  }, [initialSub]);

  useEffect(() => {
    setNameInput(user.name);
    setUsernameInput(user.username);
  }, [user]);

  useEffect(() => {
    const t = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (sub === 'devices') loadDevices();
    if (sub === 'store') loadPackages();
    if (sub === 'reports') loadReports();
  }, [sub]);

  const loadDevices = async () => {
    try {
      const res = await apiFetch<{ sessions: DeviceSession[]; pendingApprovals: LoginApprovalRequest[] }>('/api/devices');
      setSessions(res.sessions);
    } catch {
      // ignore
    }
  };

  const loadPackages = async () => {
    try {
      const res = await apiFetch<{ packages: StorePackage[] }>('/api/store/packages');
      setPackages(res.packages);
    } catch {
      // ignore
    }
  };

  const loadReports = async () => {
    try {
      const res = await apiFetch<{ reports: SupportReport[]; supportAccounts: any[] }>('/api/reports/mine');
      setMyReports(res.reports);
      setSupportAccounts(res.supportAccounts);
      if (res.supportAccounts[0] && !reportTarget) {
        setReportTarget(res.supportAccounts[0].username);
      }
    } catch {
      // ignore
    }
  };

  const handleSaveProfile = async () => {
    try {
      const res = await apiFetch<{ user: UserPublic }>('/api/account/update-profile', {
        method: 'POST',
        body: JSON.stringify({ name: nameInput.trim(), username: usernameInput.trim() }),
      });
      onUserUpdate(res.user);
      showToast('Profile updated!', 'success');
    } catch (err: any) {
      showToast(err.message, 'warning');
    }
  };

  const handleAvatarFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCropZoom(1);
        setCropSrc(reader.result);
      }
    };
    reader.readAsDataURL(f);
    e.target.value = '';
  };

  const saveCroppedAvatar = async () => {
    const img = imgRef.current;
    if (!img) return;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const minSide = Math.min(img.naturalWidth, img.naturalHeight) / cropZoom;
    const sx = (img.naturalWidth - minSide) / 2;
    const sy = (img.naturalHeight - minSide) / 2;
    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, 256, 256);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    try {
      const res = await apiFetch<{ user: UserPublic }>('/api/account/update-profile', {
        method: 'POST',
        body: JSON.stringify({ avatar: dataUrl }),
      });
      onUserUpdate(res.user);
      setCropSrc(null);
      showToast('Profile picture updated!', 'success');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const createPairingCode = async () => {
    try {
      const res = await apiFetch<{ code: string; qrPayload: string; expiresAt: number }>(
        '/api/devices/pairing/create',
        { method: 'POST' }
      );
      setPairData(res);
      setPairModalOpen(true);
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const startBuyCoinFlow = (pkg: StorePackage) => {
    setBuyingCoinPkg(pkg);
    setRedeemCode('');
    setCoinPreloading(true);
    setSheetOpen(false);
    setTimeout(() => {
      setCoinPreloading(false);
      setSheetOpen(true);
    }, 3000); // exact 3-second Google Play-style load before bottom sheet slides up
  };

  const handleVerifyRedeem = async () => {
    if (!redeemCode.trim()) {
      showToast('Please enter a redeem package code.', 'warning');
      return;
    }
    setRedeemLoading(true);
    setTimeout(async () => {
      try {
        const res = await apiFetch('/api/store/redeem', {
          method: 'POST',
          body: JSON.stringify({ code: redeemCode.trim() }),
        });
        onUserUpdate(res.user);
        setSheetOpen(false);
        setBuyingCoinPkg(null);
        showToast(`Successfully redeemed code! You received ${res.grantedText}.`, 'success', true);
      } catch (err: any) {
        showToast(err.message, 'error', true);
      } finally {
        setRedeemLoading(false);
      }
    }, 2000); // exact 2-second verification animation
  };

  const securityScore = [
    user.security.recoveryEmailVerified,
    user.security.authenticatorEnabled,
    Boolean(user.security.securityQuestion),
    user.security.backupCodesCount > 0,
    user.security.passkeyEnabled,
  ].filter(Boolean).length;

  const startAuthenticatorSetup = async () => {
    setAuthLoadingSetup(true);
    setAuthError('');
    setAuthVerifyCode('');
    setAuthShowManual(false);
    setAuthStep('qr');
    try {
      const res = await apiFetch<{ secret: string; otpauthUrl: string }>(
        '/api/security/authenticator/setup',
        { method: 'POST' }
      );
      setAuthSecret(res.secret);
      setAuthOtpUrl(res.otpauthUrl);
      setSub('authenticator_setup');
    } catch (err: any) {
      showToast(err.message || 'Could not start Authenticator setup.', 'error');
    } finally {
      setAuthLoadingSetup(false);
    }
  };

  const handleVerifyAuthenticator = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = authVerifyCode.replace(/\s+/g, '');
    if (cleaned.length !== 6) {
      setAuthError('Please enter the 6-digit code from your Authenticator App.');
      return;
    }
    setAuthVerifying(true);
    setAuthError('');
    try {
      const res = await apiFetch<{ ok: boolean; user: UserPublic }>(
        '/api/security/authenticator/verify',
        {
          method: 'POST',
          body: JSON.stringify({ code: cleaned }),
        }
      );
      onUserUpdate(res.user);
      setAuthVerifyCode('');
      setAuthSecret('');
      setAuthOtpUrl('');
      setSub('security');
      showToast('Authenticator App enabled successfully!', 'success');
    } catch (err: any) {
      const msg = err.message || 'Authenticator Setup Failed. Try Again.';
      setAuthError(msg);
      showToast(msg, 'error', true);
    } finally {
      setAuthVerifying(false);
    }
  };

  const handleRevealWithPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecretLoading(true);
    try {
      const res = await apiFetch<{ secretCode: string }>('/api/account/reveal-secret', {
        method: 'POST',
        body: JSON.stringify({ password: secretPassInput }),
      });
      setSecretRevealed(res.secretCode);
      setSecretPassModalOpen(false);
      setSecretPassInput('');
      setSecretVerifyReady(false);
      showToast('Secret Code unlocked.', 'success');
    } catch (err: any) {
      showToast(err.message || 'Verify Failed', 'error', true);
    } finally {
      setSecretLoading(false);
    }
  };

  const handleRevealWithGoogle = async (account: { email: string }) => {
    setGoogleVerifyOpen(false);
    setSecretLoading(true);
    try {
      const res = await apiFetch<{ secretCode: string }>('/api/account/reveal-secret', {
        method: 'POST',
        body: JSON.stringify({ googleEmail: account.email }),
      });
      setSecretRevealed(res.secretCode);
      setSecretVerifyReady(false);
      showToast('Identity verified. Secret Code revealed.', 'success');
    } catch {
      showToast('Verify Failed', 'error', true);
    } finally {
      setSecretLoading(false);
    }
  };

  const handleRequestSecretRotation = async () => {
    try {
      const res = await apiFetch<{ user: UserPublic }>('/api/account/request-secret-change', {
        method: 'POST',
      });
      onUserUpdate(res.user);
      showToast('Request sent to Admin! All project endpoints will auto-update upon approval.', 'info');
    } catch (err: any) {
      showToast(err.message, 'warning');
    }
  };

  // Subpage: Password Change
  if (sub === 'password_change') {
    return (
      <div className="space-y-4 pb-28">
        <button type="button" onClick={() => setSub('menu')} className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold italic inline-flex items-center gap-1">
          <ArrowLeft className="w-3.5 h-3.5" /> {dict.back}
        </button>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3.5">
          <h2 className="text-xl font-bold italic text-slate-900">Change Password</h2>
          <input
            type="password"
            value={oldPass}
            onChange={(e) => setOldPass(e.target.value)}
            placeholder="Old password"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <input
            type="password"
            value={newPass}
            onChange={(e) => setNewPass(e.target.value)}
            placeholder="New password (min 6 chars)"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <button
            type="button"
            onClick={async () => {
              try {
                await apiFetch('/api/account/change-password', {
                  method: 'POST',
                  body: JSON.stringify({ oldPassword: oldPass, newPassword: newPass }),
                });
                setOldPass('');
                setNewPass('');
                setSub('menu');
                showToast('Password changed successfully!', 'success');
              } catch (err: any) {
                showToast(err.message, 'error');
              }
            }}
            className="w-full py-2.5 rounded-xl bg-[#0055FF] text-white text-sm font-bold italic"
          >
            Update Password
          </button>
        </div>
      </div>
    );
  }

  // Subpage: Password Forgot
  if (sub === 'password_forgot') {
    return (
      <div className="space-y-4 pb-28">
        <button type="button" onClick={() => setSub('menu')} className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold italic inline-flex items-center gap-1">
          <ArrowLeft className="w-3.5 h-3.5" /> {dict.back}
        </button>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3.5">
          <h2 className="text-xl font-bold italic text-slate-900">Forgot Password (OTP)</h2>
          <input
            type="email"
            value={forgotEmail}
            onChange={(e) => setForgotEmail(e.target.value)}
            placeholder="Account email"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <button
            type="button"
            onClick={async () => {
              try {
                const res = await apiFetch('/api/auth/forgot/send-otp', {
                  method: 'POST',
                  body: JSON.stringify({ username: user.username, email: forgotEmail.trim() }),
                });
                setForgotPreview(res.sandboxOtpPreview);
                showToast('OTP sent to your email!', 'success');
              } catch (err: any) {
                showToast(err.message, 'error');
              }
            }}
            className="w-full py-2 rounded-xl border border-slate-300 text-xs font-bold italic"
          >
            Send OTP Code
          </button>
          {forgotPreview && (
            <div className="text-xs bg-sky-50 border border-sky-200 rounded-lg px-3 py-2 text-sky-900">
              OTP Code: <strong className="font-mono-tabular">{forgotPreview}</strong>
            </div>
          )}
          <input
            value={forgotOtp}
            onChange={(e) => setForgotOtp(e.target.value)}
            placeholder="Enter 6-digit OTP"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono-tabular text-sm"
          />
          <input
            type="password"
            value={newPass}
            onChange={(e) => setNewPass(e.target.value)}
            placeholder="New password"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <button
            type="button"
            onClick={async () => {
              try {
                await apiFetch('/api/auth/forgot/reset', {
                  method: 'POST',
                  body: JSON.stringify({ username: user.username, otp: forgotOtp.trim(), newPassword: newPass }),
                });
                setNewPass('');
                setForgotOtp('');
                setSub('menu');
                showToast('Password reset successfully!', 'success');
              } catch (err: any) {
                showToast(err.message, 'error');
              }
            }}
            className="w-full py-2.5 rounded-xl bg-[#0055FF] text-white text-sm font-bold italic"
          >
            Verify OTP & Change Password
          </button>
        </div>
      </div>
    );
  }

  // Subpage: Devices
  if (sub === 'devices') {
    const pairExpired = pairData ? pairData.expiresAt <= nowTick : false;
    return (
      <div className="space-y-4 pb-28">
        <div className="flex items-center justify-between gap-2">
          <button type="button" onClick={() => setSub('menu')} className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold italic inline-flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" /> {dict.back}
          </button>
          <button
            type="button"
            onClick={createPairingCode}
            className="px-3.5 py-2 rounded-xl bg-[#0055FF] text-white text-xs font-bold italic inline-flex items-center gap-1.5"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>Add New Device</span>
          </button>
        </div>

        <h2 className="text-xl font-bold italic text-slate-900">Logged-In Devices</h2>
        <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
          {sessions.map((s) => (
            <div key={s.id} className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {!s.isCurrent && (
                  <input
                    type="checkbox"
                    checked={selectedSessions.includes(s.id)}
                    onChange={(e) => {
                      setSelectedSessions((prev) =>
                        e.target.checked ? [...prev, s.id] : prev.filter((x) => x !== s.id)
                      );
                    }}
                    className="accent-[#0055FF]"
                  />
                )}
                <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700 shrink-0">
                  {/iPhone|Android|iPad/i.test(s.deviceName) ? <Smartphone className="w-5 h-5" /> : <Laptop className="w-5 h-5" />}
                </div>
                <div className="min-w-0">
                  <div className="font-bold italic text-sm text-slate-900 flex items-center gap-2">
                    <span className="truncate">{s.deviceName}</span>
                    {s.isCurrent && <span className="text-[11px] font-semibold text-emerald-600">This Device</span>}
                  </div>
                  <p className="text-xs text-slate-500">{s.browserName} · {s.location}</p>
                </div>
              </div>
              {!s.isCurrent && (
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch('/api/devices/logout', { method: 'POST', body: JSON.stringify({ sessionIds: [s.id] }) });
                    await loadDevices();
                    showToast('Device logged out.', 'info');
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-red-200 text-red-600 text-[11px] font-bold italic"
                >
                  Logout
                </button>
              )}
            </div>
          ))}
        </div>

        {selectedSessions.length > 0 && (
          <button
            type="button"
            onClick={async () => {
              await apiFetch('/api/devices/logout', { method: 'POST', body: JSON.stringify({ sessionIds: selectedSessions }) });
              setSelectedSessions([]);
              await loadDevices();
              showToast('Selected devices logged out.', 'success');
            }}
            className="w-full py-2.5 rounded-xl bg-red-600 text-white text-xs font-bold italic"
          >
            Logout Selected ({selectedSessions.length})
          </button>
        )}

        {pairModalOpen && pairData && (
          <div className="fixed inset-0 z-[110] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="animate-fade-scale w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 text-center space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold italic text-slate-900">Link New Device</h3>
                <button type="button" onClick={() => setPairModalOpen(false)} className="text-slate-400">
                  <X className="w-4 h-4" />
                </button>
              </div>
              {pairExpired ? (
                <div className="py-6 space-y-3">
                  <p className="text-sm font-bold italic text-red-600">QR CODE & KEY EXPIRED</p>
                  <button
                    type="button"
                    onClick={createPairingCode}
                    className="px-5 py-2.5 rounded-xl bg-[#0055FF] text-white text-xs font-bold italic"
                  >
                    Retry Again
                  </button>
                </div>
              ) : (
                <>
                  <div className="p-4 bg-white border border-slate-200 rounded-xl inline-block">
                    <QRCodeSVG value={pairData.qrPayload} size={160} />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold italic text-slate-500">Type this key on Quick Login</p>
                    <p className="font-mono-tabular text-2xl font-bold tracking-widest text-slate-900 mt-1">
                      {pairData.code}
                    </p>
                  </div>
                  <p className="font-mono-tabular text-xs font-semibold text-[#0055FF]">
                    Expires in {Math.max(0, Math.ceil((pairData.expiresAt - nowTick) / 1000))}s
                  </p>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Subpage: NoVa Premium & Currency
  if (sub === 'store') {
    const badges = packages.filter((p) => p.category === 'blue_badge');
    const prems = packages.filter((p) => p.category === 'premium');
    const limits = packages.filter((p) => p.category === 'project_limit');
    const coins = packages.filter((p) => p.category === 'coins');

    const buyWithCoins = async (pkg: StorePackage) => {
      try {
        const res = await apiFetch<{ user: UserPublic; message: string }>('/api/store/buy', {
          method: 'POST',
          body: JSON.stringify({ packageId: pkg.id }),
        });
        onUserUpdate(res.user);
        showToast(res.message, 'success', true);
      } catch (err: any) {
        showToast(err.message, 'error', true);
      }
    };

    const renderPrice = (p: StorePackage) => {
      if (p.discountActive && typeof p.discountPrice === 'number') {
        return (
          <div className="flex items-baseline gap-1.5">
            <span className="text-xs line-through text-slate-400 font-mono-tabular">{p.price} {p.currency}</span>
            <span className="text-sm font-bold text-red-600 font-mono-tabular">{p.discountPrice} {p.currency}</span>
          </div>
        );
      }
      return <span className="text-sm font-bold text-slate-900 font-mono-tabular">{p.price} {p.currency}</span>;
    };

    return (
      <div className="space-y-6 pb-28">
        <div className="flex items-center justify-between gap-2">
          <button type="button" onClick={() => setSub('menu')} className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold italic inline-flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" /> {dict.back}
          </button>
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200">
            <img src={NOVA_COIN} alt="NoVa Coin" className="w-4 h-4 object-contain" />
            <span className="font-mono-tabular text-xs font-bold text-slate-900">{user.coins} Coins</span>
          </div>
        </div>

        {/* 1. Get Verified Blue Badge */}
        <section className="space-y-2.5">
          <h2 className="text-lg font-bold italic text-slate-900 flex items-center gap-2">
            <BadgeCheck className="w-5 h-5 text-[#0055FF]" />
            <span>Get Verified Blue Badge</span>
          </h2>
          <div className="grid sm:grid-cols-3 gap-3">
            {badges.map((p) => (
              <div key={p.id} className={`rounded-2xl border p-4 bg-white space-y-2.5 ${p.discountActive ? 'border-red-300' : 'border-slate-200'}`}>
                <div className="font-bold italic text-sm text-slate-900">{p.title}</div>
                {p.discountActive && <p className="text-[11px] font-bold text-red-600 italic">Discount Offer Active</p>}
                {renderPrice(p)}
                <ul className="space-y-1 text-[11px] text-slate-600">
                  {(p.benefits || [p.description]).map((b, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <Check className="w-3 h-3 text-[#0055FF] shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => buyWithCoins(p)}
                  className="w-full py-2 rounded-xl bg-[#0055FF] hover:bg-[#0041C4] text-white text-xs font-bold italic"
                >
                  {p.price === 0 ? 'Activate Free Trial' : 'Buy Badge'}
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* 2. Upgrade to NoVa Premium / Pro */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-lg font-bold italic text-slate-900 flex items-center gap-2">
              <Crown className="w-5 h-5 text-amber-500" />
              <span>Upgrade to NoVa Premium / Pro</span>
            </h2>
            <span className="text-xs italic text-slate-600">
              Current: <strong>{user.planName}</strong>
              {user.planExpiresAt ? ` · ${formatCountdown(user.planExpiresAt - nowTick)}` : ''}
            </span>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            {prems.map((p) => (
              <div key={p.id} className={`rounded-2xl border p-4 bg-white space-y-2 ${p.discountActive ? 'border-red-300' : 'border-slate-200'}`}>
                <div className="font-bold italic text-sm text-slate-900">{p.title}</div>
                <div className="text-[11px] text-slate-500 italic">{p.subtitle}</div>
                {renderPrice(p)}
                <button
                  type="button"
                  onClick={() => buyWithCoins(p)}
                  className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold italic"
                >
                  Activate Plan
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Project Limit */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold italic text-slate-900">Project Limit</h2>
            <span className="text-xs italic text-slate-600">Current: <strong>{user.projectLimit} Max</strong></span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {limits.map((p) => (
              <div key={p.id} className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-2">
                <div className="font-bold italic text-sm text-slate-900">{p.title}</div>
                {renderPrice(p)}
                <button
                  type="button"
                  onClick={() => buyWithCoins(p)}
                  className="w-full py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-bold italic"
                >
                  Upgrade
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* 4. Buy NoVa Coins */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold italic text-slate-900 flex items-center gap-2">
              <img src={NOVA_COIN} alt="NoVa Coin" className="w-5 h-5 object-contain" />
              <span>Buy NoVa Coins</span>
            </h2>
            <span className="font-mono-tabular text-xs font-bold text-slate-700">{user.coins} Coins</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {coins.map((p) => (
              <div key={p.id} className={`rounded-2xl border bg-white p-3.5 space-y-2 ${p.discountActive ? 'border-red-300' : 'border-slate-200'}`}>
                <div className="font-bold italic text-sm text-slate-900">{p.title}</div>
                {renderPrice(p)}
                <button
                  type="button"
                  onClick={() => startBuyCoinFlow(p)}
                  className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold italic"
                >
                  Buy
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* 5. How to Get Free NoVa Currency */}
        <section className="rounded-2xl border border-blue-200 bg-blue-50/50 p-5 space-y-3">
          <div className="flex items-center gap-2">
            <img src={NOVA_COIN} alt="Free NoVa Currency" className="w-5 h-5 object-contain shrink-0" />
            <h2 className="text-base font-bold italic text-[#0A0F1C]">
              How to Get Free NoVa Currency
            </h2>
          </div>
          <p className="text-xs italic text-slate-600 leading-relaxed">
            NVRE Signup Keys are paid and voucher-verified, while NoVa Currency can be earned for free through these official methods:
          </p>
          <ul className="space-y-1.5 text-xs text-slate-700">
            <li className="flex items-start gap-2">
              <Check className="w-3.5 h-3.5 text-[#0055FF] shrink-0 mt-0.5" />
              <span><strong>Welcome Signup Bonus:</strong> Every new developer account starts with <strong>25 Free NoVa Coins</strong>.</span>
            </li>
            <li className="flex items-start gap-2">
              <Check className="w-3.5 h-3.5 text-[#0055FF] shrink-0 mt-0.5" />
              <span><strong>Free Blue Badge Trial:</strong> Activate the 3-day free trial above to unlock verified status and cashback perks.</span>
            </li>
            <li className="flex items-start gap-2">
              <Check className="w-3.5 h-3.5 text-[#0055FF] shrink-0 mt-0.5" />
              <span><strong>Cashback &amp; Promo Codes:</strong> Blue Badge holders earn cashback rewards, and Admin/Support issue free coin redeem codes during events.</span>
            </li>
          </ul>
        </section>

        {/* 3-second preloader */}
        {coinPreloading && (
          <div className="fixed inset-0 z-[115] bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl px-8 py-6 text-center space-y-2.5">
              <Loader2 className="w-8 h-8 animate-spin text-[#0055FF] mx-auto" />
              <p className="text-sm font-bold italic text-slate-900">Opening Payment Sheet...</p>
            </div>
          </div>
        )}

        {/* Google Play-style bottom payment sheet */}
        {sheetOpen && buyingCoinPkg && (
          <div className="fixed inset-0 z-[115] bg-slate-900/50 backdrop-blur-sm flex items-end justify-center">
            <div className="animate-sheet-up w-full max-w-md bg-white rounded-t-3xl border-t border-slate-200 shadow-2xl p-6 space-y-4">
              <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto" />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <img src={NOVA_COIN} alt="NoVa Coin" className="w-8 h-8 object-contain" />
                  <div>
                    <h3 className="text-base font-bold italic text-slate-900">{buyingCoinPkg.title}</h3>
                    <p className="text-xs text-slate-500 font-mono-tabular">
                      {buyingCoinPkg.discountActive && buyingCoinPkg.discountPrice !== undefined
                        ? `${buyingCoinPkg.discountPrice} Tk`
                        : `${buyingCoinPkg.price} Tk`}
                    </p>
                  </div>
                </div>
                <button type="button" onClick={() => setSheetOpen(false)} className="text-slate-400">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div>
                <label className="text-xs font-bold italic text-slate-700">
                  Redeem a Package Code to Buy Coins
                </label>
                <input
                  value={redeemCode}
                  onChange={(e) => setRedeemCode(e.target.value.toUpperCase())}
                  placeholder="Enter code (e.g. NOVA-WELCOME-45C)"
                  className="mt-1.5 w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono-tabular text-sm focus:outline-none focus:border-[#0055FF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={redeemLoading}
                  onClick={handleVerifyRedeem}
                  className="py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold italic flex items-center justify-center gap-1.5"
                >
                  {redeemLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Buy {buyingCoinPkg.amount} Coins</span>
                </button>
                <button
                  type="button"
                  disabled={redeemLoading}
                  onClick={handleVerifyRedeem}
                  className="py-3 rounded-xl bg-[#0055FF] hover:bg-[#0041C4] text-white text-xs font-bold italic flex items-center justify-center gap-1.5"
                >
                  {redeemLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Verify Code</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Subpage: Security & 2FA
  if (sub === 'security') {
    return (
      <div className="space-y-4 pb-28">
        <button type="button" onClick={() => setSub('menu')} className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold italic inline-flex items-center gap-1">
          <ArrowLeft className="w-3.5 h-3.5" /> {dict.back}
        </button>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold italic text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#0055FF]" />
              <span>Security Level</span>
            </h2>
            <span className="font-mono-tabular text-xs font-bold text-slate-700">{securityScore} / 5 Active</span>
          </div>
          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-[#0055FF] transition-all" style={{ width: `${(securityScore / 5) * 100}%` }} />
          </div>
          <button
            type="button"
            onClick={async () => {
              try {
                const res = await apiFetch<{ user: UserPublic }>('/api/security/toggle-2fa', {
                  method: 'POST',
                  body: JSON.stringify({ enable: !user.twoFactorEnabled }),
                });
                onUserUpdate(res.user);
                showToast(
                  res.user.twoFactorEnabled ? '2-Step Verification turned ON.' : '2-Step Verification turned OFF.',
                  'success'
                );
              } catch (err: any) {
                showToast(err.message, 'warning');
              }
            }}
            className={`w-full py-2.5 rounded-xl text-xs font-bold italic ${
              user.twoFactorEnabled
                ? 'bg-emerald-600 text-white'
                : 'bg-[#0055FF] text-white'
            }`}
          >
            {user.twoFactorEnabled ? '2-Step Verification is ON (Tap to Turn Off)' : 'Turn On 2-Step Verification'}
          </button>
          <p className="text-[11px] italic text-slate-500">
            Requires both Authenticator App and a verified Recovery Email before enabling.
          </p>
        </div>

        {/* Recovery Email */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold italic text-slate-900">Recovery Email</span>
            {user.security.recoveryEmailVerified ? (
              <button
                type="button"
                onClick={async () => {
                  const res = await apiFetch<{ user: UserPublic }>('/api/security/remove-method', {
                    method: 'POST',
                    body: JSON.stringify({ method: 'recoveryEmail' }),
                  });
                  onUserUpdate(res.user);
                }}
                className="text-xs text-red-600 font-semibold flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> Remove
              </button>
            ) : (
              <span className="text-xs italic text-slate-400">Not set</span>
            )}
          </div>
          {!user.security.recoveryEmailVerified ? (
            <div className="space-y-2">
              <div className="flex gap-2">
                <input
                  value={recEmail}
                  onChange={(e) => setRecEmail(e.target.value)}
                  placeholder="recovery@email.com"
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await apiFetch('/api/security/recovery-email/send-otp', {
                        method: 'POST',
                        body: JSON.stringify({ email: recEmail.trim() }),
                      });
                      setRecOtpPreview(res.sandboxOtpPreview);
                      showToast('OTP sent to recovery email.', 'info');
                    } catch (err: any) {
                      showToast(err.message, 'error');
                    }
                  }}
                  className="px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold"
                >
                  Send OTP
                </button>
              </div>
              {recOtpPreview && (
                <div className="space-y-2">
                  <p className="text-xs bg-sky-50 border border-sky-200 rounded px-2.5 py-1.5 text-sky-900">
                    OTP Code: <strong className="font-mono-tabular">{recOtpPreview}</strong>
                  </p>
                  <div className="flex gap-2">
                    <input
                      value={recOtp}
                      onChange={(e) => setRecOtp(e.target.value)}
                      placeholder="Enter OTP"
                      className="flex-1 px-3 py-2 rounded-lg border border-slate-300 font-mono-tabular text-xs"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const res = await apiFetch<{ user: UserPublic }>('/api/security/recovery-email/verify', {
                            method: 'POST',
                            body: JSON.stringify({ email: recEmail.trim(), otp: recOtp.trim() }),
                          });
                          onUserUpdate(res.user);
                          setRecOtpPreview('');
                          showToast('Recovery Email verified!', 'success');
                        } catch (err: any) {
                          showToast(err.message, 'error');
                        }
                      }}
                      className="px-3 py-2 rounded-lg bg-[#0055FF] text-white text-xs font-bold"
                    >
                      Verify
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-emerald-700 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Active: {user.security.recoveryEmail}
            </p>
          )}
        </div>

        {/* Authenticator App */}
        <div className="nova-card p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-[#0055FF]">
                <QrCode className="w-4 h-4" />
              </div>
              <div>
                <span className="text-sm font-bold italic text-[#0A0F1C] block leading-tight">
                  Authenticator App
                </span>
                <span className="text-[11px] italic text-slate-500">
                  {user.security.authenticatorEnabled
                    ? 'Active · 6-digit TOTP verification enabled'
                    : 'Pair with Google Authenticator or Authy'}
                </span>
              </div>
            </div>
            {user.security.authenticatorEnabled ? (
              <button
                type="button"
                onClick={async () => {
                  const res = await apiFetch<{ user: UserPublic }>('/api/security/remove-method', {
                    method: 'POST',
                    body: JSON.stringify({ method: 'authenticator' }),
                  });
                  onUserUpdate(res.user);
                  showToast('Authenticator App removed.', 'info');
                }}
                className="px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-xs text-red-600 font-bold italic"
              >
                Remove
              </button>
            ) : (
              <button
                type="button"
                disabled={authLoadingSetup}
                onClick={startAuthenticatorSetup}
                className="px-3.5 py-2 rounded-xl bg-[#0055FF] hover:bg-[#0041C4] text-white text-xs font-bold italic inline-flex items-center gap-1.5 shadow-sm"
              >
                {authLoadingSetup && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Enable</span>
              </button>
            )}
          </div>
        </div>

        {/* Security Question */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
          <span className="text-sm font-bold italic text-slate-900 block">Security Question</span>
          <input
            value={secQ}
            onChange={(e) => setSecQ(e.target.value)}
            placeholder="e.g. What is your first project name?"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
          />
          <input
            value={secA}
            onChange={(e) => setSecA(e.target.value)}
            placeholder="Answer"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
          />
          <button
            type="button"
            onClick={async () => {
              try {
                const res = await apiFetch<{ user: UserPublic }>('/api/security/question', {
                  method: 'POST',
                  body: JSON.stringify({ question: secQ, answer: secA }),
                });
                onUserUpdate(res.user);
                setSecA('');
                showToast('Security question saved!', 'success');
              } catch (err: any) {
                showToast(err.message, 'error');
              }
            }}
            className="px-4 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold italic"
          >
            Save Question
          </button>
        </div>

        {/* Backup Codes & Passkey */}
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold italic text-slate-900">Backup Codes</span>
              <span className="text-xs font-mono-tabular text-slate-500">{user.security.backupCodesCount} left</span>
            </div>
            <button
              type="button"
              onClick={async () => {
                const res = await apiFetch<{ codes: string[]; user: UserPublic }>('/api/security/backup-codes', { method: 'POST' });
                setBackupCodes(res.codes);
                onUserUpdate(res.user);
              }}
              className="w-full py-1.5 rounded-lg border border-slate-300 text-xs font-bold italic"
            >
              Generate Codes
            </button>
            {backupCodes.length > 0 && (
              <div className="grid grid-cols-2 gap-1 text-[11px] font-mono-tabular bg-slate-50 p-2 rounded">
                {backupCodes.map((c) => <span key={c}>{c}</span>)}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold italic text-slate-900">Passkey</span>
              <span className="text-xs italic text-slate-500">{user.security.passkeyEnabled ? 'Active' : 'Off'}</span>
            </div>
            <button
              type="button"
              onClick={async () => {
                const res = await apiFetch<{ user: UserPublic }>('/api/security/passkey', {
                  method: 'POST',
                  body: JSON.stringify({ enabled: !user.security.passkeyEnabled }),
                });
                onUserUpdate(res.user);
                showToast('Passkey preference updated.', 'success');
              }}
              className="w-full py-1.5 rounded-lg border border-slate-300 text-xs font-bold italic"
            >
              {user.security.passkeyEnabled ? 'Disable Passkey' : 'Enable Passkey'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Subpage: Dedicated Authenticator App Setup (QR + Manual Setup Key + TOTP Verify)
  if (sub === 'authenticator_setup') {
    return (
      <div className="space-y-5 pb-28">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              if (authStep === 'verify') {
                setAuthStep('qr');
                setAuthError('');
              } else {
                setSub('security');
              }
            }}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold italic text-[#0A0F1C] inline-flex items-center gap-1.5 shadow-sm"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{authStep === 'verify' ? 'Back to QR Code' : dict.back}</span>
          </button>
          <span className="font-mono-tabular text-[11px] font-bold text-slate-500">
            Step {authStep === 'qr' ? '1' : '2'} / 2
          </span>
        </div>

        <div className="nova-card-elevated p-6 sm:p-8 max-w-md mx-auto space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 text-[#0055FF] flex items-center justify-center mx-auto">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold italic text-[#0A0F1C]">
              Set Up Authenticator App
            </h2>
            <p className="text-xs italic text-slate-500 max-w-xs mx-auto leading-relaxed">
              {authStep === 'qr'
                ? 'Scan the QR code with your Authenticator App to enable.'
                : 'Enter the 6-digit Authentication Code from your Authenticator App to verify and enable.'}
            </p>
          </div>

          {/* Step progress rail */}
          <div className="flex items-center gap-2">
            <div className="h-1.5 flex-1 rounded-full bg-[#0055FF]" />
            <div className={`h-1.5 flex-1 rounded-full transition-colors ${authStep === 'verify' ? 'bg-[#0055FF]' : 'bg-slate-200'}`} />
          </div>

          {authStep === 'qr' ? (
            <div className="space-y-5">
              {!authShowManual ? (
                <div className="flex flex-col items-center space-y-4">
                  <div className="p-4 bg-white rounded-2xl border-2 border-slate-200 shadow-sm">
                    {authOtpUrl ? (
                      <QRCodeSVG value={authOtpUrl} size={196} level="M" includeMargin />
                    ) : (
                      <div className="w-[196px] h-[196px] flex items-center justify-center">
                        <Loader2 className="w-7 h-7 animate-spin text-[#0055FF]" />
                      </div>
                    )}
                  </div>
                  <p className="text-xs font-semibold italic text-slate-600 text-center">
                    Scan the QR code with your Authenticator App to enable.
                  </p>
                </div>
              ) : (
                <div className="space-y-3 rounded-2xl border border-blue-200 bg-blue-50/50 p-4">
                  <p className="text-xs font-bold italic text-[#0A0F1C] text-center">
                    Enter this Setup Key manually in your Authenticator App
                  </p>
                  <div className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl px-3.5 py-3">
                    <code className="font-mono-tabular text-sm sm:text-base font-bold tracking-[0.14em] text-[#0A0F1C] break-all">
                      {authSecret}
                    </code>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(authSecret).catch(() => {});
                        setAuthKeyCopied(true);
                        showToast('Setup Key copied!', 'success');
                        setTimeout(() => setAuthKeyCopied(false), 1800);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#0055FF] hover:bg-[#0041C4] text-white text-xs font-bold italic inline-flex items-center gap-1 shrink-0"
                    >
                      {authKeyCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{authKeyCopied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <p className="text-[11px] italic text-slate-500 text-center">
                    Account: <span className="font-mono-tabular font-semibold text-slate-700">NoVa.Exe:{user.username}</span> · Time-based (30s)
                  </p>
                </div>
              )}

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => setAuthShowManual((v) => !v)}
                  className="w-full py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold italic text-[#0A0F1C] inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  {authShowManual ? <QrCode className="w-3.5 h-3.5 text-[#0055FF]" /> : <KeyRound className="w-3.5 h-3.5 text-[#0055FF]" />}
                  <span>{authShowManual ? 'Show QR Code Instead' : "Can't Scan QR Code?"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAuthError('');
                    setAuthStep('verify');
                  }}
                  className="w-full py-3 rounded-xl bg-[#0055FF] hover:bg-[#0041C4] text-white text-sm font-bold italic shadow-[0_8px_20px_rgba(0,85,255,0.28)] transition-all"
                >
                  Next
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleVerifyAuthenticator} className="space-y-4">
              <div>
                <label className="text-xs font-bold italic text-[#0A0F1C] block mb-1.5">
                  Enter the Authentication Code from Your Authenticator
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={authVerifyCode}
                  onChange={(e) => {
                    setAuthVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                    if (authError) setAuthError('');
                  }}
                  placeholder="000000"
                  className="w-full px-4 py-3.5 rounded-xl border-2 border-slate-200 focus:border-[#0055FF] focus:outline-none font-mono-tabular text-center text-2xl font-bold tracking-[0.35em] text-[#0A0F1C]"
                  autoFocus
                />
              </div>

              {authError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold italic text-red-700 text-center">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={authVerifying}
                className="w-full py-3 rounded-xl bg-[#0A0F1C] hover:bg-slate-800 text-white text-sm font-bold italic flex items-center justify-center gap-2 transition-colors"
              >
                {authVerifying && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Verify &amp; Enable Authenticator</span>
              </button>

              <button
                type="button"
                onClick={startAuthenticatorSetup}
                className="w-full py-2 text-[11px] font-bold italic text-[#0055FF] hover:underline"
              >
                Generate a New QR Code / Setup Key
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // Subpage: Reports
  if (sub === 'reports') {
    return (
      <div className="space-y-4 pb-28">
        <button type="button" onClick={() => setSub('menu')} className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold italic inline-flex items-center gap-1">
          <ArrowLeft className="w-3.5 h-3.5" /> {dict.back}
        </button>

        <h2 className="text-xl font-bold italic text-slate-900">Support Accounts & Reports</h2>

        <div className="grid sm:grid-cols-2 gap-2.5">
          {supportAccounts.map((sa) => (
            <div key={sa.id} className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3 flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <img src={NOVA_SUPPORT_BADGE} alt={sa.name} className="w-9 h-9 rounded-full object-cover bg-white border border-emerald-200" />
                <div className="min-w-0">
                  <p className="text-xs font-bold italic text-slate-900 truncate">{sa.name}</p>
                  <p className="text-[11px] text-emerald-800 truncate">{sa.supportSpecialty}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setReportTarget(sa.username);
                  showToast(`Selected @${sa.username} for report.`, 'info');
                }}
                className="text-[11px] font-bold text-[#0055FF] shrink-0"
              >
                Select
              </button>
            </div>
          ))}
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await apiFetch('/api/reports', {
                method: 'POST',
                body: JSON.stringify({
                  subject: reportSubject.trim(),
                  message: reportMessage.trim(),
                  targetSupportUsername: reportTarget,
                }),
              });
              setReportSubject('');
              setReportMessage('');
              await loadReports();
              showToast('Report submitted to Support Desk!', 'success');
            } catch (err: any) {
              showToast(err.message, 'error');
            }
          }}
          className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3"
        >
          <input
            value={reportSubject}
            onChange={(e) => setReportSubject(e.target.value)}
            placeholder="Report Subject"
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
            required
          />
          <textarea
            value={reportMessage}
            onChange={(e) => setReportMessage(e.target.value)}
            rows={3}
            placeholder="Describe your issue or payment report..."
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
            required
          />
          <button type="submit" className="w-full py-2.5 rounded-xl bg-[#0055FF] text-white text-xs font-bold italic">
            Submit Report
          </button>
        </form>

        <div className="space-y-2.5">
          {myReports.map((r) => (
            <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold italic text-sm text-slate-900">{r.subject}</span>
                <span className={`text-[11px] font-bold italic ${r.status === 'Pending' ? 'text-amber-600' : 'text-emerald-600'}`}>
                  {r.status}
                </span>
              </div>
              <p className="text-xs text-slate-600">{r.message}</p>
              {r.reply && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950">
                  <strong className="italic">Support Reply (@{r.repliedBy}):</strong> {r.reply}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-28">
      {/* Profile Picture + Name + Username */}
      <div className="nova-card p-6 flex flex-col items-center text-center space-y-3">
        <div className="relative">
          <div className="w-24 h-24 rounded-full border-2 border-[#0055FF]/30 overflow-hidden bg-slate-100 flex items-center justify-center text-2xl font-bold italic text-slate-700 shadow-sm">
            {user.avatar ? (
              <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
            ) : (
              user.name.slice(0, 2).toUpperCase()
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarFile} />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#0055FF] text-white flex items-center justify-center shadow border-2 border-white"
            aria-label="Change Profile Picture"
          >
            <Camera className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-0.5">
          <h2 className="text-lg font-bold italic text-[#0A0F1C] inline-flex items-center justify-center gap-1.5">
            <span>{user.name}</span>
            {user.blueBadge && (
              <BadgeCheck className="w-5 h-5 text-[#0055FF] shrink-0" aria-label="Verified" />
            )}
          </h2>
          <p className="text-xs font-mono-tabular text-slate-500">@{user.username}</p>
        </div>

        <div className="w-full max-w-xs space-y-2.5">
          <div>
            <label className="text-[11px] font-semibold italic text-slate-500">Display Name (7-day cooldown)</label>
            <input
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="mt-0.5 w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-[#0055FF] focus:outline-none text-sm text-center font-semibold"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold italic text-slate-500">Username (60-day cooldown)</label>
            <input
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              className="mt-0.5 w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-[#0055FF] focus:outline-none text-sm text-center font-mono-tabular"
            />
          </div>
          <button
            type="button"
            onClick={handleSaveProfile}
            className="w-full py-2.5 rounded-xl bg-[#0A0F1C] hover:bg-slate-800 text-white text-xs font-bold italic transition-colors"
          >
            Save Profile Info
          </button>
        </div>
      </div>

      {/* Account Secret Code (Moved from Home to Settings with Google/Password Verification) */}
      <div className="nova-card p-5 space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-[#0055FF] shrink-0">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold italic text-[#0A0F1C]">Account Secret Code</h3>
              <p className="text-[11px] italic text-slate-500">
                {isGoogleUser
                  ? 'Google-linked account · Verify with your signup Google account to reveal.'
                  : 'Protected with your account password · Never share publicly.'}
              </p>
            </div>
          </div>
          {secretRevealed && (
            <button
              type="button"
              onClick={() => {
                setSecretRevealed(null);
                setSecretVerifyReady(false);
              }}
              className="px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-bold italic text-slate-600 inline-flex items-center gap-1 hover:bg-slate-50"
            >
              <EyeOff className="w-3 h-3" /> Hide
            </button>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          {secretRevealed ? (
            <>
              <code className="font-mono-tabular text-sm sm:text-base font-bold tracking-wide text-[#0A0F1C]">
                {secretRevealed}
              </code>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(secretRevealed).catch(() => {});
                  setSecretCopied(true);
                  showToast('Secret Code copied!', 'success');
                  setTimeout(() => setSecretCopied(false), 1800);
                }}
                className="px-3 py-1.5 rounded-lg bg-[#0055FF] text-white text-xs font-bold italic inline-flex items-center gap-1"
              >
                {secretCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{secretCopied ? 'Copied' : 'Copy'}</span>
              </button>
            </>
          ) : (
            <>
              <div className="font-mono-tabular text-sm font-bold tracking-[0.22em] text-slate-400 select-none blur-[4px]">
                NVS-XXXX-XXXXX
              </div>
              {isGoogleUser && secretVerifyReady ? (
                <button
                  type="button"
                  disabled={secretLoading}
                  onClick={() => setGoogleVerifyOpen(true)}
                  className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:border-[#0055FF] text-[#0A0F1C] text-xs font-bold italic inline-flex items-center gap-2 shadow-sm transition-colors"
                >
                  {secretLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0055FF]" /> : <GoogleGLogo className="w-4 h-4" />}
                  <span>Verify</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (isGoogleUser) {
                      setSecretVerifyReady(true);
                    } else {
                      setSecretPassInput('');
                      setSecretPassModalOpen(true);
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#0055FF] hover:bg-[#0041C4] text-white text-xs font-bold italic inline-flex items-center gap-1.5 shadow-sm transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Show Code</span>
                </button>
              )}
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <span className="text-[11px] italic text-slate-500">
            {isGoogleUser && secretVerifyReady && !secretRevealed
              ? 'Tap Verify and select the Google account used to sign up.'
              : 'Rotating automatically updates every active project endpoint.'}
          </span>
          <button
            type="button"
            disabled={user.secretRequestPending}
            onClick={handleRequestSecretRotation}
            className="text-[11px] font-bold italic text-[#0055FF] hover:underline disabled:text-slate-400 inline-flex items-center gap-1"
          >
            <RefreshCw className="w-3 h-3" />
            <span>{user.secretRequestPending ? 'Rotation Request Pending' : 'Request Admin for New Code'}</span>
          </button>
        </div>
      </div>

      {/* Menu List */}
      <div className="nova-card divide-y divide-slate-100 overflow-hidden">
        {[
          { icon: Lock, label: 'Password', action: () => setPassPopupOpen(true) },
          { icon: Laptop, label: dict.devices, action: () => setSub('devices') },
          { icon: Crown, label: dict.premiumAndCurrency, action: () => setSub('store') },
          { icon: Shield, label: dict.security2fa, action: () => setSub('security') },
          { icon: Globe, label: dict.language, action: onOpenLanguage },
          { icon: Headphones, label: dict.support, action: onOpenSupportChat },
          { icon: FileWarning, label: dict.reports, action: () => setSub('reports') },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={item.action}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 transition-colors"
          >
            <span className="flex items-center gap-3 text-sm font-bold italic text-slate-800">
              <item.icon className="w-4 h-4 text-[#0055FF]" />
              <span>{item.label}</span>
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
        ))}

        <button
          type="button"
          onClick={onLogout}
          className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-red-50 transition-colors text-red-600"
        >
          <span className="flex items-center gap-3 text-sm font-bold italic">
            <LogOut className="w-4 h-4" />
            <span>{dict.logout}</span>
          </span>
        </button>
      </div>

      {/* Password Options Popup */}
      {passPopupOpen && (
        <div className="fixed inset-0 z-[110] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="animate-fade-scale w-full max-w-xs bg-white rounded-2xl border border-slate-200 shadow-2xl p-5 space-y-2.5">
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-base font-bold italic text-slate-900">Password Options</h3>
              <button type="button" onClick={() => setPassPopupOpen(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setPassPopupOpen(false);
                setSub('password_change');
              }}
              className="w-full py-2.5 rounded-xl bg-[#0055FF] text-white text-xs font-bold italic flex items-center justify-center gap-1.5"
            >
              <KeyRound className="w-3.5 h-3.5" /> Change Password
            </button>
            <button
              type="button"
              onClick={() => {
                setPassPopupOpen(false);
                setSub('password_forgot');
              }}
              className="w-full py-2.5 rounded-xl border border-slate-300 text-slate-800 text-xs font-bold italic flex items-center justify-center gap-1.5"
            >
              <Mail className="w-3.5 h-3.5" /> Forgot Password (Email OTP)
            </button>
          </div>
        </div>
      )}

      {/* Circle Profile Picture Crop Modal */}
      {cropSrc && (
        <div className="fixed inset-0 z-[115] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="animate-fade-scale w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4 text-center">
            <h3 className="text-base font-bold italic text-slate-900">Crop Profile Picture</h3>
            <div className="w-44 h-44 mx-auto rounded-full overflow-hidden border-2 border-[#0055FF] bg-slate-100 flex items-center justify-center">
              <img
                ref={imgRef}
                src={cropSrc}
                alt="Crop preview"
                style={{ transform: `scale(${cropZoom})` }}
                className="w-full h-full object-cover transition-transform"
              />
            </div>
            <input
              type="range"
              min={1}
              max={2.4}
              step={0.05}
              value={cropZoom}
              onChange={(e) => setCropZoom(Number(e.target.value))}
              className="w-full accent-[#0055FF]"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCropSrc(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold italic"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveCroppedAvatar}
                className="flex-1 py-2.5 rounded-xl bg-[#0055FF] text-white text-xs font-bold italic"
              >
                Save Avatar
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Password Verification Modal for Secret Code */}
      {secretPassModalOpen && (
        <div className="fixed inset-0 z-[115] bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleRevealWithPassword}
            className="animate-fade-scale w-full max-w-xs bg-white rounded-2xl border border-slate-200 shadow-2xl p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold italic text-[#0A0F1C]">Verify Password</h3>
              <button type="button" onClick={() => setSecretPassModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs italic text-slate-500">
              Enter your account password to reveal your Secret Code.
            </p>
            <input
              type="password"
              value={secretPassInput}
              onChange={(e) => setSecretPassInput(e.target.value)}
              placeholder="Account password"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0055FF] focus:outline-none text-sm"
              required
              autoFocus
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSecretPassModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold italic"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={secretLoading}
                className="flex-1 py-2.5 rounded-xl bg-[#0055FF] hover:bg-[#0041C4] text-white text-xs font-bold italic flex items-center justify-center gap-1"
              >
                {secretLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Verify</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Google Account Picker Modal for Secret Code Verification */}
      <GoogleAccountPicker
        open={googleVerifyOpen}
        title="Verify with Google"
        subtitle="Select the Google account you signed up with to reveal your Secret Code."
        onSelect={handleRevealWithGoogle}
        onClose={() => setGoogleVerifyOpen(false)}
      />
    </div>
  );
}
