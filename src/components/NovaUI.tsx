import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Globe,
  Headphones,
  Info,
  KeyRound,
  Settings,
  Shield,
  Snowflake,
  X,
} from 'lucide-react';
import type { GeoInfo, LangCode, UserPublic } from '../types';
import { GLOBAL_LANGUAGES, getDict, getLangLabel } from '../lib/i18n';

export const NOVA_LOGO = '/assets/aistudio/IMG_5283_09633325.png';
export const NOVA_COIN = '/assets/aistudio/IMG_5267_398f6fb1.png';
export const NOVA_SUPPORT_BADGE = '/assets/aistudio/IMG_5282_0aecb5ca.png';

export interface ToastItem {
  id: string;
  message: string;
  variant: 'info' | 'success' | 'warning' | 'error' | 'freeze';
  italic?: boolean;
}

export function ToastHost({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed top-4 right-4 left-4 sm:left-auto sm:w-[380px] z-[120] flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => {
        const styles = {
          success: 'bg-white border-emerald-200 text-emerald-900',
          warning: 'bg-amber-50 border-amber-300 text-amber-950',
          error: 'bg-red-50 border-red-200 text-red-900',
          freeze: 'bg-sky-50 border-sky-200 text-sky-950',
          info: 'bg-white border-slate-200 text-slate-900',
        }[t.variant];
        const Icon = {
          success: CheckCircle2,
          warning: AlertTriangle,
          error: AlertTriangle,
          freeze: Snowflake,
          info: Info,
        }[t.variant];
        const iconColor = {
          success: 'text-emerald-600',
          warning: 'text-amber-600',
          error: 'text-red-600',
          freeze: 'text-sky-600',
          info: 'text-[#0055FF]',
        }[t.variant];

        return (
          <div
            key={t.id}
            className={`pointer-events-auto animate-fade-scale flex items-start gap-3 px-4 py-3 rounded-xl border shadow-[0_10px_28px_rgba(15,23,42,0.1)] ${styles}`}
          >
            <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${iconColor}`} />
            <p className={`text-sm font-medium leading-snug flex-1 ${t.italic ? 'italic' : ''}`}>
              {t.message}
            </p>
            <button
              onClick={() => onDismiss(t.id)}
              className="text-slate-400 hover:text-slate-700 shrink-0"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function NovaHeader({
  user,
  lang,
  onOpenAuth,
  onOpenLanguage,
  onOpenStore,
  onOpenAdmin,
  onLogoClick,
  showBack,
  onBack,
  title,
}: {
  user: UserPublic | null;
  lang: LangCode;
  onOpenAuth?: () => void;
  onOpenLanguage: () => void;
  onOpenStore?: () => void;
  onOpenAdmin?: () => void;
  onLogoClick?: () => void;
  showBack?: boolean;
  onBack?: () => void;
  title?: string;
}) {
  const dict = getDict(lang);
  return (
    <header className="sticky top-0 z-40 h-15 bg-white/90 backdrop-blur-xl border-b border-slate-200/80 px-3 sm:px-6 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        {showBack && onBack && (
          <button
            onClick={onBack}
            className="px-3 py-1.5 rounded-xl text-xs font-bold italic text-slate-700 hover:bg-slate-100 border border-slate-200/90 shrink-0 whitespace-nowrap transition-colors"
          >
            {dict.back}
          </button>
        )}
        <button
          onClick={onLogoClick}
          className="flex items-center gap-2 shrink-0 focus:outline-none overflow-hidden rounded-lg"
          aria-label="Developer NoVa.Exe Home"
        >
          <img
            src={NOVA_LOGO}
            alt="Developer NoVa.Exe"
            className="h-9 sm:h-10 w-auto object-contain object-left select-none mix-blend-multiply"
            style={{ maxWidth: 196 }}
          />
        </button>
        {title && (
          <span className="hidden md:inline-block text-xs font-semibold italic text-slate-500 truncate pl-3 border-l border-slate-200">
            {title}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {user ? (
          <>
            {user.role === 'admin' && onOpenAdmin && (
              <button
                onClick={onOpenAdmin}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0A0F1C] text-white text-xs font-bold italic hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 shadow-sm"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>{dict.navAdmin}</span>
              </button>
            )}
            <button
              onClick={onOpenStore}
              className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200/90 hover:border-amber-300 transition-all whitespace-nowrap shrink-0 shadow-xs"
              title="NoVa Currency Balance"
            >
              <img src={NOVA_COIN} alt="NoVa Coin" className="w-5 h-5 object-contain shrink-0" />
              <span className="font-mono-tabular text-xs font-bold text-[#0A0F1C]">
                {user.coins}
              </span>
            </button>
            {user.role === 'employee' && (
              <Headphones className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
          </>
        ) : (
          <button
            onClick={onOpenAuth}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0055FF] hover:bg-[#0041C4] text-white text-xs font-bold italic transition-all whitespace-nowrap shrink-0 shadow-[0_6px_18px_-6px_rgba(0,85,255,0.55)]"
          >
            <img src={NOVA_COIN} alt="NoVa Currency" className="w-4 h-4 object-contain shrink-0" />
            <span>{dict.login} / {dict.signup}</span>
          </button>
        )}

        <button
          onClick={onOpenLanguage}
          className="w-9 h-9 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:text-[#0A0F1C] hover:bg-slate-50 transition-colors shrink-0"
          aria-label="Language Settings"
          title="Change Language"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}

export function HeadlineLoop({ headline }: { headline: string }) {
  if (!headline || !headline.trim()) return null;
  return (
    <div className="w-full bg-slate-900 text-white overflow-hidden h-8 flex items-center border-b border-slate-800 shrink-0">
      <div className="nova-marquee-track text-xs font-medium italic tracking-wide flex items-center">
        <KeyRound className="w-3.5 h-3.5 inline-block mr-2 text-sky-400 align-[-2px]" />
        <span>{headline}</span>
      </div>
    </div>
  );
}

export function TypingText({
  text,
  speedMs = 26,
  loop = false,
  loopPauseMs = 2000,
  className = '',
  onComplete,
}: {
  text: string;
  speedMs?: number;
  loop?: boolean;
  loopPauseMs?: number;
  className?: string;
  onComplete?: () => void;
}) {
  const [displayed, setDisplayed] = useState('');

  useEffect(() => {
    let idx = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    const step = () => {
      if (cancelled) return;
      if (idx <= text.length) {
        setDisplayed(text.slice(0, idx));
        idx += 1;
        timer = setTimeout(step, speedMs);
      } else {
        onComplete?.();
        if (loop) {
          timer = setTimeout(() => {
            if (cancelled) return;
            idx = 0;
            setDisplayed('');
            step();
          }, loopPauseMs);
        }
      }
    };
    step();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [text, speedMs, loop, loopPauseMs]);

  return (
    <span className={className}>
      {displayed}
      <span className="inline-block w-[2px] h-[0.95em] bg-[#0055FF] ml-0.5 align-[-0.1em] animate-caret" />
    </span>
  );
}

export function CountryFlagIcon({ code }: { code: string }) {
  const c = code.toUpperCase();
  if (c === 'BD') {
    return (
      <svg viewBox="0 0 28 18" className="w-6 h-4 rounded-[3px] border border-slate-200 shrink-0" aria-hidden="true">
        <rect width="28" height="18" fill="#006A4E" />
        <circle cx="12.5" cy="9" r="5" fill="#F42A41" />
      </svg>
    );
  }
  if (c === 'IN') {
    return (
      <svg viewBox="0 0 28 18" className="w-6 h-4 rounded-[3px] border border-slate-200 shrink-0" aria-hidden="true">
        <rect width="28" height="6" fill="#FF9933" />
        <rect y="6" width="28" height="6" fill="#FFFFFF" />
        <rect y="12" width="28" height="6" fill="#138808" />
        <circle cx="14" cy="9" r="2.2" fill="none" stroke="#000080" strokeWidth="0.9" />
      </svg>
    );
  }
  if (c === 'SA') {
    return (
      <svg viewBox="0 0 28 18" className="w-6 h-4 rounded-[3px] border border-slate-200 shrink-0" aria-hidden="true">
        <rect width="28" height="18" fill="#006C35" />
        <rect x="7" y="11" width="14" height="1.5" fill="#FFFFFF" />
      </svg>
    );
  }
  if (c === 'DE') {
    return (
      <svg viewBox="0 0 28 18" className="w-6 h-4 rounded-[3px] border border-slate-200 shrink-0" aria-hidden="true">
        <rect width="28" height="6" fill="#000000" />
        <rect y="6" width="28" height="6" fill="#DD0000" />
        <rect y="12" width="28" height="6" fill="#FFCE00" />
      </svg>
    );
  }
  if (c === 'FR') {
    return (
      <svg viewBox="0 0 28 18" className="w-6 h-4 rounded-[3px] border border-slate-200 shrink-0" aria-hidden="true">
        <rect width="9.33" height="18" fill="#0055A4" />
        <rect x="9.33" width="9.33" height="18" fill="#FFFFFF" />
        <rect x="18.66" width="9.34" height="18" fill="#EF4135" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 28 18" className="w-6 h-4 rounded-[3px] border border-slate-200 shrink-0" aria-hidden="true">
      <rect width="28" height="18" fill="#0055FF" />
      <circle cx="14" cy="9" r="5" fill="none" stroke="#FFFFFF" strokeWidth="1.2" />
      <line x1="9" y1="9" x2="19" y2="9" stroke="#FFFFFF" strokeWidth="1" />
    </svg>
  );
}

export function LanguageWelcomeModal({
  open,
  geo,
  currentLang,
  mode,
  onSelect,
  onClose,
}: {
  open: boolean;
  geo: GeoInfo;
  currentLang: LangCode;
  mode: 'welcome' | 'all';
  onSelect: (code: LangCode) => void;
  onClose: () => void;
}) {
  const [showAll, setShowAll] = useState(mode === 'all');
  const [draft, setDraft] = useState<LangCode>(currentLang);
  const dict = getDict(mode === 'welcome' ? geo.defaultLang : draft);

  useEffect(() => {
    setShowAll(mode === 'all');
    setDraft(currentLang);
  }, [mode, open, currentLang]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="animate-fade-scale w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 relative">
        <button
          onClick={() => setShowAll((v) => !v)}
          className="absolute top-4 right-4 w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50"
          title={dict.moreLanguages}
        >
          {showAll ? <Globe className="w-4 h-4 text-[#0055FF]" /> : <Settings className="w-4 h-4" />}
        </button>

        <div className="pr-10">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0055FF] italic">
            {dict.welcomeTo}
          </p>
          <h2 className="text-2xl font-bold italic text-slate-900 mt-0.5">
            Developer NoVa.Exe
          </h2>
        </div>

        <div className="mt-4 flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
          <CountryFlagIcon code={geo.countryCode} />
          <div className="text-xs">
            <span className="text-slate-500 font-medium">{dict.yourCountry}:</span>{' '}
            <span className="text-slate-900 font-bold">{geo.countryName}</span>
          </div>
        </div>

        {!showAll ? (
          <>
            <p className="mt-4 text-sm text-slate-700 leading-relaxed font-medium italic">
              {dict.chooseLanguagePrompt}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {geo.preferredLangs.map((code) => (
                <button
                  key={code}
                  onClick={() => {
                    onSelect(code);
                    onClose();
                  }}
                  className={`py-3 px-4 rounded-xl border text-sm font-bold italic transition-all ${
                    currentLang === code
                      ? 'bg-[#0055FF] text-white border-[#0055FF] shadow-sm'
                      : 'bg-white text-slate-900 border-slate-200 hover:border-[#0055FF] hover:text-[#0055FF]'
                  }`}
                >
                  {getLangLabel(code)}
                </button>
              ))}
            </div>
            <button
              onClick={() => setShowAll(true)}
              className="mt-3 w-full text-xs text-slate-500 hover:text-[#0055FF] font-medium italic py-1"
            >
              {dict.moreLanguages}
            </button>
          </>
        ) : (
          <>
            <p className="mt-4 text-xs font-semibold text-slate-500 italic">
              {dict.moreLanguages}
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2 max-h-60 overflow-y-auto nova-scroll pr-1">
              {GLOBAL_LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  onClick={() => setDraft(l.code)}
                  className={`text-left px-3 py-2 rounded-lg border text-xs transition-all ${
                    draft === l.code
                      ? 'border-[#0055FF] bg-blue-50 text-[#0055FF] font-bold'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="font-semibold">{l.native}</div>
                  <div className="text-[11px] opacity-70">{l.label}</div>
                </button>
              ))}
            </div>
            <div className="mt-4 flex gap-2">
              <button
                onClick={onClose}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {dict.close}
              </button>
              <button
                onClick={() => {
                  onSelect(draft);
                  onClose();
                }}
                className="flex-1 py-2.5 rounded-xl bg-[#0055FF] text-white text-xs font-semibold hover:bg-[#0041C4]"
              >
                {dict.confirmLanguage}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
