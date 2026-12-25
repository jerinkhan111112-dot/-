import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  ShieldCheck,
  X,
  Zap,
} from 'lucide-react';
import type { LangCode } from '../types';
import { getDict } from '../lib/i18n';
import { HeadlineLoop, NovaHeader } from './NovaUI';

const SLIDES = [
  {
    src: '/src/assets/images/slider_api_architecture_1798186560182.jpg',
    caption: 'Clean Key Architecture',
    sub: 'Built for modern verification workflows',
  },
  {
    src: '/src/assets/images/slider_security_vault_1798186560278.jpg',
    caption: 'Isolated Secret Routing',
    sub: 'Instant secret-code rotation across projects',
  },
  {
    src: '/src/assets/images/slider_global_edge_1798186560166.jpg',
    caption: 'Fast 24/7 Verification',
    sub: 'Low-latency key issuance and expiry checks',
  },
];

export function LandingPage({
  headline,
  lang,
  onStartDeveloping,
  onOpenGuide,
  onOpenLanguage,
}: {
  headline: string;
  lang: LangCode;
  onStartDeveloping: () => void;
  onOpenGuide: () => void;
  onOpenLanguage: () => void;
}) {
  const dict = getDict(lang);
  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % SLIDES.length);
    }, 3600);
    return () => clearInterval(timer);
  }, []);

  // Block long-press, right-click, drag, and text selection strictly on home screen
  const blockEvent = (e: React.SyntheticEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div
      className="no-interact-surface nova-grid-bg h-[100dvh] w-full overflow-hidden flex flex-col text-[#0A0F1C]"
      onContextMenu={blockEvent}
      onDragStart={blockEvent}
      style={{ overscrollBehavior: 'none', touchAction: 'manipulation' }}
    >
      <NovaHeader
        user={null}
        lang={lang}
        onOpenAuth={onStartDeveloping}
        onOpenLanguage={onOpenLanguage}
      />
      <HeadlineLoop headline={headline} />

      <main className="flex-1 min-h-0 flex flex-col items-center justify-between px-4 sm:px-6 py-3 sm:py-4 lg:py-5 max-w-5xl mx-auto w-full gap-2.5 sm:gap-3.5">
        {/* Top Thumbnail Showcase Slider with Crisp Dev Frame */}
        <section className="w-full max-w-[780px] shrink-0">
          <div className="nova-card-elevated rounded-2xl p-1.5 sm:p-2 bg-white border border-slate-200/90">
            <div className="hidden sm:flex items-center justify-between px-3 py-1.5 mb-1.5 border-b border-slate-100">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-slate-300" />
                <span className="w-2 h-2 rounded-full bg-slate-300" />
                <span className="w-2 h-2 rounded-full bg-[#0055FF]" />
                <span className="ml-2 font-mono-tabular text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                  NoVa.Exe · Infrastructure Preview
                </span>
              </div>
              <span className="font-mono-tabular text-[10px] font-bold text-[#0055FF]">
                0{slideIdx + 1} / 0{SLIDES.length}
              </span>
            </div>

            <div className="relative h-[152px] sm:h-[210px] lg:h-[245px] w-full rounded-xl overflow-hidden bg-slate-100">
              {SLIDES.map((s, i) => (
                <div
                  key={s.src}
                  className={`absolute inset-0 transition-opacity duration-500 ${
                    i === slideIdx ? 'opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
                >
                  <img
                    src={s.src}
                    alt={s.caption}
                    draggable={false}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0A0F1C]/82 via-[#0A0F1C]/20 to-transparent flex flex-col justify-end p-3.5 sm:p-5">
                    <p className="text-white text-sm sm:text-lg lg:text-xl font-bold italic leading-tight">
                      {s.caption}
                    </p>
                    <p className="text-slate-200 text-[11px] sm:text-xs font-medium italic mt-0.5">
                      {s.sub}
                    </p>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={() => setSlideIdx((p) => (p - 1 + SLIDES.length) % SLIDES.length)}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/92 backdrop-blur text-slate-900 flex items-center justify-center hover:bg-white shadow-md transition-colors"
                aria-label="Previous slide"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSlideIdx((p) => (p + 1) % SLIDES.length)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/92 backdrop-blur text-slate-900 flex items-center justify-center hover:bg-white shadow-md transition-colors"
                aria-label="Next slide"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <div className="absolute bottom-3 right-3.5 flex items-center gap-1.5">
                {SLIDES.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSlideIdx(i)}
                    className={`h-1.5 rounded-full transition-all ${
                      i === slideIdx ? 'w-6 bg-white' : 'w-1.5 bg-white/45'
                    }`}
                    aria-label={`Slide ${i + 1}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Center Hero Title + Start Developing CTA */}
        <section className="flex flex-col items-center text-center max-w-2xl px-2">
          <div className="inline-flex items-center gap-2 text-[10px] sm:text-[11px] font-bold tracking-[0.18em] uppercase text-[#0055FF] italic mb-1.5">
            <span className="w-5 h-[1.5px] bg-[#0055FF] inline-block" />
            <span>{dict.heroEyebrow}</span>
            <span className="w-5 h-[1.5px] bg-[#0055FF] inline-block" />
          </div>

          <h1 className="text-[24px] sm:text-4xl lg:text-[44px] font-extrabold italic tracking-tight text-[#0A0F1C] leading-[1.08] [text-wrap:balance]">
            {dict.heroTitle.split(' ').slice(0, -1).join(' ')}{' '}
            <span className="font-editorial italic font-semibold text-[#0055FF]">
              {dict.heroTitle.split(' ').slice(-1)[0]}
            </span>
          </h1>

          <p className="mt-1.5 text-xs sm:text-sm text-slate-600 italic leading-snug max-w-lg">
            {dict.heroSubtitle}
          </p>

          <button
            type="button"
            onClick={onStartDeveloping}
            className="mt-3 sm:mt-4 inline-flex items-center justify-center gap-2 px-8 py-2.5 sm:py-3 rounded-xl bg-[#0055FF] hover:bg-[#0041C4] active:scale-[0.98] text-white text-sm font-bold italic shadow-[0_12px_28px_-8px_rgba(0,85,255,0.58)] transition-all"
          >
            <span>{dict.startDeveloping}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>

        {/* Bottom Architectural Feature Box + API Setup Guide Button */}
        <section className="w-full max-w-[780px] nova-card rounded-2xl p-3.5 sm:p-4 bg-white/95 backdrop-blur-sm border border-slate-200 shrink-0">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-0 sm:divide-x divide-slate-100">
            <div className="flex items-center gap-2.5 sm:px-3.5 text-xs font-semibold italic text-slate-800">
              <span className="w-7 h-7 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-3.5 h-3.5 text-[#0055FF]" />
              </span>
              <span className="leading-snug">{dict.featureFastSafe}</span>
            </div>
            <div className="flex items-center gap-2.5 sm:px-3.5 text-xs font-semibold italic text-slate-800">
              <span className="w-7 h-7 rounded-lg bg-sky-50 border border-sky-100 flex items-center justify-center shrink-0">
                <Zap className="w-3.5 h-3.5 text-[#0055FF]" />
              </span>
              <span className="leading-snug">{dict.featureResponse}</span>
            </div>
            <div className="flex items-center gap-2.5 sm:px-3.5 text-xs font-semibold italic text-slate-800">
              <span className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              </span>
              <span className="leading-snug">{dict.featureEasySetup}</span>
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={onOpenGuide}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#0A0F1C] hover:bg-slate-800 text-white text-xs sm:text-sm font-bold italic transition-colors"
            >
              <BookOpen className="w-4 h-4 text-sky-400" />
              <span>{dict.apiSetupGuide}</span>
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}

function CodeBlock({ label, code }: { label: string; code: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };
  return (
    <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-950 text-slate-100">
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-slate-800 bg-slate-900">
        <span className="text-[11px] font-semibold italic text-slate-300">{label}</span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-400 hover:text-sky-300"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-3.5 text-xs font-mono-tabular overflow-x-auto leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function ApiSetupGuidePage({
  lang,
  onClose,
  onOpenLanguage,
}: {
  lang: LangCode;
  onClose: () => void;
  onOpenLanguage: () => void;
}) {
  const dict = getDict(lang);
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://example.com';

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      <NovaHeader
        user={null}
        lang={lang}
        showBack
        onBack={onClose}
        onOpenAuth={onClose}
        onOpenLanguage={onOpenLanguage}
        title="API Setup Guide"
      />

      <main className="flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 py-8 space-y-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#0055FF] italic">
            Complete Developer Reference
          </p>
          <h1 className="text-3xl font-bold italic text-slate-900 mt-1">
            NoVa.Exe API Setup Guide
          </h1>
          <p className="text-sm text-slate-600 italic mt-2 leading-relaxed">
            Follow these steps to create projects, generate unique login keys, and verify keys directly from your application server or client.
          </p>
        </div>

        <section className="space-y-3 border-t border-slate-200 pt-6">
          <h2 className="text-lg font-bold italic text-slate-900">1. Endpoint Structure</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Every account receives a private <strong>Account Secret Code</strong> (hidden behind password confirmation on your dashboard). Use it inside your generation and verification endpoints:
          </p>
          <CodeBlock
            label="Standard & Pro Endpoints"
            code={`// Generate Key (Standard Users)
GET  ${origin}/api/v1/{SECRET_CODE}/{PROJECT_NAME}/getkey

// Generate Key (Pro / Admin Fast Response)
GET  ${origin}/api/v1/{SECRET_CODE}/{PROJECT_NAME}/getkeypro

// Verify Key (Standard Users)
GET  ${origin}/api/v1/{SECRET_CODE}/verify?key={LICENSE_KEY}

// Verify Key (Admin / Fast Verification)
GET  ${origin}/api/v1/{SECRET_CODE}/verify-fast?key={LICENSE_KEY}`}
          />
        </section>

        <section className="space-y-3 border-t border-slate-200 pt-6">
          <h2 className="text-lg font-bold italic text-slate-900">2. Key Format & Uniqueness Guarantee</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Keys are prefixed with your chosen <strong>Startup Code</strong> (for example <span className="font-mono-tabular font-semibold text-slate-900">NOBAE</span>). Standard pools produce two random segments (<span className="font-mono-tabular">NOBAE-86JSJ-NIS8JB</span>), and high-volume active pools automatically expand to three segments (<span className="font-mono-tabular">NOBAE-92JDN-JDB86-QOZ86</span>) so active keys never collide.
          </p>
        </section>

        <section className="space-y-3 border-t border-slate-200 pt-6">
          <h2 className="text-lg font-bold italic text-slate-900">3. Generate a Key (JavaScript / Fetch)</h2>
          <CodeBlock
            label="JavaScript / Node.js"
            code={`const res = await fetch(
  "${origin}/api/v1/YOUR_SECRET_CODE/StarterApp/getkey"
);
const data = await res.json();

if (data.ok) {
  console.log("Generated Key:", data.key);
  console.log("Package:", data.package);
  console.log("Usage:", data.usage);
} else {
  console.warn("Toast:", data.toast);
}`}
          />
        </section>

        <section className="space-y-3 border-t border-slate-200 pt-6">
          <h2 className="text-lg font-bold italic text-slate-900">4. Verify a Key (cURL & Python)</h2>
          <CodeBlock
            label="cURL"
            code={`curl -X POST "${origin}/api/v1/YOUR_SECRET_CODE/verify" \\
  -H "Content-Type: application/json" \\
  -d '{"key": "NOBAE-86JSJ-NIS8JB"}'`}
          />
          <CodeBlock
            label="Python"
            code={`import requests

url = "${origin}/api/v1/YOUR_SECRET_CODE/verify"
resp = requests.post(url, json={"key": "NOBAE-86JSJ-NIS8JB"})
payload = resp.json()

if payload.get("ok"):
    print("Login Success:", payload["toast"])
else:
    print("Rejected:", payload["toast"])`}
          />
        </section>

        <section className="space-y-3 border-t border-slate-200 pt-6">
          <h2 className="text-lg font-bold italic text-slate-900">5. Runtime Status Responses</h2>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <tr>
                  <th className="px-4 py-2.5">HTTP</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Response Toast</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                <tr>
                  <td className="px-4 py-2.5 font-mono-tabular font-semibold">200</td>
                  <td className="px-4 py-2.5 font-medium">valid</td>
                  <td className="px-4 py-2.5 italic">SUCCESSFULLY LOGIN — VALID FOR [Package]</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono-tabular font-semibold">404</td>
                  <td className="px-4 py-2.5 font-medium">not_found</td>
                  <td className="px-4 py-2.5 italic">Wrong Key! The key does not exist.</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono-tabular font-semibold">410</td>
                  <td className="px-4 py-2.5 font-medium">expired</td>
                  <td className="px-4 py-2.5 italic">THE KEY WAS EXPIRED! PLEASE TRY AGAIN WITH A VALID KEY.</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono-tabular font-semibold">423</td>
                  <td className="px-4 py-2.5 font-medium">frozen</td>
                  <td className="px-4 py-2.5 italic">KEY GENERATION WAS PAUSED Until [Countdown]</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono-tabular font-semibold">423</td>
                  <td className="px-4 py-2.5 font-medium">stopped</td>
                  <td className="px-4 py-2.5 italic">THE KEY GENERATION WAS STOPPED FOR ISSUE</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-mono-tabular font-semibold">429</td>
                  <td className="px-4 py-2.5 font-medium">limit_reached</td>
                  <td className="px-4 py-2.5 italic">LIMIT REACHED. CAN'T GENERATE KEY. CONTACT YOUR ADMIN.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-2 border-t border-slate-200 pt-6 text-sm text-slate-600 leading-relaxed">
          <h2 className="text-lg font-bold italic text-slate-900">6. Daily Quota & Rollover Rules</h2>
          <p>
            Quotas refresh daily at <strong>4:00 AM</strong>. Unused keys from today roll over automatically into tomorrow's allowance. If you freeze an API (up to 15 hours), unused daily keys are preserved for the following day.
          </p>
        </section>

        <div className="pt-4 pb-8 flex justify-center border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 px-8 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold italic transition-colors"
          >
            <X className="w-4 h-4" />
            <span>{dict.close}</span>
          </button>
        </div>
      </main>
    </div>
  );
}
