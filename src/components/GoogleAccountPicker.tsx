import React, { useEffect, useState } from 'react';
import { ChevronRight, Plus, X } from 'lucide-react';

export interface SavedGoogleAccount {
  name: string;
  email: string;
}

const STORAGE_KEY = 'nova_saved_google_accounts';

const DEFAULT_ACCOUNTS: SavedGoogleAccount[] = [
  { name: 'Jerin Khan', email: 'jerinkhan111112@gmail.com' },
  { name: 'Alex Rivera', email: 'alex.dev.studio@gmail.com' },
];

export function loadSavedGoogleAccounts(): SavedGoogleAccount[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore storage read error
  }
  return DEFAULT_ACCOUNTS;
}

export function rememberGoogleAccount(account: SavedGoogleAccount): void {
  try {
    const list = loadSavedGoogleAccounts().filter(
      (a) => a.email.toLowerCase() !== account.email.toLowerCase()
    );
    const updated = [account, ...list].slice(0, 5);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage write error
  }
}

export function GoogleGLogo({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path fill="#4285F4" d="M23.74 12.27c0-.85-.07-1.68-.22-2.48H12v4.69h6.58a5.63 5.63 0 0 1-2.44 3.69v3.06h3.95c2.31-2.13 3.65-5.26 3.65-8.96z" />
      <path fill="#34A853" d="M12 24c3.3 0 6.07-1.09 8.09-2.96l-3.95-3.06c-1.09.73-2.49 1.16-4.14 1.16-3.18 0-5.88-2.15-6.84-5.04H1.08v3.16A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.16 14.1a7.2 7.2 0 0 1 0-4.6V6.34H1.08a12 12 0 0 0 0 10.92l4.08-3.16z" />
      <path fill="#EA4335" d="M12 4.75c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.06 1.19 15.3 0 12 0A12 12 0 0 0 1.08 6.34l4.08 3.16c.96-2.89 3.66-4.75 6.84-4.75z" />
    </svg>
  );
}

export function GoogleAccountPicker({
  open,
  title = 'Choose an account',
  subtitle = 'to continue to Developer NoVa.Exe',
  onSelect,
  onClose,
}: {
  open: boolean;
  title?: string;
  subtitle?: string;
  onSelect: (account: SavedGoogleAccount) => void;
  onClose: () => void;
}) {
  const [accounts, setAccounts] = useState<SavedGoogleAccount[]>([]);
  const [addingOther, setAddingOther] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customEmail, setCustomEmail] = useState('');

  useEffect(() => {
    if (open) {
      setAccounts(loadSavedGoogleAccounts());
      setAddingOther(false);
      setCustomName('');
      setCustomEmail('');
    }
  }, [open]);

  if (!open) return null;

  const avatarColor = (email: string) => {
    const palette = ['bg-[#0055FF]', 'bg-emerald-600', 'bg-slate-800', 'bg-sky-600', 'bg-amber-600'];
    let h = 0;
    for (let i = 0; i < email.length; i++) h = (h * 31 + email.charCodeAt(i)) % palette.length;
    return palette[Math.abs(h)];
  };

  return (
    <div className="fixed inset-0 z-[130] bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="animate-fade-scale w-full max-w-[390px] bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden">
        <div className="px-6 pt-6 pb-4 text-center relative border-b border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="w-10 h-10 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center mx-auto mb-3">
            <GoogleGLogo className="w-5 h-5" />
          </div>
          <h3 className="text-xl font-bold text-[#0A0F1C] tracking-tight">{title}</h3>
          <p className="text-xs text-slate-500 mt-1 italic">{subtitle}</p>
        </div>

        {!addingOther ? (
          <div className="divide-y divide-slate-100 max-h-[340px] overflow-y-auto nova-scroll">
            {accounts.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  rememberGoogleAccount(acc);
                  onSelect(acc);
                }}
                className="w-full px-5 py-3.5 flex items-center gap-3.5 text-left hover:bg-slate-50 transition-colors"
              >
                <div
                  className={`w-10 h-10 rounded-full text-white font-bold text-sm flex items-center justify-center shrink-0 ${avatarColor(acc.email)}`}
                >
                  {acc.name.slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-[#0A0F1C] truncate">{acc.name}</div>
                  <div className="text-xs text-slate-500 truncate">{acc.email}</div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
              </button>
            ))}

            <button
              type="button"
              onClick={() => setAddingOther(true)}
              className="w-full px-5 py-3.5 flex items-center gap-3.5 text-left hover:bg-slate-50 transition-colors text-[#0055FF]"
            >
              <div className="w-10 h-10 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0">
                <Plus className="w-4 h-4" />
              </div>
              <span className="text-sm font-bold italic">Use another Google account</span>
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const email = customEmail.trim().toLowerCase();
              const name = customName.trim() || email.split('@')[0];
              if (!email.includes('@')) return;
              const acc = { name, email };
              rememberGoogleAccount(acc);
              onSelect(acc);
            }}
            className="p-5 space-y-3"
          >
            <div>
              <label className="text-xs font-semibold italic text-slate-700">Google Email</label>
              <input
                type="email"
                value={customEmail}
                onChange={(e) => setCustomEmail(e.target.value)}
                placeholder="name@gmail.com"
                className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0055FF]"
                required
              />
            </div>
            <div>
              <label className="text-xs font-semibold italic text-slate-700">Full Name</label>
              <input
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Your Google Name"
                className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0055FF]"
              />
            </div>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAddingOther(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold italic text-slate-700"
              >
                Back
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-[#0055FF] hover:bg-[#0041C4] text-white text-xs font-bold italic"
              >
                Continue
              </button>
            </div>
          </form>
        )}

        <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-500 text-center italic">
          Verified securely with Developer NoVa.Exe
        </div>
      </div>
    </div>
  );
}
