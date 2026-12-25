import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Gift,
  Globe,
  Headphones,
  KeyRound,
  Lock,
  Megaphone,
  Plus,
  RefreshCw,
  Save,
  Shield,
  Tag,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import type {
  AdminUserView,
  EmployeeSpecialty,
  PackageCategory,
  ProjectRecord,
  PublishConfigCategory,
  PublishConfigItem,
  RedeemCodeRecord,
  SecretCodeRequest,
  StorePackage,
  SupportReport,
} from '../types';
import { apiFetch } from '../lib/api';

type AdminTab = 'overview' | 'publish' | 'users' | 'nvre' | 'packages' | 'redeem' | 'website';

export function AdminPanel({
  onBack,
  onHeadlineChanged,
  onSiteMetaChanged,
  showToast,
}: {
  onBack: () => void;
  onHeadlineChanged: (h: string) => void;
  onSiteMetaChanged?: () => void;
  showToast: (msg: string, variant?: 'info' | 'success' | 'warning' | 'error' | 'freeze', italic?: boolean) => void;
}) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<{
    headline: string;
    pinnedSupportUsername: string;
    stats: any;
    users: AdminUserView[];
    projects: ProjectRecord[];
    packages: StorePackage[];
    redeemCodes: RedeemCodeRecord[];
    nvreKeys?: Array<{
      key: string;
      createdAt: number;
      used: boolean;
      usedByUsername?: string;
      paid?: boolean;
      planLabel?: string;
      priceLabel?: string;
      issuedBy?: string;
    }>;
    nvrePurchaseCodes?: Array<{
      code: string;
      planLabel: string;
      priceLabel: string;
      createdAt: number;
      redeemed: boolean;
      issuedKey?: string;
    }>;
    secretRequests: SecretCodeRequest[];
    reports: SupportReport[];
  } | null>(null);

  const [headlineDraft, setHeadlineDraft] = useState('');
  const [pinnedDraft, setPinnedDraft] = useState('');
  const [empName, setEmpName] = useState('');
  const [empSpecialty, setEmpSpecialty] = useState<EmployeeSpecialty>('All Problem Support');
  const [createdEmpCreds, setCreatedEmpCreds] = useState<any>(null);

  // Paid NVRE Key & Voucher creator
  const [nvrePlanLabel, setNvrePlanLabel] = useState('Single Developer NVRE Key');
  const [nvrePriceLabel, setNvrePriceLabel] = useState('150 Tk');

  // Package editing
  const [editingPkg, setEditingPkg] = useState<StorePackage | null>(null);
  const [newPkgTitle, setNewPkgTitle] = useState('');
  const [newPkgCat, setNewPkgCat] = useState<PackageCategory>('coins');
  const [newPkgAmount, setNewPkgAmount] = useState('50');
  const [newPkgPrice, setNewPkgPrice] = useState('75');

  // Redeem creator
  const [selectedPkgId, setSelectedPkgId] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Reports reply
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Publish Management state
  const [publishItems, setPublishItems] = useState<PublishConfigItem[]>([]);
  const [publishDrafts, setPublishDrafts] = useState<Record<string, string>>({});
  const [revealedSecrets, setRevealedSecrets] = useState<Record<string, boolean>>({});
  const [publishFilter, setPublishFilter] = useState<'all' | PublishConfigCategory>('all');
  const [savingPubId, setSavingPubId] = useState<string | null>(null);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [maintenanceMsg, setMaintenanceMsg] = useState('Scheduled maintenance is in progress. Please check back shortly.');
  const [newPubTitle, setNewPubTitle] = useState('');
  const [newPubDesc, setNewPubDesc] = useState('');
  const [newPubValue, setNewPubValue] = useState('');
  const [newPubCat, setNewPubCat] = useState<PublishConfigCategory>('ai_api');
  const [newPubSecret, setNewPubSecret] = useState(true);

  // Extra Admin Broadcast Notice
  const [broadcastText, setBroadcastText] = useState('');
  const [broadcastBusy, setBroadcastBusy] = useState(false);

  const loadPublishConfigs = async () => {
    try {
      const res = await apiFetch<{
        items: PublishConfigItem[];
        maintenanceMode: boolean;
        maintenanceMessage: string;
      }>('/api/admin/publish-config');
      setPublishItems(res.items || []);
      const drafts: Record<string, string> = {};
      for (const item of res.items || []) {
        drafts[item.id] = item.value || '';
      }
      setPublishDrafts(drafts);
      setRevealedSecrets({});
      setMaintenanceMode(Boolean(res.maintenanceMode));
      setMaintenanceMsg(res.maintenanceMessage || 'Scheduled maintenance is in progress. Please check back shortly.');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const loadOverview = async () => {
    try {
      const res = await apiFetch('/api/admin/overview');
      setData(res);
      setHeadlineDraft(res.headline || '');
      setPinnedDraft(res.pinnedSupportUsername || '');
      if (typeof res.maintenanceMode === 'boolean') setMaintenanceMode(res.maintenanceMode);
      if (res.maintenanceMessage) setMaintenanceMsg(res.maintenanceMessage);
      if (!selectedPkgId && res.packages[0]) setSelectedPkgId(res.packages[0].id);
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  useEffect(() => {
    loadOverview();
    loadPublishConfigs();
  }, []);

  if (!data) {
    return (
      <div className="p-8 text-center text-sm italic text-slate-500">
        Loading Admin Console...
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-28">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold italic inline-flex items-center gap-1"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to App
        </button>
        <div className="flex items-center gap-1.5 text-slate-900 font-bold italic text-sm">
          <Shield className="w-4 h-4 text-[#0055FF]" />
          <span>NoVa.Exe Admin Panel</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {([
          { id: 'overview', label: 'Overview' },
          { id: 'publish', label: 'Publish Management' },
          { id: 'users', label: 'User Manage' },
          { id: 'nvre', label: 'NVRE Keys' },
          { id: 'packages', label: 'Premium Settings' },
          { id: 'redeem', label: 'Redeem Creator' },
          { id: 'website', label: 'Website Manage' },
        ] as const).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id);
              if (t.id === 'publish') loadPublishConfigs();
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold italic whitespace-nowrap shrink-0 transition-all ${
              tab === t.id
                ? t.id === 'publish'
                  ? 'bg-[#0055FF] text-white shadow-sm'
                  : 'bg-[#0A0F1C] text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Overview & Headline Loop Manager */}
      {tab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Users', val: data.stats.totalUsers },
              { label: 'Employees', val: data.stats.totalEmployees },
              { label: 'Projects', val: data.stats.totalProjects },
              { label: 'Total Keys', val: data.stats.totalGeneratedKeys },
              { label: 'Paused / Stopped', val: data.stats.pausedOrStoppedProjects ?? 0 },
              { label: 'Unused Paid NVRE', val: data.stats.unusedPaidNvreKeys ?? 0 },
              { label: 'Pending Reports', val: data.stats.pendingReports },
              {
                label: 'Publish Ready',
                val: `${data.stats.publishConfigured ?? 0}/${data.stats.publishTotal ?? publishItems.length}`,
                onClick: () => setTab('publish'),
              },
            ].map((s: any) => (
              <div
                key={s.label}
                onClick={s.onClick}
                className={`nova-card p-4 ${s.onClick ? 'cursor-pointer hover:border-[#0055FF] transition-colors' : ''}`}
              >
                <p className="text-[11px] font-semibold italic text-slate-500">{s.label}</p>
                <p className={`font-mono-tabular text-2xl font-bold mt-0.5 ${s.onClick ? 'text-[#0055FF]' : 'text-[#0A0F1C]'}`}>
                  {s.val}
                </p>
              </div>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            {/* Broadcast Notice to all users */}
            <div className="nova-card p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-[#0055FF]" />
                <h3 className="text-sm font-bold italic text-[#0A0F1C]">Broadcast Notice to All Users</h3>
              </div>
              <p className="text-xs italic text-slate-500">
                Delivers an official announcement directly to every user&apos;s Inbox.
              </p>
              <textarea
                value={broadcastText}
                onChange={(e) => setBroadcastText(e.target.value)}
                rows={2}
                placeholder="Write announcement (e.g. Server upgraded to v2.0!)"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
              <button
                type="button"
                disabled={broadcastBusy}
                onClick={async () => {
                  if (!broadcastText.trim()) return;
                  setBroadcastBusy(true);
                  try {
                    const res = await apiFetch<{ sentCount: number }>('/api/admin/broadcast-notice', {
                      method: 'POST',
                      body: JSON.stringify({ message: broadcastText.trim() }),
                    });
                    setBroadcastText('');
                    showToast(`Broadcast sent to ${res.sentCount} user(s)!`, 'success');
                  } catch (err: any) {
                    showToast(err.message, 'error');
                  } finally {
                    setBroadcastBusy(false);
                  }
                }}
                className="px-4 py-2 rounded-xl bg-[#0055FF] hover:bg-[#0041C4] text-white text-xs font-bold italic inline-flex items-center gap-1.5"
              >
                <Megaphone className="w-3.5 h-3.5" />
                <span>{broadcastBusy ? 'Sending...' : 'Send Broadcast'}</span>
              </button>
            </div>

            {/* Quick Launch & Safe Backup Export */}
            <div className="nova-card p-5 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#0055FF]" />
                  <h3 className="text-sm font-bold italic text-[#0A0F1C]">Admin Utilities &amp; Launch</h3>
                </div>
                <p className="text-xs italic text-slate-500">
                  Manage Google SEO verification, AI API keys, and download a safe JSON backup (passwords &amp; secrets redacted).
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    loadPublishConfigs();
                    setTab('publish');
                  }}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-[#0055FF] hover:bg-[#0041C4] text-white text-xs font-bold italic inline-flex items-center justify-center gap-1.5"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Publish Management</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const backup = await apiFetch('/api/admin/export-backup');
                      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `nova-exe-backup-${new Date().toISOString().slice(0, 10)}.json`;
                      a.click();
                      URL.revokeObjectURL(url);
                      showToast('Safe JSON backup downloaded!', 'success');
                    } catch (err: any) {
                      showToast(err.message, 'error');
                    }
                  }}
                  className="py-2.5 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold italic inline-flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Backup</span>
                </button>
              </div>
            </div>
          </div>

          <div className="nova-card p-5 space-y-3">
            <h3 className="text-sm font-bold italic text-[#0A0F1C]">Newsbar Headline Loop Text</h3>
            <p className="text-xs italic text-slate-500">Leave blank to hide the headline bar on Landing & Home screens.</p>
            <textarea
              value={headlineDraft}
              onChange={(e) => setHeadlineDraft(e.target.value)}
              rows={2}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  await apiFetch('/api/admin/headline', { method: 'POST', body: JSON.stringify({ headline: headlineDraft }) });
                  onHeadlineChanged(headlineDraft);
                  await loadOverview();
                  showToast('Headline updated!', 'success');
                }}
                className="px-4 py-2 rounded-xl bg-[#0055FF] text-white text-xs font-bold italic"
              >
                Save Headline
              </button>
              <button
                type="button"
                onClick={async () => {
                  setHeadlineDraft('');
                  await apiFetch('/api/admin/headline', { method: 'POST', body: JSON.stringify({ headline: '' }) });
                  onHeadlineChanged('');
                  await loadOverview();
                  showToast('Headline cleared.', 'info');
                }}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold italic text-slate-700"
              >
                Clear
              </button>
            </div>
          </div>

          {/* Pending Secret Code Requests */}
          {data.secretRequests.some((r) => r.status === 'pending') && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 space-y-2.5">
              <h3 className="text-sm font-bold italic text-amber-950">Pending Secret Code Rotation Requests</h3>
              {data.secretRequests
                .filter((r) => r.status === 'pending')
                .map((r) => (
                  <div key={r.id} className="flex items-center justify-between gap-2 bg-white p-3 rounded-xl border border-amber-200">
                    <div>
                      <p className="text-xs font-bold">@{r.username}</p>
                      <p className="text-[11px] font-mono-tabular text-slate-500">Old: {r.oldSecretCode}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await apiFetch(`/api/admin/users/${r.userId}/rotate-secret`, { method: 'POST' });
                        await loadOverview();
                        showToast(`Updated secret code to ${res.newCode} & synced all projects!`, 'success');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#0055FF] text-white text-[11px] font-bold italic"
                    >
                      Change Code & Auto-Update Projects
                    </button>
                  </div>
                ))}
            </div>
          )}

          {/* Quick Project Monitor */}
          <div className="nova-card p-5 space-y-3">
            <h3 className="text-sm font-bold italic text-[#0A0F1C]">All Projects Quick Monitor ({data.projects.length})</h3>
            <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto nova-scroll">
              {data.projects.map((p) => (
                <div key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold italic text-[#0A0F1C] truncate">
                      {p.name} <span className="font-mono-tabular font-normal text-slate-500">(@{p.ownerUsername})</span>
                    </p>
                    <p className="text-[11px] font-mono-tabular text-slate-500">
                      {p.startupCode} · {p.usedToday}/{p.dailyLimit >= 999999 ? '∞' : p.dailyLimit + p.rolloverBonus} today · {p.status}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/api/admin/projects/${p.id}/ban`, {
                        method: 'POST',
                        body: JSON.stringify({ ban: p.status !== 'banned', reason: 'Admin moderation' }),
                      });
                      await loadOverview();
                      showToast(p.status === 'banned' ? `${p.name} unbanned.` : `${p.name} banned.`, 'info');
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold italic shrink-0 ${
                      p.status === 'banned'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-red-50 border border-red-200 text-red-700'
                    }`}
                  >
                    {p.status === 'banned' ? 'Unban' : 'Ban'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Publish Management Tab */}
      {tab === 'publish' && (
        <div className="space-y-4">
          {/* Google & Launch Readiness Summary */}
          <div className="nova-card p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold italic text-[#0A0F1C] flex items-center gap-2">
                  <Globe className="w-5 h-5 text-[#0055FF]" />
                  <span>Publish Management (Google &amp; API Keys)</span>
                </h2>
                <p className="text-xs italic text-slate-500 mt-0.5">
                  Save everything needed after publishing — Google SEO, verification tags, OAuth, AI API keys, payment secrets, or any custom key. Secret keys stay safely on the server and are masked by default.
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-[11px] font-semibold italic text-slate-500">Launch Checklist</p>
                <p className="font-mono-tabular text-xl font-extrabold text-[#0055FF]">
                  {publishItems.filter((i) => i.hasValue).length} / {publishItems.length}
                </p>
              </div>
            </div>

            <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-[#0055FF] transition-all duration-300"
                style={{
                  width: `${publishItems.length ? Math.round((publishItems.filter((i) => i.hasValue).length / publishItems.length) * 100) : 0}%`,
                }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <a
                href="/robots.txt"
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 font-mono-tabular text-slate-700 inline-flex items-center gap-1.5"
              >
                <span>/robots.txt</span>
                <ExternalLink className="w-3 h-3 text-[#0055FF]" />
              </a>
              <a
                href="/sitemap.xml"
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 font-mono-tabular text-slate-700 inline-flex items-center gap-1.5"
              >
                <span>/sitemap.xml</span>
                <ExternalLink className="w-3 h-3 text-[#0055FF]" />
              </a>
              <button
                type="button"
                onClick={loadPublishConfigs}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold italic inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {/* Maintenance Mode Box */}
          <div className="nova-card p-5 space-y-3 border-l-4 border-l-amber-400">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold italic text-[#0A0F1C]">Website Maintenance Banner</h3>
                <p className="text-xs italic text-slate-500">Show a temporary notice banner across the website during updates.</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const next = !maintenanceMode;
                  try {
                    const res = await apiFetch('/api/admin/maintenance', {
                      method: 'POST',
                      body: JSON.stringify({ enabled: next, message: maintenanceMsg }),
                    });
                    setMaintenanceMode(res.maintenanceMode);
                    onSiteMetaChanged?.();
                    showToast(next ? 'Maintenance banner enabled.' : 'Maintenance banner disabled.', 'info');
                  } catch (err: any) {
                    showToast(err.message, 'error');
                  }
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold italic transition-colors ${
                  maintenanceMode ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {maintenanceMode ? 'ON' : 'OFF'}
              </button>
            </div>
            <div className="flex gap-2">
              <input
                value={maintenanceMsg}
                onChange={(e) => setMaintenanceMsg(e.target.value)}
                placeholder="Maintenance notice message..."
                className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
              <button
                type="button"
                onClick={async () => {
                  await apiFetch('/api/admin/maintenance', {
                    method: 'POST',
                    body: JSON.stringify({ enabled: maintenanceMode, message: maintenanceMsg }),
                  });
                  onSiteMetaChanged?.();
                  showToast('Maintenance message saved!', 'success');
                }}
                className="px-4 py-2 rounded-xl bg-[#0A0F1C] text-white text-xs font-bold italic inline-flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" /> Save
              </button>
            </div>
          </div>

          {/* Add New Custom Publish Key / Setting */}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newPubTitle.trim()) return;
              try {
                await apiFetch('/api/admin/publish-config', {
                  method: 'POST',
                  body: JSON.stringify({
                    title: newPubTitle.trim(),
                    description: newPubDesc.trim(),
                    category: newPubCat,
                    value: newPubValue.trim(),
                    isSecret: newPubSecret,
                  }),
                });
                setNewPubTitle('');
                setNewPubDesc('');
                setNewPubValue('');
                setNewPubSecret(true);
                await loadPublishConfigs();
                await loadOverview();
                showToast('New setting added & saved!', 'success');
              } catch (err: any) {
                showToast(err.message, 'error');
              }
            }}
            className="nova-card p-5 space-y-3 bg-blue-50/30 border-blue-200"
          >
            <div className="flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#0055FF]" />
              <h3 className="text-sm font-bold italic text-[#0A0F1C]">Add New Config / API Key</h3>
            </div>
            <p className="text-xs italic text-slate-600">
              Need an extra API key (like OpenAI, Gemini, Telegram Bot, SMTP, etc.)? Give it a title and save the value below.
            </p>
            <div className="grid sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-bold italic text-slate-700 block mb-1">Setting / Key Title</label>
                <input
                  value={newPubTitle}
                  onChange={(e) => setNewPubTitle(e.target.value)}
                  placeholder="e.g. AI Chatbot API Key"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                  required
                />
              </div>
              <div>
                <label className="text-[11px] font-bold italic text-slate-700 block mb-1">Category</label>
                <select
                  value={newPubCat}
                  onChange={(e) => setNewPubCat(e.target.value as PublishConfigCategory)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                >
                  <option value="ai_api">AI &amp; APIs</option>
                  <option value="google_seo">Google &amp; SEO</option>
                  <option value="auth_oauth">Auth / OAuth</option>
                  <option value="payments">Payments</option>
                  <option value="domain_hosting">Domain &amp; Hosting</option>
                  <option value="custom">Custom</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-[11px] font-bold italic text-slate-700 block mb-1">Short Note (optional)</label>
              <input
                value={newPubDesc}
                onChange={(e) => setNewPubDesc(e.target.value)}
                placeholder="Where or why this key is used..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold italic text-slate-700 block mb-1">API Key / Value</label>
              <input
                type={newPubSecret ? 'password' : 'text'}
                value={newPubValue}
                onChange={(e) => setNewPubValue(e.target.value)}
                placeholder="Paste your API key or setting value..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono-tabular text-xs"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-xs italic text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newPubSecret}
                  onChange={(e) => setNewPubSecret(e.target.checked)}
                  className="rounded border-slate-300 accent-[#0055FF]"
                />
                <span>Keep secret &amp; masked on server</span>
              </label>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#0055FF] hover:bg-[#0041C4] text-white text-xs font-bold italic inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add &amp; Save</span>
              </button>
            </div>
          </form>

          {/* Category Filter Row */}
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {([
              { id: 'all', label: 'All' },
              { id: 'google_seo', label: 'Google & SEO' },
              { id: 'domain_hosting', label: 'Domain & Hosting' },
              { id: 'ai_api', label: 'AI & APIs' },
              { id: 'auth_oauth', label: 'Auth / OAuth' },
              { id: 'payments', label: 'Payments' },
              { id: 'custom', label: 'Custom' },
            ] as const).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setPublishFilter(cat.id)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold italic whitespace-nowrap shrink-0 transition-colors ${
                  publishFilter === cat.id
                    ? 'bg-[#0A0F1C] text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* List of Publish Config Items (Title -> Helper -> Input Box -> Save Button) */}
          <div className="space-y-3">
            {publishItems
              .filter((item) => publishFilter === 'all' || item.category === publishFilter)
              .map((item) => {
                const draft = publishDrafts[item.id] ?? '';
                const isRevealed = Boolean(revealedSecrets[item.id]);
                const isLongText = item.key === 'seo_meta_description';
                return (
                  <div key={item.id} className="nova-card p-4 sm:p-5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-bold italic text-[#0A0F1C]">{item.title}</h4>
                          {item.isSecret && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                              <Lock className="w-2.5 h-2.5" /> Secret
                            </span>
                          )}
                          {item.hasValue && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                              <Check className="w-2.5 h-2.5" /> Saved
                            </span>
                          )}
                        </div>
                        <p className="text-xs italic text-slate-500 mt-0.5">{item.description}</p>
                      </div>
                      {item.isCustom && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await apiFetch(`/api/admin/publish-config/${item.id}`, { method: 'DELETE' });
                              await loadPublishConfigs();
                              await loadOverview();
                              showToast(`Removed "${item.title}"`, 'info');
                            } catch (err: any) {
                              showToast(err.message, 'error');
                            }
                          }}
                          className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 shrink-0"
                          title="Delete custom field"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <div className="relative flex-1">
                        {isLongText ? (
                          <textarea
                            rows={2}
                            value={draft}
                            onChange={(e) => setPublishDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))}
                            placeholder={item.placeholder}
                            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:border-[#0055FF] focus:outline-none text-xs"
                          />
                        ) : (
                          <input
                            type={item.isSecret && !isRevealed && !draft.startsWith('••••') ? 'password' : 'text'}
                            value={draft}
                            onChange={(e) => setPublishDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))}
                            placeholder={item.placeholder}
                            className={`w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0055FF] focus:outline-none font-mono-tabular text-xs ${
                              item.isSecret ? 'pr-10' : ''
                            }`}
                          />
                        )}
                        {item.isSecret && (
                          <button
                            type="button"
                            onClick={async () => {
                              if (isRevealed) {
                                setRevealedSecrets((prev) => ({ ...prev, [item.id]: false }));
                                setPublishDrafts((prev) => ({ ...prev, [item.id]: item.value }));
                                return;
                              }
                              try {
                                const res = await apiFetch<{ value: string }>(`/api/admin/publish-config/${item.id}/reveal`, {
                                  method: 'POST',
                                });
                                setRevealedSecrets((prev) => ({ ...prev, [item.id]: true }));
                                setPublishDrafts((prev) => ({ ...prev, [item.id]: res.value || '' }));
                              } catch (err: any) {
                                showToast(err.message, 'error');
                              }
                            }}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0055FF]"
                            title={isRevealed ? 'Hide value' : 'Reveal saved value'}
                          >
                            {isRevealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={savingPubId === item.id}
                        onClick={async () => {
                          setSavingPubId(item.id);
                          try {
                            const res = await apiFetch<{ item: PublishConfigItem }>(`/api/admin/publish-config/${item.id}`, {
                              method: 'PUT',
                              body: JSON.stringify({ value: draft }),
                            });
                            setPublishItems((prev) => prev.map((x) => (x.id === item.id ? res.item : x)));
                            setPublishDrafts((prev) => ({ ...prev, [item.id]: res.item.value }));
                            setRevealedSecrets((prev) => ({ ...prev, [item.id]: false }));
                            onSiteMetaChanged?.();
                            await loadOverview();
                            showToast(`Saved "${item.title}"!`, 'success');
                          } catch (err: any) {
                            showToast(err.message, 'error');
                          } finally {
                            setSavingPubId(null);
                          }
                        }}
                        className="px-4 py-2.5 rounded-xl bg-[#0055FF] hover:bg-[#0041C4] disabled:opacity-60 text-white text-xs font-bold italic inline-flex items-center justify-center gap-1.5 shrink-0"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{savingPubId === item.id ? 'Saving...' : 'Save'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* User Manage */}
      {tab === 'users' && (
        <div className="space-y-4">
          {data.users.map((u) => {
            const userProjects = data.projects.filter((p) => p.ownerId === u.id);
            return (
              <div key={u.id} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="font-bold italic text-sm text-slate-900 flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-[#0055FF]" />
                      <span>{u.name}</span>
                      <span className="text-xs font-mono-tabular text-slate-500">@{u.username}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {u.email} · {u.phone} · Role: <strong>{u.role}</strong>
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Device: <strong>{u.deviceName}</strong> · Joined: {new Date(u.signupAt).toLocaleString()}
                    </p>
                    <p className="text-[11px] font-mono-tabular text-slate-700 mt-1">
                      Secret Code: <strong>{u.secretCode}</strong> · Coins: <strong>{u.coins}</strong>
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await apiFetch(`/api/admin/users/${u.id}/rotate-secret`, { method: 'POST' });
                        await loadOverview();
                        showToast(`Rotated secret for @${u.username} -> ${res.newCode}`, 'success');
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-[#0055FF] text-[11px] font-bold italic inline-flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" /> Rotate Secret
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/api/admin/users/${u.id}/coins`, { method: 'POST', body: JSON.stringify({ delta: 50 }) });
                        await loadOverview();
                        showToast(`Added 50 Coins to @${u.username}`, 'success');
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50 text-amber-800 text-[11px] font-bold italic"
                    >
                      +50 Coins
                    </button>
                  </div>
                </div>

                {userProjects.length > 0 && (
                  <div className="border-t border-slate-100 pt-2.5 space-y-1.5">
                    <p className="text-[11px] font-bold italic text-slate-500">Projects ({userProjects.length})</p>
                    {userProjects.map((p) => (
                      <div key={p.id} className="flex items-center justify-between text-xs bg-slate-50 px-3 py-2 rounded-lg">
                        <span className="font-mono-tabular">
                          <strong>{p.name}</strong> · {p.usedToday}/{p.dailyLimit >= 999999 ? '∞' : p.dailyLimit} · {p.status}
                        </span>
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/api/admin/projects/${p.id}/ban`, {
                              method: 'POST',
                              body: JSON.stringify({ ban: p.status !== 'banned' }),
                            });
                            await loadOverview();
                            showToast(p.status === 'banned' ? 'Project unbanned.' : 'Project banned.', 'warning');
                          }}
                          className={`px-2 py-1 rounded text-[11px] font-bold inline-flex items-center gap-1 ${
                            p.status === 'banned' ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
                          }`}
                        >
                          <Ban className="w-3 h-3" /> {p.status === 'banned' ? 'Unban' : 'Ban'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Paid NVRE Keys & Purchase Voucher Manager */}
      {tab === 'nvre' && (
        <div className="space-y-4">
          <div className="nova-card p-5 space-y-4">
            <div>
              <h3 className="text-sm font-bold italic text-[#0A0F1C] flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#0055FF]" />
                <span>Issue Paid NVRE Keys &amp; Purchase Vouchers</span>
              </h3>
              <p className="text-xs italic text-slate-500 mt-0.5">
                All NVRE signup keys are paid. Issue a direct 1-time key or a payment voucher code (`NPAY-...`) after receiving payment.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              <select
                value={`${nvrePlanLabel}|${nvrePriceLabel}`}
                onChange={(e) => {
                  const [pl, pr] = e.target.value.split('|');
                  setNvrePlanLabel(pl);
                  setNvrePriceLabel(pr);
                }}
                className="px-3 py-2.5 rounded-xl border border-slate-300 text-xs bg-white font-semibold"
              >
                <option value="Single Developer NVRE Key|150 Tk">Single Developer NVRE Key — 150 Tk</option>
                <option value="Starter Studio Pack|390 Tk">Starter Studio Pack — 390 Tk</option>
                <option value="Pro Developer License|750 Tk">Pro Developer License — 750 Tk</option>
              </select>
              <input
                value={nvrePriceLabel}
                onChange={(e) => setNvrePriceLabel(e.target.value)}
                placeholder="Price label (e.g. 150 Tk)"
                className="px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-mono-tabular"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={async () => {
                  try {
                    const res = await apiFetch<{ nvreKey: { key: string } }>('/api/admin/nvre-keys', {
                      method: 'POST',
                      body: JSON.stringify({ planLabel: nvrePlanLabel, priceLabel: nvrePriceLabel }),
                    });
                    await loadOverview();
                    showToast(`Issued Paid NVRE Key: ${res.nvreKey.key}`, 'success');
                  } catch (err: any) {
                    showToast(err.message, 'error');
                  }
                }}
                className="px-4 py-2.5 rounded-xl bg-[#0055FF] hover:bg-[#0041C4] text-white text-xs font-bold italic inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Generate Paid 1-Time NVRE Key</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const res = await apiFetch<{ voucher: { code: string } }>('/api/admin/nvre-purchase-codes', {
                      method: 'POST',
                      body: JSON.stringify({ planLabel: nvrePlanLabel, priceLabel: nvrePriceLabel }),
                    });
                    await loadOverview();
                    showToast(`Issued Payment Voucher: ${res.voucher.code}`, 'success');
                  } catch (err: any) {
                    showToast(err.message, 'error');
                  }
                }}
                className="px-4 py-2.5 rounded-xl bg-[#0A0F1C] hover:bg-slate-800 text-white text-xs font-bold italic inline-flex items-center gap-1.5"
              >
                <Gift className="w-3.5 h-3.5" />
                <span>Create Payment Voucher (NPAY)</span>
              </button>
            </div>
          </div>

          <div className="nova-card overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <h4 className="text-xs font-bold italic text-[#0A0F1C]">
                Payment Vouchers ({(data.nvrePurchaseCodes || []).length})
              </h4>
              <span className="text-[11px] italic text-slate-400">Used on Paid NVRE Checkout page</span>
            </div>
            <div className="divide-y divide-slate-100">
              {(data.nvrePurchaseCodes || []).length === 0 ? (
                <p className="p-4 text-xs italic text-slate-400 text-center">No payment vouchers created yet.</p>
              ) : (
                (data.nvrePurchaseCodes || []).map((v) => (
                  <div key={v.code} className="px-4 py-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono-tabular text-sm font-bold text-[#0A0F1C]">{v.code}</div>
                      <div className="text-[11px] italic text-slate-500">
                        {v.planLabel} · {v.priceLabel} ·{' '}
                        <span className={v.redeemed ? 'text-slate-400 font-semibold' : 'text-emerald-600 font-bold'}>
                          {v.redeemed ? 'Redeemed' : 'Paid / Available'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(v.code).catch(() => {});
                        setCopiedCode(v.code);
                        setTimeout(() => setCopiedCode(null), 1500);
                      }}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-[#0055FF] inline-flex items-center gap-1 shrink-0"
                    >
                      {copiedCode === v.code ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedCode === v.code ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="nova-card overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <h4 className="text-xs font-bold italic text-[#0A0F1C]">
                Direct 1-Time NVRE Keys ({(data.nvreKeys || []).length})
              </h4>
              <span className="text-[11px] italic text-slate-400">Used directly on Sign Up</span>
            </div>
            <div className="divide-y divide-slate-100">
              {(data.nvreKeys || []).length === 0 ? (
                <p className="p-4 text-xs italic text-slate-400 text-center">No NVRE keys issued yet.</p>
              ) : (
                (data.nvreKeys || []).map((k) => (
                  <div key={k.key} className="px-4 py-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono-tabular text-sm font-bold text-[#0A0F1C] truncate">{k.key}</div>
                      <div className="text-[11px] italic text-slate-500">
                        {k.planLabel || 'NVRE Key'} · {k.priceLabel || 'Paid'} ·{' '}
                        <span className={k.used ? 'text-slate-400 font-semibold' : k.paid ? 'text-emerald-600 font-bold' : 'text-amber-600 font-bold'}>
                          {k.used ? `Used by @${k.usedByUsername || 'user'}` : k.paid ? 'Paid / Available' : 'Unpaid (Blocked)'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(k.key).catch(() => {});
                        setCopiedCode(k.key);
                        setTimeout(() => setCopiedCode(null), 1500);
                      }}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-[#0055FF] inline-flex items-center gap-1 shrink-0"
                    >
                      {copiedCode === k.key ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedCode === k.key ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Packages & Discount Offers */}
      {tab === 'packages' && (
        <div className="space-y-4">
          <div className="nova-card p-4 space-y-3">
            <h3 className="text-sm font-bold italic text-slate-900 flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-[#0055FF]" /> Add New Package
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <input value={newPkgTitle} onChange={(e) => setNewPkgTitle(e.target.value)} placeholder="Title" className="px-3 py-2 rounded-lg border border-slate-300 text-xs" />
              <select value={newPkgCat} onChange={(e) => setNewPkgCat(e.target.value as PackageCategory)} className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white">
                <option value="coins">Coins (Tk)</option>
                <option value="premium">Premium</option>
                <option value="project_limit">Project Limit</option>
                <option value="blue_badge">Blue Badge</option>
              </select>
              <input type="number" value={newPkgAmount} onChange={(e) => setNewPkgAmount(e.target.value)} placeholder="Amount" className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono-tabular" />
              <input type="number" value={newPkgPrice} onChange={(e) => setNewPkgPrice(e.target.value)} placeholder="Price" className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono-tabular" />
            </div>
            <button
              type="button"
              onClick={async () => {
                if (!newPkgTitle.trim()) return;
                await apiFetch('/api/admin/packages', {
                  method: 'POST',
                  body: JSON.stringify({
                    title: newPkgTitle.trim(),
                    category: newPkgCat,
                    amount: Number(newPkgAmount),
                    price: Number(newPkgPrice),
                    currency: newPkgCat === 'coins' ? 'TK' : 'COIN',
                  }),
                });
                setNewPkgTitle('');
                await loadOverview();
                showToast('New package added!', 'success');
              }}
              className="px-4 py-2 rounded-xl bg-[#0055FF] text-white text-xs font-bold italic"
            >
              Add Package
            </button>
          </div>

          <div className="space-y-2.5">
            {data.packages.map((p) => (
              <div key={p.id} className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-bold italic text-sm text-slate-900">{p.title}</div>
                  <div className="text-xs text-slate-500">
                    {p.category} · Amount: <span className="font-mono-tabular">{p.amount}</span> · Price:{' '}
                    {p.discountActive ? (
                      <>
                        <span className="line-through mr-1">{p.price}</span>
                        <strong className="text-red-600">{p.discountPrice} {p.currency}</strong>
                      </>
                    ) : (
                      <strong className="font-mono-tabular">{p.price} {p.currency}</strong>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingPkg(p)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold italic flex items-center gap-1"
                >
                  <Tag className="w-3.5 h-3.5 text-[#0055FF]" /> Edit / Discount
                </button>
              </div>
            ))}
          </div>

          {editingPkg && (
            <div className="fixed inset-0 z-[115] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="animate-fade-scale w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-2xl p-5 space-y-3">
                <h3 className="text-base font-bold italic">Edit {editingPkg.title}</h3>
                <input
                  type="number"
                  value={editingPkg.price}
                  onChange={(e) => setEditingPkg({ ...editingPkg, price: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono-tabular"
                  placeholder="Base price"
                />
                <input
                  type="number"
                  value={editingPkg.amount}
                  onChange={(e) => setEditingPkg({ ...editingPkg, amount: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono-tabular"
                  placeholder="Product amount"
                />
                <label className="flex items-center gap-2 text-xs font-bold italic">
                  <input
                    type="checkbox"
                    checked={editingPkg.discountActive}
                    onChange={(e) => setEditingPkg({ ...editingPkg, discountActive: e.target.checked })}
                  />
                  <span>Enable Discount Offer</span>
                </label>
                {editingPkg.discountActive && (
                  <input
                    type="number"
                    value={editingPkg.discountPrice ?? editingPkg.price}
                    onChange={(e) => setEditingPkg({ ...editingPkg, discountPrice: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg border border-red-300 text-xs font-mono-tabular"
                    placeholder="Discounted price"
                  />
                )}
                <div className="flex gap-2">
                  <button type="button" onClick={() => setEditingPkg(null)} className="flex-1 py-2 rounded-lg border text-xs font-bold">Cancel</button>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/api/admin/packages/${editingPkg.id}`, {
                        method: 'PUT',
                        body: JSON.stringify(editingPkg),
                      });
                      setEditingPkg(null);
                      await loadOverview();
                      showToast('Package updated!', 'success');
                    }}
                    className="flex-1 py-2 rounded-lg bg-[#0055FF] text-white text-xs font-bold italic"
                  >
                    Save
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Redeem Code Creator */}
      {tab === 'redeem' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <h3 className="text-sm font-bold italic text-slate-900 flex items-center gap-2">
              <Gift className="w-4 h-4 text-[#0055FF]" /> Redeem Code Creator
            </h3>
            <div className="flex flex-wrap gap-2">
              <select
                value={selectedPkgId}
                onChange={(e) => setSelectedPkgId(e.target.value)}
                className="flex-1 min-w-[200px] px-3 py-2.5 rounded-xl border border-slate-300 text-xs bg-white"
              >
                {data.packages.map((p) => (
                  <option key={p.id} value={p.id}>{p.title} ({p.price} {p.currency})</option>
                ))}
              </select>
              <button
                type="button"
                onClick={async () => {
                  const res = await apiFetch('/api/admin/redeem-codes', {
                    method: 'POST',
                    body: JSON.stringify({ packageId: selectedPkgId }),
                  });
                  await loadOverview();
                  showToast(`Created code ${res.redeemCode.code}`, 'success');
                }}
                className="px-5 py-2.5 rounded-xl bg-[#0055FF] text-white text-xs font-bold italic"
              >
                Create Code
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
            {data.redeemCodes.map((r) => (
              <div key={r.id} className="px-4 py-3 flex items-center justify-between gap-2">
                <div>
                  <div className="font-mono-tabular text-sm font-bold text-slate-900">{r.code}</div>
                  <div className="text-[11px] text-slate-500 italic">
                    {r.packageTitle} · {r.redeemed ? `Redeemed by @${r.redeemedBy}` : 'Unused'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(r.code).catch(() => {});
                    setCopiedCode(r.id);
                    setTimeout(() => setCopiedCode(null), 1500);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-[#0055FF] inline-flex items-center gap-1"
                >
                  {copiedCode === r.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCode === r.id ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Website Management (Support Pin, Create Employee, All Reports) */}
      {tab === 'website' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <h3 className="text-sm font-bold italic text-slate-900 flex items-center gap-2">
              <Headphones className="w-4 h-4 text-emerald-600" /> Pin Global Support Account (Inbox Top)
            </h3>
            <div className="flex gap-2">
              <input
                value={pinnedDraft}
                onChange={(e) => setPinnedDraft(e.target.value)}
                placeholder="Username to pin globally"
                className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
              <button
                type="button"
                onClick={async () => {
                  try {
                    await apiFetch('/api/admin/pinned-support', {
                      method: 'POST',
                      body: JSON.stringify({ username: pinnedDraft.trim() }),
                    });
                    await loadOverview();
                    showToast('Global pinned support account updated!', 'success');
                  } catch (err: any) {
                    showToast(err.message, 'error');
                  }
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold italic"
              >
                Pin Account
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <h3 className="text-sm font-bold italic text-slate-900 flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[#0055FF]" /> Create Special Support Employee Account
            </h3>
            <div className="grid sm:grid-cols-2 gap-2.5">
              <input
                value={empName}
                onChange={(e) => setEmpName(e.target.value)}
                placeholder="Employee Name"
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
              <select
                value={empSpecialty}
                onChange={(e) => setEmpSpecialty(e.target.value as EmployeeSpecialty)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
              >
                <option value="Glitch Support">Glitch Support</option>
                <option value="Payment Reports">Payment Reports</option>
                <option value="All Problem Support">All Problem Support</option>
              </select>
            </div>
            <button
              type="button"
              onClick={async () => {
                try {
                  const res = await apiFetch('/api/admin/employees', {
                    method: 'POST',
                    body: JSON.stringify({ name: empName.trim(), specialty: empSpecialty }),
                  });
                  setCreatedEmpCreds(res.credentials);
                  setEmpName('');
                  await loadOverview();
                  showToast('Support Employee account created!', 'success');
                } catch (err: any) {
                  showToast(err.message, 'error');
                }
              }}
              className="px-4 py-2 rounded-xl bg-[#0055FF] text-white text-xs font-bold italic"
            >
              Create Employee Account
            </button>
            {createdEmpCreds && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs space-y-1 font-mono-tabular">
                <p><strong>Employee Name:</strong> {createdEmpCreds.employeeName}</p>
                <p><strong>Specialty:</strong> {createdEmpCreds.specialty}</p>
                <p><strong>Username:</strong> {createdEmpCreds.username}</p>
                <p><strong>Password:</strong> {createdEmpCreds.password}</p>
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-bold italic text-slate-900">All Reports ({data.reports.length})</h3>
            {data.reports.length === 0 ? (
              <p className="text-xs italic text-slate-400 bg-white border border-slate-200 rounded-xl p-5 text-center">No user reports yet.</p>
            ) : (
              data.reports.map((r) => (
                <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold italic text-sm">{r.subject} — @{r.reporterUsername}</span>
                    <span className={`text-[11px] font-bold ${r.status === 'Pending' ? 'text-amber-600' : 'text-emerald-600'}`}>{r.status}</span>
                  </div>
                  <p className="text-xs text-slate-600">{r.message}</p>
                  {r.reply ? (
                    <p className="text-xs bg-emerald-50 border border-emerald-200 p-2 rounded-lg text-emerald-900">
                      <strong>Reply:</strong> {r.reply}
                    </p>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        value={replyDrafts[r.id] || ''}
                        onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [r.id]: e.target.value }))}
                        placeholder="Write support reply..."
                        className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/api/staff/reports/${r.id}/reply`, {
                            method: 'POST',
                            body: JSON.stringify({ reply: replyDrafts[r.id] || 'Resolved by support.' }),
                          });
                          await loadOverview();
                          showToast('Report marked Checked & Solved!', 'success');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold italic"
                      >
                        Reply & Solve
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function EmployeeReportsPanel({
  showToast,
}: {
  showToast: (msg: string, variant?: 'info' | 'success' | 'warning' | 'error' | 'freeze', italic?: boolean) => void;
}) {
  const [reports, setReports] = useState<SupportReport[]>([]);
  const [replies, setReplies] = useState<Record<string, string>>({});

  const load = async () => {
    try {
      const res = await apiFetch<{ reports: SupportReport[] }>('/api/staff/reports');
      setReports(res.reports);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-4 pb-28">
      <h1 className="text-2xl font-bold italic text-slate-900 flex items-center gap-2">
        <Headphones className="w-6 h-6 text-emerald-600" />
        <span>Support Report Desk</span>
      </h1>
      {reports.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs italic text-slate-500">
          No pending support reports.
        </div>
      ) : (
        reports.map((r) => (
          <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold italic text-sm text-slate-900">{r.subject}</span>
              <span className={`text-[11px] font-bold italic ${r.status === 'Pending' ? 'text-amber-600' : 'text-emerald-600'}`}>
                {r.status}
              </span>
            </div>
            <p className="text-xs text-slate-500">From: @{r.reporterUsername}</p>
            <p className="text-xs text-slate-700">{r.message}</p>
            {r.reply ? (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950">
                <strong>Solved by @{r.repliedBy}:</strong> {r.reply}
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  value={replies[r.id] || ''}
                  onChange={(e) => setReplies((prev) => ({ ...prev, [r.id]: e.target.value }))}
                  placeholder="Write solution reply..."
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/api/staff/reports/${r.id}/reply`, {
                      method: 'POST',
                      body: JSON.stringify({ reply: replies[r.id] || 'Issue checked and solved.' }),
                    });
                    await load();
                    showToast('Report Checked & Solved!', 'success');
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold italic"
                >
                  Mark Solved
                </button>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}
