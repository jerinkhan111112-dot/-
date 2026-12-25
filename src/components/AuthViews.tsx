import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  KeyRound,
  Loader2,
  Lock,
  QrCode,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import type { LangCode, UserPublic } from '../types';
import { apiFetch, setAuthToken } from '../lib/api';
import { getDict } from '../lib/i18n';
import { NOVA_COIN, NovaHeader } from './NovaUI';
import { GoogleAccountPicker, GoogleGLogo, type SavedGoogleAccount } from './GoogleAccountPicker';

interface AuthViewsProps {
  lang: LangCode;
  onSuccess: (token: string, user: UserPublic) => void;
  onBackHome: () => void;
  onOpenLanguage: () => void;
  showToast: (msg: string, variant?: 'info' | 'success' | 'warning' | 'error' | 'freeze', italic?: boolean) => void;
}

interface NvrePlan {
  id: string;
  title: string;
  priceTk: number;
  keys: number;
  subtitle: string;
}

export function AuthViews({
  lang,
  onSuccess,
  onBackHome,
  onOpenLanguage,
  showToast,
}: AuthViewsProps) {
  const dict = getDict(lang);
  const [tab, setTab] = useState<'login' | 'signup'>('login');
  const [subView, setSubView] = useState<'auth' | 'nvre' | 'quick' | '2fa'>('auth');

  // Login state
  const [loginId, setLoginId] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loading, setLoading] = useState(false);

  // Signup state — preserved across NVRE portal navigation!
  const [username, setUsername] = useState('');
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [fullName, setFullName] = useState('');
  const [supportEmail, setSupportEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [nvreKey, setNvreKey] = useState('');
  const [agreedTerms, setAgreedTerms] = useState(false);

  // Terms modal
  const [termsOpen, setTermsOpen] = useState(false);
  const [termsScrolledBottom, setTermsScrolledBottom] = useState(false);
  const termsScrollRef = useRef<HTMLDivElement | null>(null);

  // PAID NVRE Portal state
  const [nvrePlans, setNvrePlans] = useState<NvrePlan[]>([]);
  const [selectedNvrePlan, setSelectedNvrePlan] = useState<string>('nvre-single');
  const [paymentCode, setPaymentCode] = useState('');
  const [verifiedNvreKey, setVerifiedNvreKey] = useState<string | null>(null);
  const [nvreCopied, setNvreCopied] = useState(false);
  const [nvreBusy, setNvreBusy] = useState(false);

  // Real Google Account Picker modal
  const [googleOpen, setGoogleOpen] = useState(false);

  // Forgot Password modal
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState<'find' | 'otp' | 'reset'>('find');
  const [forgotUsername, setForgotUsername] = useState('');
  const [forgotMaskedEmail, setForgotMaskedEmail] = useState('');
  const [forgotEmailInput, setForgotEmailInput] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');
  const [forgotPreviewOtp, setForgotPreviewOtp] = useState('');
  const [forgotNewPass, setForgotNewPass] = useState('');

  // Quick Login state
  const [quickCode, setQuickCode] = useState('');
  const [quickRequestId, setQuickRequestId] = useState<string | null>(null);
  const [quickStatus, setQuickStatus] = useState<'idle' | 'waiting' | 'denied'>('idle');

  // 2FA challenge state
  const [twoFaData, setTwoFaData] = useState<any>(null);
  const [twoFaMethod, setTwoFaMethod] = useState<'emailOtp' | 'authenticator' | 'backupCode' | 'securityQuestion' | 'passkey'>('emailOtp');
  const [twoFaValue, setTwoFaValue] = useState('');

  const allSignupFilled = Boolean(
    username.trim() &&
      fullName.trim() &&
      supportEmail.trim() &&
      phone.trim() &&
      password.trim() &&
      nvreKey.trim()
  );

  // Load paid NVRE plans when portal opens
  useEffect(() => {
    if (subView === 'nvre') {
      apiFetch<{ plans: NvrePlan[] }>('/api/nvre/plans')
        .then((res) => setNvrePlans(res.plans))
        .catch(() => {});
    }
  }, [subView]);

  // Debounced server-side username check
  useEffect(() => {
    if (tab !== 'signup' || !username.trim()) {
      setUsernameStatus('idle');
      setSuggestions([]);
      return;
    }
    setUsernameStatus('checking');
    const t = setTimeout(async () => {
      try {
        const res = await apiFetch<{ available: boolean; suggestions: string[] }>(
          '/api/auth/check-username',
          { method: 'POST', body: JSON.stringify({ username: username.trim() }) }
        );
        if (res.available) {
          setUsernameStatus('available');
          setSuggestions([]);
        } else {
          setUsernameStatus('taken');
          setSuggestions(res.suggestions || []);
        }
      } catch {
        setUsernameStatus('idle');
      }
    }, 320);
    return () => clearTimeout(t);
  }, [username, tab]);

  // Poll quick login approval status
  useEffect(() => {
    if (!quickRequestId || quickStatus !== 'waiting') return;
    const interval = setInterval(async () => {
      try {
        const res = await apiFetch(`/api/auth/quick-login/status/${quickRequestId}`);
        if (res.status === 'approved' && res.token && res.user) {
          clearInterval(interval);
          setAuthToken(res.token);
          showToast('Quick Login approved! Welcome back.', 'success', true);
          onSuccess(res.token, res.user);
        } else if (res.status === 'denied') {
          clearInterval(interval);
          setQuickStatus('denied');
          showToast('Login request was denied from the primary device.', 'error', true);
        }
      } catch {
        // ignore transient poll
      }
    }, 1500);
    return () => clearInterval(interval);
  }, [quickRequestId, quickStatus, onSuccess, showToast]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier: loginId.trim(), password: loginPass }),
      });
      if (res.requires2FA) {
        setTwoFaData(res);
        setTwoFaMethod(res.methods?.authenticator ? 'authenticator' : 'emailOtp');
        setSubView('2fa');
        showToast('2-Step Verification required to complete login.', 'info');
      } else {
        setAuthToken(res.token);
        showToast(`Welcome back, ${res.user.name}!`, 'success', true);
        onSuccess(res.token, res.user);
      }
    } catch (err: any) {
      showToast(err.message, 'error', true);
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allSignupFilled) {
      showToast('Please fill all signup fields first.', 'warning');
      return;
    }
    if (!agreedTerms) {
      showToast('Please agree with Terms & Conditions of NoVa.Exe.', 'warning');
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({
          username: username.trim(),
          name: fullName.trim(),
          email: supportEmail.trim(),
          phone: phone.trim(),
          password,
          nvreKey: nvreKey.trim(),
          agreedTerms: true,
        }),
      });
      setAuthToken(res.token);
      showToast('Account created & logged in successfully!', 'success', true);
      onSuccess(res.token, res.user);
    } catch (err: any) {
      if (err.data?.suggestions) {
        setUsernameStatus('taken');
        setSuggestions(err.data.suggestions);
      }
      showToast(err.message, 'error', true);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyPaidNvre = async (e: React.FormEvent) => {
    e.preventDefault();
    setNvreBusy(true);
    try {
      const res = await apiFetch<{ key: string; planLabel: string }>('/api/nvre/purchase-verify', {
        method: 'POST',
        body: JSON.stringify({ paymentCode: paymentCode.trim() }),
      });
      setVerifiedNvreKey(res.key);
      setNvreKey(res.key);
      showToast(`Paid NVRE Key verified & auto-filled!`, 'success', true);
    } catch (err: any) {
      showToast(err.message, 'error', true);
    } finally {
      setNvreBusy(false);
    }
  };

  const handleGoogleAccountSelected = async (account: SavedGoogleAccount) => {
    setGoogleOpen(false);
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/google', {
        method: 'POST',
        body: JSON.stringify({ email: account.email, name: account.name }),
      });
      setAuthToken(res.token);
      showToast(`Signed in as ${res.user.email}`, 'success', true);
      onSuccess(res.token, res.user);
    } catch (err: any) {
      showToast(err.message, 'error', true);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/quick-login/request', {
        method: 'POST',
        body: JSON.stringify({ code: quickCode.trim() }),
      });
      setQuickRequestId(res.requestId);
      setQuickStatus('waiting');
      showToast('Approval request sent to your signed-in device.', 'info');
    } catch (err: any) {
      showToast(err.message, 'error', true);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/verify-2fa', {
        method: 'POST',
        body: JSON.stringify({
          userId: twoFaData.userId,
          method: twoFaMethod,
          value: twoFaValue.trim(),
        }),
      });
      setAuthToken(res.token);
      showToast('2FA verified! Logged in successfully.', 'success', true);
      onSuccess(res.token, res.user);
    } catch (err: any) {
      showToast(err.message, 'error', true);
    } finally {
      setLoading(false);
    }
  };

  const handleTermsScroll = () => {
    const el = termsScrollRef.current;
    if (!el) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 16) {
      setTermsScrolledBottom(true);
    }
  };

  // Dedicated PAID NVRE Key Portal (NO free key giveaways!)
  if (subView === 'nvre') {
    return (
      <div className="min-h-screen nova-app-bg flex flex-col">
        <NovaHeader
          user={null}
          lang={lang}
          showBack
          onBack={() => setSubView('auth')}
          onOpenLanguage={onOpenLanguage}
          title="Paid NVRE Key Portal"
        />
        <main className="flex-1 flex items-center justify-center p-4 py-8">
          <div className="w-full max-w-xl nova-card-elevated rounded-3xl overflow-hidden">
            <div className="bg-[#0A0F1C] px-5 py-3.5 flex items-center justify-between text-white">
              <div className="flex items-center gap-2 text-xs font-semibold italic">
                <Lock className="w-4 h-4 text-sky-400" />
                <span>nvre-store.nova.exe/checkout</span>
              </div>
              <span className="text-[11px] font-bold text-amber-400 tracking-wider font-mono-tabular">
                PAID LICENSE
              </span>
            </div>

            <div className="p-6 space-y-5">
              <div className="text-center">
                <h2 className="text-2xl font-extrabold italic text-[#0A0F1C]">
                  Purchase NoVa.Exe NVRE Key
                </h2>
                <p className="text-xs text-slate-600 italic mt-1 max-w-sm mx-auto">
                  NVRE registration keys are strictly paid one-time licenses. Select a plan below and redeem your Admin-issued Payment Voucher or paid NVRE Key.
                </p>
              </div>

              <div className="grid sm:grid-cols-3 gap-2.5">
                {nvrePlans.map((plan) => {
                  const selected = selectedNvrePlan === plan.id;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setSelectedNvrePlan(plan.id)}
                      className={`text-left p-3.5 rounded-2xl border transition-all ${
                        selected
                          ? 'border-[#0055FF] bg-blue-50/70 shadow-sm'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <img src={NOVA_COIN} alt="Paid" className="w-5 h-5 object-contain" />
                        <span className="font-mono-tabular text-sm font-extrabold text-[#0A0F1C]">
                          {plan.priceTk} Tk
                        </span>
                      </div>
                      <p className="text-xs font-bold italic text-[#0A0F1C] mt-2 leading-snug">
                        {plan.title}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1">{plan.subtitle}</p>
                    </button>
                  );
                })}
              </div>

              {verifiedNvreKey ? (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-2.5">
                  <p className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
                    Paid NVRE Key Verified & Ready
                  </p>
                  <div className="font-mono-tabular text-xl font-extrabold text-[#0A0F1C] tracking-wider select-all">
                    {verifiedNvreKey}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(verifiedNvreKey).catch(() => {});
                      setNvreCopied(true);
                      setTimeout(() => setNvreCopied(false), 1600);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-emerald-200 text-xs font-bold text-emerald-700"
                  >
                    {nvreCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{nvreCopied ? 'Copied Key' : 'Copy Paid NVRE Key'}</span>
                  </button>
                </div>
              ) : (
                <form onSubmit={handleVerifyPaidNvre} className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <div className="flex items-center gap-2 text-xs font-bold italic text-[#0A0F1C]">
                    <CreditCard className="w-4 h-4 text-[#0055FF]" />
                    <span>Enter Paid Purchase Voucher / Paid NVRE Key</span>
                  </div>
                  <input
                    value={paymentCode}
                    onChange={(e) => setPaymentCode(e.target.value.toUpperCase())}
                    placeholder="NPAY-XXXX-XXXX or NVRE-XXXX-XXXX-XXXX"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white font-mono-tabular text-sm focus:outline-none focus:border-[#0055FF]"
                    required
                  />
                  <button
                    type="submit"
                    disabled={nvreBusy}
                    className="w-full py-3 rounded-xl bg-[#0055FF] hover:bg-[#0041C4] text-white text-sm font-bold italic flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {nvreBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Verify Paid Purchase & Unlock Key</span>
                  </button>
                  <p className="text-[11px] text-slate-500 italic text-center">
                    Need a paid key voucher? Contact Admin or NoVa.Exe Support after payment. Admin issues verified keys inside Admin Panel &rarr; NVRE Keys.
                  </p>
                </form>
              )}

              <button
                type="button"
                onClick={() => setSubView('auth')}
                className="w-full py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0A0F1C] text-xs font-bold italic inline-flex items-center justify-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Sign Up (Keep All Form Fields)</span>
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Quick Login View
  if (subView === 'quick') {
    return (
      <div className="min-h-screen nova-app-bg flex flex-col">
        <NovaHeader
          user={null}
          lang={lang}
          showBack
          onBack={() => {
            setSubView('auth');
            setQuickStatus('idle');
            setQuickRequestId(null);
          }}
          onOpenLanguage={onOpenLanguage}
          title="Quick Login"
        />
        <main className="flex-1 flex items-center justify-center p-4">
          <div className="w-full max-w-md nova-card-elevated rounded-3xl p-7 space-y-5">
            <div className="text-center">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 text-[#0055FF] flex items-center justify-center mx-auto mb-3">
                <QrCode className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-extrabold italic text-[#0A0F1C]">Quick Login</h2>
              <p className="text-xs text-slate-600 italic mt-1">
                Scan QR code or type the 5-digit pairing key from Settings &rarr; Devices &rarr; Add New Device.
              </p>
            </div>

            {quickStatus === 'waiting' ? (
              <div className="p-5 rounded-2xl bg-blue-50 border border-blue-200 text-center space-y-2">
                <Loader2 className="w-6 h-6 animate-spin text-[#0055FF] mx-auto" />
                <p className="text-sm font-bold italic text-[#0A0F1C]">
                  Waiting for approval on your signed-in device...
                </p>
                <p className="text-xs text-slate-600 italic">
                  Tap &ldquo;Success Login&rdquo; on the popup inside your primary session.
                </p>
              </div>
            ) : (
              <form onSubmit={handleQuickLoginSubmit} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 italic">
                    Pairing Key / QR Payload
                  </label>
                  <input
                    value={quickCode}
                    onChange={(e) => setQuickCode(e.target.value)}
                    placeholder="e.g. 48291"
                    className="mt-1.5 w-full px-4 py-3 rounded-xl border border-slate-300 font-mono-tabular text-center text-lg font-bold tracking-widest focus:outline-none focus:border-[#0055FF]"
                    required
                  />
                </div>
                {quickStatus === 'denied' && (
                  <p className="text-xs text-red-600 italic text-center font-medium">
                    Previous request was denied. Try again with a new pairing key.
                  </p>
                )}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-[#0055FF] hover:bg-[#0041C4] text-white text-sm font-bold italic flex items-center justify-center gap-2"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Request Login Approval</span>
                </button>
              </form>
            )}
          </div>
        </main>
      </div>
    );
  }

  // 2FA Verify Account View
  if (subView === '2fa' && twoFaData) {
    const methodList = [
      { id: 'authenticator', label: 'Authenticator', enabled: twoFaData.methods?.authenticator },
      { id: 'emailOtp', label: 'Email OTP', enabled: twoFaData.methods?.emailOtp },
      { id: 'backupCode', label: 'Backup Code', enabled: twoFaData.methods?.backupCode },
      { id: 'securityQuestion', label: 'Security Question', enabled: twoFaData.methods?.securityQuestion },
      { id: 'passkey', label: 'Passkey', enabled: twoFaData.methods?.passkey },
    ].filter((m) => m.enabled);

    return (
      <div className="min-h-screen nova-app-bg flex flex-col">
        <NovaHeader
          user={null}
          lang={lang}
          showBack
          onBack={() => setSubView('auth')}
          onOpenLanguage={onOpenLanguage}
          title="Verify Your Account"
        />
        <main className="flex-1 flex items-center justify-center p-4">
          <div className="w-full max-w-md nova-card-elevated rounded-3xl p-7 space-y-4">
            <div className="text-center">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center mx-auto mb-2">
                <ShieldCheck className="w-6 h-6 text-[#0055FF]" />
              </div>
              <h2 className="text-xl font-extrabold italic text-[#0A0F1C]">Verify Your Account</h2>
              <p className="text-xs text-slate-600 italic mt-1">
                2-Step Verification is enabled for @{twoFaData.username}.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 justify-center">
              {methodList.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setTwoFaMethod(m.id as any);
                    setTwoFaValue('');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    twoFaMethod === m.id
                      ? 'bg-[#0055FF] text-white border-[#0055FF]'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            {twoFaMethod === 'emailOtp' && twoFaData.sandboxOtpPreview && (
              <div className="text-xs bg-sky-50 border border-sky-200 rounded-xl px-3 py-2 text-sky-900 font-medium">
                Verification OTP: <span className="font-mono-tabular font-bold">{twoFaData.sandboxOtpPreview}</span>
              </div>
            )}
            {twoFaMethod === 'securityQuestion' && twoFaData.securityQuestion && (
              <p className="text-xs italic text-slate-700 font-medium">{twoFaData.securityQuestion}</p>
            )}
            <form onSubmit={handleVerify2FA} className="space-y-3">
              <input
                value={twoFaValue}
                onChange={(e) => setTwoFaValue(e.target.value)}
                placeholder={
                  twoFaMethod === 'authenticator'
                    ? 'Enter 6-digit app code'
                    : twoFaMethod === 'emailOtp'
                    ? 'Enter 6-digit OTP'
                    : 'Enter verification value'
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono-tabular text-center tracking-widest focus:outline-none focus:border-[#0055FF]"
                required
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-[#0055FF] text-white text-sm font-bold italic hover:bg-[#0041C4]"
              >
                Verify & Sign In
              </button>
            </form>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen nova-grid-bg flex flex-col">
      <NovaHeader
        user={null}
        lang={lang}
        showBack
        onBack={onBackHome}
        onOpenLanguage={onOpenLanguage}
        title={tab === 'login' ? 'Login' : 'Create Account'}
      />

      <main className="flex-1 flex items-center justify-center p-4 py-8">
        <div className="w-full max-w-md nova-card-elevated rounded-3xl p-6 sm:p-8">
          {/* Segmented Tab */}
          <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-100 mb-6">
            <button
              type="button"
              onClick={() => setTab('login')}
              className={`py-2.5 rounded-xl text-sm font-bold italic transition-all ${
                tab === 'login' ? 'bg-white text-[#0A0F1C] shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {dict.login}
            </button>
            <button
              type="button"
              onClick={() => setTab('signup')}
              className={`py-2.5 rounded-xl text-sm font-bold italic transition-all ${
                tab === 'signup' ? 'bg-white text-[#0A0F1C] shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {dict.signup}
            </button>
          </div>

          {/* Real Google Account Picker Trigger */}
          <button
            type="button"
            onClick={() => setGoogleOpen(true)}
            className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0A0F1C] text-sm font-semibold flex items-center justify-center gap-2.5 transition-colors shadow-xs"
          >
            <GoogleGLogo className="w-4 h-4" />
            <span>{tab === 'login' ? 'Continue with Google' : 'Sign up with Google'}</span>
          </button>

          <div className="flex items-center gap-3 my-5">
            <div className="flex-1 h-px bg-slate-200" />
            <span className="text-[11px] font-semibold italic text-slate-400">or with credentials</span>
            <div className="flex-1 h-px bg-slate-200" />
          </div>

          {tab === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 italic">
                  Username or Phone Number
                </label>
                <input
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  placeholder="Enter username or phone"
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0055FF]"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 italic">
                  Password
                </label>
                <input
                  type="password"
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  placeholder="Enter your password"
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0055FF]"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-[#0055FF] hover:bg-[#0041C4] text-white text-sm font-bold italic flex items-center justify-center gap-2 transition-all shadow-[0_8px_22px_-8px_rgba(0,85,255,0.6)] disabled:opacity-60"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{dict.login}</span>
              </button>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setSubView('quick')}
                  className="py-2.5 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold italic text-slate-700 inline-flex items-center justify-center gap-1.5"
                >
                  <QrCode className="w-3.5 h-3.5 text-[#0055FF]" />
                  <span>Quick Login</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setForgotStep('find');
                    setForgotOpen(true);
                  }}
                  className="py-2.5 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold italic text-slate-700"
                >
                  Forgot Password
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSignup} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 italic">Enter Username</label>
                <div className="relative mt-1">
                  <input
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. nova.developer"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
                      usernameStatus === 'taken'
                        ? 'border-red-400 focus:border-red-500'
                        : usernameStatus === 'available'
                        ? 'border-emerald-400 focus:border-emerald-500'
                        : 'border-slate-300 focus:border-[#0055FF]'
                    }`}
                    required
                  />
                  {usernameStatus === 'checking' && (
                    <Loader2 className="w-4 h-4 animate-spin text-slate-400 absolute right-3 top-3" />
                  )}
                  {usernameStatus === 'available' && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 absolute right-3 top-3" />
                  )}
                </div>
                {usernameStatus === 'taken' && (
                  <div className="mt-1.5 space-y-1">
                    <p className="text-[11px] font-semibold italic text-red-600">
                      Username already exists. Try one of these available suggestions:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {suggestions.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setUsername(s)}
                          className="px-2 py-1 rounded-md bg-blue-50 border border-blue-200 text-[11px] font-mono-tabular font-semibold text-[#0055FF] hover:bg-blue-100"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 italic">Enter Full Name</label>
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0055FF]"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 italic">Enter Your Support Email</label>
                <input
                  type="email"
                  value={supportEmail}
                  onChange={(e) => setSupportEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0055FF]"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 italic">Enter Your Phone Number</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+8801XXXXXXXXX"
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0055FF]"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 italic">Enter Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0055FF]"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 italic flex items-center justify-between">
                  <span>Enter Paid NoVa.Exe NVRE Key</span>
                  <span className="text-[11px] font-bold text-amber-700">Paid License</span>
                </label>
                <input
                  value={nvreKey}
                  onChange={(e) => setNvreKey(e.target.value)}
                  placeholder="NVRE-XXXX-XXXX-XXXX"
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono-tabular text-sm focus:outline-none focus:border-[#0055FF]"
                  required
                />
                <button
                  type="button"
                  onClick={() => setSubView('nvre')}
                  className="mt-1.5 text-xs font-bold italic text-[#0055FF] hover:underline inline-flex items-center gap-1"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Buy NoVa.Exe NVRE Key (Paid)</span>
                </button>
              </div>

              <label
                onClick={(e) => {
                  e.preventDefault();
                  if (!allSignupFilled) {
                    showToast('Fill all fields above before agreeing to Terms & Conditions.', 'warning');
                    return;
                  }
                  setTermsScrolledBottom(false);
                  setTermsOpen(true);
                }}
                className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs select-none cursor-pointer transition-colors ${
                  allSignupFilled
                    ? 'border-slate-300 bg-slate-50 hover:border-[#0055FF]'
                    : 'border-slate-200 bg-slate-50/50 opacity-60'
                }`}
              >
                <input
                  type="checkbox"
                  readOnly
                  checked={agreedTerms}
                  className="w-4 h-4 accent-[#0055FF] pointer-events-none"
                />
                <span className="font-semibold italic text-slate-700">
                  Agree with Terms and Conditions
                </span>
              </label>

              <button
                type="submit"
                disabled={loading || !agreedTerms}
                className="w-full py-2.5 rounded-xl bg-[#0055FF] hover:bg-[#0041C4] text-white text-sm font-bold italic flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Create Account</span>
              </button>
            </form>
          )}
        </div>
      </main>

      {/* Google Account Picker Modal */}
      <GoogleAccountPicker
        open={googleOpen}
        title={tab === 'login' ? 'Choose an account' : 'Sign up with Google'}
        subtitle="to continue to Developer NoVa.Exe"
        onSelect={handleGoogleAccountSelected}
        onClose={() => setGoogleOpen(false)}
      />

      {/* Terms & Conditions Modal (Scroll To Close) */}
      {termsOpen && (
        <div className="fixed inset-0 z-[110] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="animate-fade-scale w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#0055FF] italic">
                Scroll to Close
              </span>
              <button type="button" onClick={() => setTermsOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div
              ref={termsScrollRef}
              onScroll={handleTermsScroll}
              className="p-5 overflow-y-auto nova-scroll space-y-4 text-sm text-slate-700 leading-relaxed"
            >
              <h3 className="text-xl font-bold italic text-[#0A0F1C]">
                Terms & Conditions of NoVa.Exe
              </h3>
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-xs font-semibold italic text-amber-950">
                  NoVa.Exe provides API services for login key generation. No user may use the NoVa.Exe API on illegal websites.
                </p>
              </div>
              <div className="space-y-2 border-t border-slate-200 pt-3">
                <h4 className="font-bold italic text-[#0A0F1C] flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-[#0055FF]" />
                  <span>User Conditions</span>
                </h4>
                <p className="italic font-medium text-slate-800">
                  I&apos;m <strong>{fullName || 'User'}</strong>, creating an account on NoVa.Exe. I will not use the API in illegal transactions, websites, hacking, or any crime. I use it strictly for legitimate verification of users.
                </p>
              </div>
              <p className="text-xs text-slate-600">
                1. Account Secret Codes are stored privately inside Settings and require Password or matching Google Account verification to reveal.
              </p>
              <p className="text-xs text-slate-600">
                2. Daily key quotas refresh at 4:00 AM. Unused keys roll over to the next day. Abuse or illegal usage may lead to suspension.
              </p>
              <p className="text-xs text-slate-600">
                3. Projects stopped continuously for more than 6 days enter deactivation and require NoVa Currency reactivation before removal.
              </p>
              <p className="text-xs text-slate-600">
                4. All NVRE keys are paid single-use licenses verified server-side.
              </p>

              <div className="pt-3">
                {termsScrolledBottom ? (
                  <button
                    type="button"
                    onClick={() => {
                      setAgreedTerms(true);
                      setTermsOpen(false);
                      showToast('Terms & Conditions accepted.', 'success');
                    }}
                    className="w-full py-3 rounded-xl bg-[#0055FF] hover:bg-[#0041C4] text-white text-sm font-bold italic"
                  >
                    I Agree with NoVa.Exe
                  </button>
                ) : (
                  <p className="text-center text-xs font-semibold italic text-slate-400 py-2">
                    Scroll down to the bottom to unlock the agreement button...
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Forgot Password Modal */}
      {forgotOpen && (
        <div className="fixed inset-0 z-[110] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="animate-fade-scale w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold italic text-[#0A0F1C]">Forgot Password</h3>
              <button type="button" onClick={() => setForgotOpen(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            {forgotStep === 'find' && (
              <div className="space-y-3">
                <input
                  value={forgotUsername}
                  onChange={(e) => setForgotUsername(e.target.value)}
                  placeholder="Enter your username"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await apiFetch('/api/auth/forgot/find', {
                        method: 'POST',
                        body: JSON.stringify({ username: forgotUsername.trim() }),
                      });
                      setForgotMaskedEmail(res.maskedEmail);
                      setForgotStep('otp');
                    } catch (err: any) {
                      showToast(err.message, 'error');
                    }
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#0055FF] text-white text-sm font-bold italic"
                >
                  Find Account
                </button>
              </div>
            )}
            {forgotStep === 'otp' && (
              <div className="space-y-3">
                <p className="text-xs italic text-slate-600">
                  Verify email matching <strong className="font-mono-tabular">{forgotMaskedEmail}</strong>
                </p>
                <input
                  type="email"
                  value={forgotEmailInput}
                  onChange={(e) => setForgotEmailInput(e.target.value)}
                  placeholder="Enter full account email"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await apiFetch('/api/auth/forgot/send-otp', {
                        method: 'POST',
                        body: JSON.stringify({ username: forgotUsername.trim(), email: forgotEmailInput.trim() }),
                      });
                      setForgotPreviewOtp(res.sandboxOtpPreview);
                      setForgotStep('reset');
                      showToast('Verification OTP sent to your email.', 'success');
                    } catch (err: any) {
                      showToast(err.message, 'error');
                    }
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#0055FF] text-white text-sm font-bold italic"
                >
                  Verify Email & Send OTP
                </button>
              </div>
            )}
            {forgotStep === 'reset' && (
              <div className="space-y-3">
                {forgotPreviewOtp && (
                  <div className="text-xs bg-sky-50 border border-sky-200 rounded-lg px-3 py-2 text-sky-900">
                    Verification Code: <strong className="font-mono-tabular">{forgotPreviewOtp}</strong>
                  </div>
                )}
                <input
                  value={forgotOtp}
                  onChange={(e) => setForgotOtp(e.target.value)}
                  placeholder="Enter 6-digit OTP"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono-tabular"
                />
                <input
                  type="password"
                  value={forgotNewPass}
                  onChange={(e) => setForgotNewPass(e.target.value)}
                  placeholder="Enter new password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await apiFetch('/api/auth/forgot/reset', {
                        method: 'POST',
                        body: JSON.stringify({
                          username: forgotUsername.trim(),
                          otp: forgotOtp.trim(),
                          newPassword: forgotNewPass,
                        }),
                      });
                      setAuthToken(res.token);
                      setForgotOpen(false);
                      showToast('Password updated & auto-logged in!', 'success', true);
                      onSuccess(res.token, res.user);
                    } catch (err: any) {
                      showToast(err.message, 'error');
                    }
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#0055FF] text-white text-sm font-bold italic"
                >
                  Reset Password & Login
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
