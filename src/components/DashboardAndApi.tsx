import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Ban,
  BookOpen,
  Calendar,
  Check,
  Clock,
  Copy,
  Crown,
  Download,
  FlaskConical,
  Headphones,
  KeyRound,
  LogOut,
  Pause,
  Play,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Snowflake,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CreationTimeOption,
  KeyExpireOption,
  LangCode,
  LoadSpeedOption,
  ProjectRecord,
  UserPublic,
} from '../types';
import { apiFetch, formatCountdown } from '../lib/api';
import { getDict } from '../lib/i18n';
import { NOVA_LOGO, TypingText } from './NovaUI';

const EXPIRE_OPTIONS: KeyExpireOption[] = [
  '1 Hour',
  '3 Hour',
  '6 Hour',
  '12 Hour',
  '24 Hour',
  '3 Day',
  '7 Day',
  '14 Day',
  '30 Day',
];

const FREEZE_PRESETS = [
  { label: '30 Min', minutes: 30 },
  { label: '1 Hour', minutes: 60 },
  { label: '3 Hour', minutes: 180 },
  { label: '6 Hour', minutes: 360 },
  { label: '12 Hour', minutes: 720 },
  { label: '15 Hour', minutes: 900 },
];

export function DashboardHome({
  user,
  projects,
  projectLimit,
  ownerSecretCode,
  lang,
  onRefresh,
  onUserUpdate,
  onOpenApiDetail,
  onOpenTestApi,
  onOpenGuide,
  onOpenStore,
  onOpenSupport,
  showToast,
}: {
  user: UserPublic;
  projects: ProjectRecord[];
  projectLimit: number;
  ownerSecretCode: string;
  lang: LangCode;
  onRefresh: () => Promise<void>;
  onUserUpdate: (u: UserPublic) => void;
  onOpenApiDetail: (p: ProjectRecord) => void;
  onOpenTestApi?: () => void;
  onOpenGuide?: () => void;
  onOpenStore?: () => void;
  onOpenSupport?: () => void;
  showToast: (msg: string, variant?: 'info' | 'success' | 'warning' | 'error' | 'freeze', italic?: boolean) => void;
}) {
  const dict = getDict(lang);
  const [viewAll, setViewAll] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [projectSearch, setProjectSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ProjectRecord['status']>('all');
  const [activeProject, setActiveProject] = useState<ProjectRecord | null>(null);
  const [actionModalOpen, setActionModalOpen] = useState(false);
  const [freezeModalOpen, setFreezeModalOpen] = useState(false);
  const [freezeMinutes, setFreezeMinutes] = useState(60);
  const [manualFreezeHours, setManualFreezeHours] = useState('2');

  // Escalation modals
  const [manageStoppedOpen, setManageStoppedOpen] = useState(false);
  const [cautionOpen, setCautionOpen] = useState(false);
  const [cautionLang, setCautionLang] = useState<'en' | 'bn' | 'hi'>(
    lang === 'bn' ? 'bn' : lang === 'hi' ? 'hi' : 'en'
  );
  const [cautionTypingDone, setCautionTypingDone] = useState(false);
  const [deactivatedOpen, setDeactivatedOpen] = useState(false);

  const [nowTick, setNowTick] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const filteredProjects = projects.filter((p) => {
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
    const q = projectSearch.trim().toLowerCase();
    const matchesQuery =
      !q || p.name.toLowerCase().includes(q) || p.startupCode.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });
  const displayedProjects = viewAll ? filteredProjects : filteredProjects.slice(0, 5);

  const openProjectSettings = (p: ProjectRecord) => {
    setActiveProject(p);
    setActionModalOpen(true);
  };

  const handleFreeze = async (mins: number) => {
    if (!activeProject) return;
    try {
      const clamped = Math.min(900, Math.max(1, mins));
      const res = await apiFetch(`/api/projects/${activeProject.id}/freeze`, {
        method: 'POST',
        body: JSON.stringify({ minutes: clamped }),
      });
      setFreezeModalOpen(false);
      setActionModalOpen(false);
      await onRefresh();
      showToast(res.toast, 'freeze', true);
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleStop = async (simulateDays = 0) => {
    if (!activeProject) return;
    try {
      const res = await apiFetch(`/api/projects/${activeProject.id}/stop`, {
        method: 'POST',
        body: JSON.stringify({ simulateDays }),
      });
      setActionModalOpen(false);
      await onRefresh();
      showToast(res.toast, 'warning', true);
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleStart = async (p: ProjectRecord) => {
    try {
      await apiFetch(`/api/projects/${p.id}/start`, { method: 'POST' });
      setActionModalOpen(false);
      setManageStoppedOpen(false);
      await onRefresh();
      showToast(`${p.name} key generation resumed.`, 'success');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const rowFlashClass = (p: ProjectRecord) => {
    if (p.status === 'deactivated') return 'bg-red-600 text-white border-red-700';
    if (p.status === 'stopped' && p.stopExtendedDays >= 6) return 'animate-red-flash-fast border-red-500';
    if (p.status === 'stopped' && p.stopExtendedDays >= 3) return 'animate-red-flash-med border-red-400';
    if (p.status === 'stopped' && p.stopExtendedDays >= 1) return 'animate-red-flash-slow border-red-300';
    return 'bg-white border-slate-200 hover:bg-slate-50/70';
  };

  return (
    <div className="space-y-5 pb-28">
      {/* Header Title Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold italic text-slate-900 inline-flex items-center gap-2 flex-wrap">
            {viewAll ? (
              'All Projects'
            ) : (
              <>
                <span>{dict.dashboardOf} {user.name}</span>
                {user.blueBadge && (
                  <BadgeCheck className="w-6 h-6 text-[#0055FF] shrink-0" aria-label="Verified" />
                )}
              </>
            )}
          </h1>
          <p className="text-xs italic text-slate-500 mt-0.5">
            {user.planName} &middot; Daily Limit: <span className="font-mono-tabular font-semibold text-slate-700">{user.dailyKeyLimit >= 999999 ? 'Unlimited' : user.dailyKeyLimit}</span> &middot; Projects: <span className="font-mono-tabular font-semibold text-slate-700">{projects.length} / {projectLimit}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          {viewAll && (
            <button
              type="button"
              onClick={() => setViewAll(false)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold italic text-slate-700 inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{dict.back}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="px-4 py-2 rounded-xl bg-[#0055FF] hover:bg-[#0041C4] text-white text-xs font-bold italic inline-flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{dict.createProject}</span>
          </button>
        </div>
      </div>

      {/* Crisp Stat Strip */}
      {!viewAll && (
        <div className="grid grid-cols-3 gap-3">
          <div className="nova-card rounded-2xl p-4">
            <p className="text-[11px] font-semibold italic text-slate-500">Projects</p>
            <p className="font-mono-tabular text-2xl font-extrabold text-[#0A0F1C] mt-0.5">
              {projects.length}<span className="text-sm font-medium text-slate-400"> / {projectLimit}</span>
            </p>
          </div>
          <div className="nova-card rounded-2xl p-4">
            <p className="text-[11px] font-semibold italic text-slate-500">Keys Generated</p>
            <p className="font-mono-tabular text-2xl font-extrabold text-[#0055FF] mt-0.5">
              {projects.reduce((s, p) => s + p.totalCreatedKeys, 0)}
            </p>
          </div>
          <div className="nova-card rounded-2xl p-4">
            <p className="text-[11px] font-semibold italic text-slate-500">Active APIs</p>
            <p className="font-mono-tabular text-2xl font-extrabold text-emerald-600 mt-0.5">
              {projects.filter((p) => p.status === 'active').length}
            </p>
          </div>
        </div>
      )}

      {/* Quick Actions Developer Strip */}
      {!viewAll && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {onOpenTestApi && (
            <button
              type="button"
              onClick={onOpenTestApi}
              className="nova-card rounded-xl px-3.5 py-2.5 flex items-center gap-2.5 text-left hover:border-[#0055FF] hover:bg-blue-50/40 transition-colors"
            >
              <span className="w-8 h-8 rounded-lg bg-[#0A0F1C] text-sky-400 flex items-center justify-center shrink-0">
                <FlaskConical className="w-4 h-4" />
              </span>
              <span className="text-xs font-bold italic text-[#0A0F1C]">Test API</span>
            </button>
          )}
          {onOpenGuide && (
            <button
              type="button"
              onClick={onOpenGuide}
              className="nova-card rounded-xl px-3.5 py-2.5 flex items-center gap-2.5 text-left hover:border-[#0055FF] hover:bg-blue-50/40 transition-colors"
            >
              <span className="w-8 h-8 rounded-lg bg-blue-50 text-[#0055FF] flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" />
              </span>
              <span className="text-xs font-bold italic text-[#0A0F1C]">API Guide</span>
            </button>
          )}
          {onOpenStore && (
            <button
              type="button"
              onClick={onOpenStore}
              className="nova-card rounded-xl px-3.5 py-2.5 flex items-center gap-2.5 text-left hover:border-[#0055FF] hover:bg-blue-50/40 transition-colors"
            >
              <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Crown className="w-4 h-4" />
              </span>
              <span className="text-xs font-bold italic text-[#0A0F1C]">Store &amp; Free Coins</span>
            </button>
          )}
          {onOpenSupport && (
            <button
              type="button"
              onClick={onOpenSupport}
              className="nova-card rounded-xl px-3.5 py-2.5 flex items-center gap-2.5 text-left hover:border-[#0055FF] hover:bg-blue-50/40 transition-colors"
            >
              <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <Headphones className="w-4 h-4" />
              </span>
              <span className="text-xs font-bold italic text-[#0A0F1C]">24/7 Support</span>
            </button>
          )}
        </div>
      )}

      {/* Search & Status Filter Bar */}
      {projects.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={projectSearch}
              onChange={(e) => setProjectSearch(e.target.value)}
              placeholder="Search project name or prefix..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white focus:border-[#0055FF] focus:outline-none text-xs"
            />
          </div>
          <div className="flex gap-1 overflow-x-auto pb-0.5">
            {(['all', 'active', 'frozen', 'stopped', 'deactivated'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold italic capitalize whitespace-nowrap shrink-0 transition-colors ${
                  statusFilter === st
                    ? 'bg-[#0A0F1C] text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Projects Box */}
      <div className="nova-card rounded-2xl overflow-hidden">
        <div className={`grid ${viewAll ? 'grid-cols-[44px_1fr_115px_42px_78px]' : 'grid-cols-[1fr_115px_44px]'} px-4 py-3 bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold tracking-wider text-slate-500`}>
          {viewAll && <span>#</span>}
          <span>{dict.projectName}</span>
          <span className="text-right">{dict.apiUsage}</span>
          <span />
          {viewAll && <span className="text-right">Action</span>}
        </div>

        {displayedProjects.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <KeyRound className="w-7 h-7 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold italic text-slate-600">
              {projects.length === 0 ? 'No projects yet.' : 'No projects match your filter.'}
            </p>
            {projects.length === 0 && (
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="mt-1 px-4 py-2 rounded-xl bg-[#0055FF] text-white text-xs font-bold italic"
              >
                Create First Project
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {displayedProjects.map((p, idx) => {
              const totalLimit = p.dailyLimit + p.rolloverBonus;
              const isDeactivated = p.status === 'deactivated';
              const isEscalatingStop = p.status === 'stopped' && p.stopExtendedDays >= 1;
              const freezeLeft = p.status === 'frozen' && p.frozenUntil ? Math.max(0, p.frozenUntil - nowTick) : 0;

              return (
                <div
                  key={p.id}
                  className={`grid ${
                    viewAll ? 'grid-cols-[44px_1fr_115px_42px_78px]' : 'grid-cols-[1fr_115px_44px]'
                  } items-center px-4 py-3.5 transition-colors border-b last:border-b-0 ${rowFlashClass(p)}`}
                >
                  {viewAll && (
                    <span className={`font-mono-tabular text-xs font-semibold ${isDeactivated ? 'text-white/90' : 'text-slate-400'}`}>
                      {idx + 1}
                    </span>
                  )}

                  {/* Project Name */}
                  <div className="min-w-0 pr-2">
                    {isDeactivated ? (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveProject(p);
                          setDeactivatedOpen(true);
                        }}
                        className="text-left"
                      >
                        <span className="font-bold italic text-sm text-white uppercase tracking-wide">
                          {dict.deactivatedTitle}
                        </span>
                        <p className="text-[11px] text-red-100 italic truncate">{p.name} — Click to reactivate</p>
                      </button>
                    ) : (
                      <div>
                        <button
                          type="button"
                          onClick={() => onOpenApiDetail(p)}
                          className="font-bold italic text-sm text-slate-900 hover:text-[#0055FF] truncate block text-left"
                        >
                          {p.name}
                        </button>
                        {p.status === 'frozen' && freezeLeft > 0 && (
                          <div className="flex items-center gap-1 text-[11px] text-sky-700 font-medium italic">
                            <Snowflake className="w-3 h-3" />
                            <span>Paused · {formatCountdown(freezeLeft)}</span>
                          </div>
                        )}
                        {p.status === 'stopped' && !isEscalatingStop && (
                          <div className="flex items-center gap-1 text-[11px] text-amber-700 font-medium italic">
                            <AlertTriangle className="w-3 h-3" />
                            <span>Stopped for issue</span>
                          </div>
                        )}
                        {isEscalatingStop && (
                          <p className="text-[11px] font-bold italic text-red-700">
                            {p.stopExtendedDays >= 6 ? dict.sixDaysEndingSoon : `Stopped · Day ${p.stopExtendedDays}/7`}
                          </p>
                        )}
                        {p.status === 'banned' && (
                          <div className="flex items-center gap-1 text-[11px] text-red-700 font-bold italic">
                            <Ban className="w-3 h-3" />
                            <span>Banned by Admin</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* API Usage (blurred when stopped >= 1 day escalation) */}
                  <div className="text-right relative">
                    <span
                      className={`font-mono-tabular text-xs font-bold ${
                        isDeactivated ? 'text-white blur-[2px]' : isEscalatingStop ? 'blur-sm select-none text-slate-500' : 'text-slate-900'
                      }`}
                    >
                      [ {p.usedToday} / {totalLimit >= 999999 ? '∞' : totalLimit} ]
                    </span>
                    {isEscalatingStop && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveProject(p);
                          setManageStoppedOpen(true);
                        }}
                        className="absolute inset-0 m-auto h-6 px-2.5 rounded-md bg-red-600 text-white text-[10px] font-bold italic whitespace-nowrap w-fit shadow"
                      >
                        {dict.manage}
                      </button>
                    )}
                  </div>

                  {/* Setting icon */}
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (isDeactivated) {
                          setActiveProject(p);
                          setDeactivatedOpen(true);
                        } else if (isEscalatingStop) {
                          setActiveProject(p);
                          setManageStoppedOpen(true);
                        } else {
                          openProjectSettings(p);
                        }
                      }}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                        isDeactivated
                          ? 'text-white/80 hover:bg-red-700 blur-[1px]'
                          : isEscalatingStop
                          ? 'blur-sm pointer-events-none'
                          : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                      }`}
                      aria-label="Project Settings"
                    >
                      <Settings className="w-4 h-4" />
                    </button>
                  </div>

                  {viewAll && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => onOpenApiDetail(p)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-bold italic text-slate-700 hover:border-[#0055FF] hover:text-[#0055FF]"
                      >
                        {dict.manage}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {!viewAll && projects.length > 0 && (
          <div className="px-4 py-2.5 bg-slate-50/70 border-t border-slate-200 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setViewAll(true)}
              className="text-xs font-bold italic text-[#0055FF] hover:underline"
            >
              {dict.viewAllProjects} ({projects.length})
            </button>
            <span className="text-[11px] text-slate-400 italic">Max 5 shown on Home</span>
          </div>
        )}
      </div>

      {/* Auto-typing looping notice box */}
      <div className="rounded-2xl border border-amber-200/90 bg-amber-50/80 px-4 py-3.5 text-xs font-medium italic text-amber-950 min-h-[60px] flex items-start gap-2.5 shadow-xs">
        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <TypingText text={dict.dailyLimitLoop} speedMs={24} loop loopPauseMs={2000} />
      </div>

      {/* Create Project Modal */}
      {createOpen && (
        <CreateProjectModal
          ownerSecretCode={ownerSecretCode}
          onClose={() => setCreateOpen(false)}
          onCreated={async () => {
            await onRefresh();
          }}
          showToast={showToast}
        />
      )}

      {/* Project 3-Option Settings Popup */}
      {actionModalOpen && activeProject && (
        <div className="fixed inset-0 z-[105] bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="animate-fade-scale w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-2xl p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold italic text-slate-900">{activeProject.name}</h3>
              <button type="button" onClick={() => setActionModalOpen(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setActionModalOpen(false);
                setFreezeModalOpen(true);
              }}
              className="w-full py-2.5 px-4 rounded-xl border border-sky-200 bg-sky-50 text-sky-900 text-xs font-bold italic flex items-center gap-2 hover:bg-sky-100"
            >
              <Snowflake className="w-4 h-4 text-sky-600" />
              <span>{dict.freezeApi}</span>
            </button>
            <button
              type="button"
              onClick={() => handleStop(0)}
              className="w-full py-2.5 px-4 rounded-xl border border-amber-200 bg-amber-50 text-amber-950 text-xs font-bold italic flex items-center gap-2 hover:bg-amber-100"
            >
              <Square className="w-4 h-4 text-amber-600" />
              <span>{dict.stopApi}</span>
            </button>
            {activeProject.status !== 'active' && activeProject.status !== 'banned' && (
              <button
                type="button"
                onClick={() => handleStart(activeProject)}
                className="w-full py-2.5 px-4 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900 text-xs font-bold italic flex items-center gap-2 hover:bg-emerald-100"
              >
                <Play className="w-4 h-4 text-emerald-600" />
                <span>{dict.startTheKey}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setActionModalOpen(false);
                onOpenApiDetail(activeProject);
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-900 text-white text-xs font-bold italic flex items-center justify-center gap-2 hover:bg-slate-800"
            >
              <Settings className="w-4 h-4" />
              <span>Open Full API Controls</span>
            </button>
          </div>
        </div>
      )}

      {/* Freeze Duration Modal */}
      {freezeModalOpen && activeProject && (
        <div className="fixed inset-0 z-[106] bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="animate-fade-scale w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold italic text-slate-900 flex items-center gap-2">
                <Snowflake className="w-4 h-4 text-sky-600" />
                <span>Freeze {activeProject.name}</span>
              </h3>
              <button type="button" onClick={() => setFreezeModalOpen(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 italic">
              Maximum 15 hours. Unused daily keys remain saved and roll over to tomorrow.
            </p>
            <div className="grid grid-cols-3 gap-2">
              {FREEZE_PRESETS.map((pr) => (
                <button
                  key={pr.label}
                  type="button"
                  onClick={() => setFreezeMinutes(pr.minutes)}
                  className={`py-2 rounded-lg border text-xs font-semibold transition-colors ${
                    freezeMinutes === pr.minutes
                      ? 'bg-sky-600 text-white border-sky-600'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {pr.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0.5}
                max={15}
                step={0.5}
                value={manualFreezeHours}
                onChange={(e) => {
                  setManualFreezeHours(e.target.value);
                  const h = parseFloat(e.target.value);
                  if (!isNaN(h)) setFreezeMinutes(Math.min(900, Math.max(1, Math.round(h * 60))));
                }}
                className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono-tabular"
              />
              <span className="text-xs text-slate-500 italic">hours (manual, max 15)</span>
            </div>
            <button
              type="button"
              onClick={() => handleFreeze(freezeMinutes)}
              className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold italic"
            >
              Done — Freeze API
            </button>
          </div>
        </div>
      )}

      {/* Escalated Stop Manage Modal */}
      {manageStoppedOpen && activeProject && (
        <div className="fixed inset-0 z-[106] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="animate-fade-scale w-full max-w-sm bg-white rounded-2xl border border-red-200 shadow-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold italic text-red-700">{activeProject.name}</h3>
              <button type="button" onClick={() => setManageStoppedOpen(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => handleStart(activeProject)}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold italic flex items-center justify-center gap-2"
            >
              <KeyRound className="w-4 h-4" />
              <span>{dict.startTheKey}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setManageStoppedOpen(false);
                setCautionTypingDone(false);
                setCautionOpen(true);
              }}
              className="w-full py-2.5 rounded-xl border border-red-300 bg-red-50 hover:bg-red-100 text-red-800 text-xs font-bold italic"
            >
              {dict.keepStopped6Days}
            </button>
          </div>
        </div>
      )}

      {/* Caution Typing Modal (Bangla / Hindi / English) */}
      {cautionOpen && activeProject && (
        <div className="fixed inset-0 z-[110] bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="animate-fade-scale w-full max-w-md bg-white rounded-2xl border border-red-200 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-red-700 font-bold italic">
                <AlertTriangle className="w-5 h-5" />
                <span>Caution</span>
              </div>
              <div className="flex gap-1">
                {(['bn', 'hi', 'en'] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      setCautionLang(code);
                      setCautionTypingDone(false);
                    }}
                    className={`px-2 py-1 rounded text-[11px] font-bold uppercase ${
                      cautionLang === code ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {code === 'bn' ? 'Bangla' : code === 'hi' ? 'Hindi' : 'English'}
                  </button>
                ))}
              </div>
            </div>
            <div className="min-h-[110px] p-4 rounded-xl bg-red-50 border border-red-200 text-sm italic text-red-950 leading-relaxed">
              <TypingText
                key={cautionLang}
                text={getDict(cautionLang).cautionText}
                speedMs={20}
                onComplete={() => setCautionTypingDone(true)}
              />
            </div>
            {cautionTypingDone && (
              <button
                type="button"
                onClick={async () => {
                  await apiFetch(`/api/projects/${activeProject.id}/stop-ack`, { method: 'POST' });
                  setCautionOpen(false);
                  await onRefresh();
                  showToast('Stop warning acknowledged. Restart within 6 days to avoid deactivation.', 'warning');
                }}
                className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold italic"
              >
                {getDict(cautionLang).okay}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Deactivated Modal */}
      {deactivatedOpen && activeProject && (
        <div className="fixed inset-0 z-[110] bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="animate-fade-scale w-full max-w-sm bg-white rounded-2xl border border-red-300 shadow-2xl p-6 space-y-4 text-center">
            <AlertTriangle className="w-10 h-10 text-red-600 mx-auto" />
            <h3 className="text-xl font-bold italic text-red-700">{dict.deactivatedTitle}</h3>
            <p className="text-sm italic text-slate-700 leading-relaxed">{dict.deactivatedWarning}</p>
            <p className="text-xs font-semibold text-slate-600">
              Reactivation cost: <strong className="font-mono-tabular text-slate-900">{Math.max(1, activeProject.stopExtendedDays - 6) * 30} NoVa Coins</strong>
            </p>
            <button
              type="button"
              onClick={async () => {
                try {
                  const res = await apiFetch(`/api/projects/${activeProject.id}/reactivate`, { method: 'POST' });
                  onUserUpdate(res.user);
                  setDeactivatedOpen(false);
                  await onRefresh();
                  showToast(`Project reactivated! (${res.cost} Coins used)`, 'success');
                } catch (err: any) {
                  showToast(err.message, 'error');
                }
              }}
              className="w-full py-2.5 rounded-xl bg-[#0055FF] text-white text-sm font-bold italic"
            >
              {dict.reactivateWithCoins}
            </button>
            <button
              type="button"
              onClick={() => setDeactivatedOpen(false)}
              className="w-full py-2 text-xs font-semibold text-slate-500"
            >
              {dict.close}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function CreateProjectModal({
  ownerSecretCode,
  onClose,
  onCreated,
  showToast,
}: {
  ownerSecretCode: string;
  onClose: () => void;
  onCreated: () => Promise<void>;
  showToast: (msg: string, variant?: 'info' | 'success' | 'warning' | 'error' | 'freeze', italic?: boolean) => void;
}) {
  const [name, setName] = useState('');
  const [startupCode, setStartupCode] = useState('NOBAE');
  const [creationTime, setCreationTime] = useState<CreationTimeOption>('Any Time');
  const [loadSpeed, setLoadSpeed] = useState<LoadSpeedOption>('Fast [NVA1.0]');
  const [expireOption, setExpireOption] = useState<KeyExpireOption>('24 Hour');
  const [createdProject, setCreatedProject] = useState<ProjectRecord | null>(null);
  const [busy, setBusy] = useState(false);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://example.com';

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiFetch<{ project: ProjectRecord }>('/api/projects', {
        method: 'POST',
        body: JSON.stringify({ name, startupCode, creationTime, loadSpeed, expireOption }),
      });
      setCreatedProject(res.project);
      await onCreated();
      showToast(`Project ${res.project.name} created!`, 'success');
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  if (createdProject) {
    const createUrl = `${origin}/api/v1/${ownerSecretCode}/${createdProject.name}/${
      createdProject.tier === 'pro' ? 'getkeypro' : 'getkey'
    }`;
    const verifyUrl = `${origin}/api/v1/${ownerSecretCode}/${
      createdProject.tier === 'pro' ? 'verify-fast' : 'verify'
    }`;

    return (
      <div className="fixed inset-0 z-[110] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="animate-fade-scale w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold italic text-slate-900">{createdProject.name} — Ready</h3>
            <button type="button" onClick={onClose} className="text-slate-400">
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs italic text-slate-600">
            Startup Code: <strong className="font-mono-tabular text-slate-900">{createdProject.startupCode}</strong> &middot; Load Speed: <strong>{createdProject.loadSpeed}</strong> &middot; Expire: <strong>{createdProject.expireOption}</strong>
          </p>
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex items-center justify-between text-[11px] font-bold text-[#0055FF] mb-1">
                <span>1. Key Create API</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(createUrl).catch(() => {});
                    showToast('Key Create API copied!', 'success');
                  }}
                  className="inline-flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" /> Copy
                </button>
              </div>
              <p className="font-mono-tabular text-xs break-all text-slate-800">{createUrl}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex items-center justify-between text-[11px] font-bold text-emerald-700 mb-1">
                <span>2. Verify Key API</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(verifyUrl).catch(() => {});
                    showToast('Verify Key API copied!', 'success');
                  }}
                  className="inline-flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" /> Copy
                </button>
              </div>
              <p className="font-mono-tabular text-xs break-all text-slate-800">{verifyUrl}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-sm font-bold italic"
          >
            Done
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[110] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={submit}
        className="animate-fade-scale w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-3.5 max-h-[90vh] overflow-y-auto nova-scroll"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold italic text-slate-900">Create New API Project</h3>
          <button type="button" onClick={onClose} className="text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div>
          <label className="text-xs font-semibold italic text-slate-700">Project Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. MyAuthApp"
            className="mt-1 w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            required
          />
        </div>
        <div>
          <label className="text-xs font-semibold italic text-slate-700">Key Startup Code (Prefix)</label>
          <input
            value={startupCode}
            onChange={(e) => setStartupCode(e.target.value.toUpperCase())}
            placeholder="e.g. AIMSK, NKROS, NOBAE"
            className="mt-1 w-full px-3.5 py-2 rounded-xl border border-slate-300 font-mono-tabular text-sm"
            required
          />
          <p className="text-[11px] italic text-slate-500 mt-1">
            Preview: <span className="font-mono-tabular font-semibold">{startupCode || 'NOBAE'}-86JSJ-NIS8JB</span>
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold italic text-slate-700">Creation Time</label>
            <select
              value={creationTime}
              onChange={(e) => setCreationTime(e.target.value as CreationTimeOption)}
              className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
            >
              <option value="Any Time">Any Time</option>
              <option value="12 Hour">12 Hour</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold italic text-slate-700">Load Speed</label>
            <select
              value={loadSpeed}
              onChange={(e) => setLoadSpeed(e.target.value as LoadSpeedOption)}
              className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
            >
              <option value="Low">Low</option>
              <option value="High">High</option>
              <option value="Fast [NVA1.0]">Fast [NVA1.0]</option>
            </select>
          </div>
        </div>
        <div>
          <label className="text-xs font-semibold italic text-slate-700">Key Expire Duration</label>
          <div className="mt-1.5 grid grid-cols-3 gap-1.5">
            {EXPIRE_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setExpireOption(opt)}
                className={`py-1.5 px-2 rounded-lg border text-[11px] font-semibold transition-colors ${
                  expireOption === opt
                    ? 'bg-[#0055FF] text-white border-[#0055FF]'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
        <button
          type="submit"
          disabled={busy}
          className="w-full py-2.5 rounded-xl bg-[#0055FF] hover:bg-[#0041C4] text-white text-sm font-bold italic"
        >
          {busy ? 'Creating...' : 'Continue'}
        </button>
      </form>
    </div>
  );
}

export function ApiTab({
  projects,
  ownerSecretCode,
  selectedProject,
  onSelectProject,
  onRefresh,
  lang,
  openTestSignal = 0,
  showToast,
}: {
  projects: ProjectRecord[];
  ownerSecretCode: string;
  selectedProject: ProjectRecord | null;
  onSelectProject: (p: ProjectRecord | null) => void;
  onRefresh: () => Promise<void>;
  lang: LangCode;
  openTestSignal?: number;
  showToast: (msg: string, variant?: 'info' | 'success' | 'warning' | 'error' | 'freeze', italic?: boolean) => void;
}) {
  const dict = getDict(lang);
  const [createOpen, setCreateOpen] = useState(false);
  const [engagementOpen, setEngagementOpen] = useState(false);

  // Test API workspace state
  const [testApiMode, setTestApiMode] = useState(false);
  const [testCornerPopupOpen, setTestCornerPopupOpen] = useState(false);

  useEffect(() => {
    if (openTestSignal > 0) {
      setTestApiMode(true);
      setTestCornerPopupOpen(true);
    }
  }, [openTestSignal]);
  const [testApiPickerOpen, setTestApiPickerOpen] = useState(false);
  const [testProjectSnapshot, setTestProjectSnapshot] = useState<{
    id: string;
    name: string;
    tier: 'standard' | 'pro';
    secretCode: string;
    startupCode: string;
    expireOption: string;
  } | null>(null);
  const [generatedKeyLog, setGeneratedKeyLog] = useState<
    Array<{ key: string; pkg: string; createdAt: number; expiresAt: number; project: string }>
  >([]);
  const [generatingKey, setGeneratingKey] = useState(false);
  const [copiedKeyId, setCopiedKeyId] = useState<string | null>(null);

  // Separate full-screen "Test Your Key Here" Login Page state
  const [testKeyPageOpen, setTestKeyPageOpen] = useState(false);
  const [testKeyInput, setTestKeyInput] = useState('');
  const [testKeyBusy, setTestKeyBusy] = useState(false);
  const [testKeyErrorLog, setTestKeyErrorLog] = useState<
    Array<{ status: string; message: string; time: number }>
  >([]);
  const [testKeySession, setTestKeySession] = useState<{
    key: string;
    project: string;
    pkg: string;
    expiresAt: number;
    secretCode: string;
    tier: 'standard' | 'pro';
  } | null>(null);

  // Live tester state (inside project detail view)
  const [generatedKey, setGeneratedKey] = useState<string>('');
  const [verifyInput, setVerifyInput] = useState<string>('');
  const [verifiedSession, setVerifiedSession] = useState<{ key: string; pkg: string; expiresAt: number } | null>(null);
  const [nowTick, setNowTick] = useState(Date.now());

  useEffect(() => {
    const t = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://example.com';

  // Live status check when logged into the dedicated Test Key page
  useEffect(() => {
    if (!testKeyPageOpen || !testKeySession) return;
    const t = setInterval(async () => {
      try {
        const verifyPath = testKeySession.tier === 'pro' ? 'verify-fast' : 'verify';
        const res = await fetch(
          `${origin}/api/v1/${encodeURIComponent(testKeySession.secretCode)}/${verifyPath}?key=${encodeURIComponent(testKeySession.key)}&liveCheck=1`
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          const msg = data.toast || data.error || 'Key is no longer valid.';
          setTestKeySession(null);
          setTestKeyErrorLog((prev) => [
            { status: data.status || 'blocked', message: msg, time: Date.now() },
            ...prev.slice(0, 9),
          ]);
          showToast(msg, data.status === 'frozen' ? 'freeze' : 'error', true);
        }
      } catch {
        // ignore transient network glitches during polling
      }
    }, 4000);
    return () => clearInterval(t);
  }, [testKeyPageOpen, testKeySession, origin, showToast]);

  const openTestApiMode = () => {
    setTestApiMode(true);
    setTestCornerPopupOpen(true);
    setTestKeyErrorLog([]);
  };

  const selectTestProject = (p: ProjectRecord) => {
    setTestProjectSnapshot({
      id: p.id,
      name: p.name,
      tier: p.tier,
      secretCode: ownerSecretCode || p.ownerSecretCode,
      startupCode: p.startupCode,
      expireOption: p.expireOption,
    });
    const existingKeys = (p.keys || []).map((k) => ({
      key: k.key,
      pkg: k.expireLabel,
      createdAt: k.createdAt,
      expiresAt: k.expiresAt,
      project: p.name,
    }));
    setGeneratedKeyLog(existingKeys);
    setTestApiPickerOpen(false);
    setTestCornerPopupOpen(false);
    showToast(`Loaded API details for ${p.name}`, 'success');
  };

  const handleGenerateInTestApi = async () => {
    if (!testProjectSnapshot) {
      setTestCornerPopupOpen(true);
      return;
    }
    setGeneratingKey(true);
    try {
      const endpoint = testProjectSnapshot.tier === 'pro' ? 'getkeypro' : 'getkey';
      const url = `${origin}/api/v1/${encodeURIComponent(testProjectSnapshot.secretCode)}/${encodeURIComponent(testProjectSnapshot.name)}/${endpoint}`;
      const res = await fetch(url);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data.toast || data.error || 'Failed to generate key.';
        showToast(msg, data.status === 'frozen' ? 'freeze' : 'warning', true);
        return;
      }
      setGeneratedKeyLog((prev) => [
        {
          key: data.key,
          pkg: data.package,
          createdAt: data.createdAt || Date.now(),
          expiresAt: data.expiresAt,
          project: data.project || testProjectSnapshot.name,
        },
        ...prev,
      ]);
      setTestKeyInput(data.key);
      await onRefresh();
      showToast(`Generated Key: ${data.key}`, 'success');
    } catch (err: any) {
      showToast(err.message || 'Generation failed.', 'error');
    } finally {
      setGeneratingKey(false);
    }
  };

  const handleTestKeyLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanedKey = testKeyInput.trim().toUpperCase();
    if (!cleanedKey) {
      const msg = 'Please enter a key to log in.';
      setTestKeyErrorLog((prev) => [{ status: 'missing', message: msg, time: Date.now() }, ...prev.slice(0, 9)]);
      showToast(msg, 'warning', true);
      return;
    }
    const secret = testProjectSnapshot?.secretCode || ownerSecretCode;
    const tier = testProjectSnapshot?.tier || 'standard';
    if (!secret) {
      const msg = 'No API secret loaded. Click Corner API button first.';
      setTestKeyErrorLog((prev) => [{ status: 'no_api', message: msg, time: Date.now() }, ...prev.slice(0, 9)]);
      showToast(msg, 'warning', true);
      return;
    }
    setTestKeyBusy(true);
    try {
      const verifyPath = tier === 'pro' ? 'verify-fast' : 'verify';
      const res = await fetch(
        `${origin}/api/v1/${encodeURIComponent(secret)}/${verifyPath}?key=${encodeURIComponent(cleanedKey)}`
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data.toast || data.error || 'Key verification failed.';
        setTestKeySession(null);
        setTestKeyErrorLog((prev) => [
          { status: data.status || 'blocked', message: msg, time: Date.now() },
          ...prev.slice(0, 9),
        ]);
        showToast(msg, data.status === 'frozen' ? 'freeze' : 'error', true);
        return;
      }
      setTestKeyErrorLog([]);
      setTestKeySession({
        key: data.key,
        project: data.project,
        pkg: data.package,
        expiresAt: data.expiresAt,
        secretCode: secret,
        tier,
      });
      showToast(data.toast || 'Successfully logged in with key!', 'success', true);
    } catch (err: any) {
      const msg = err.message || 'Network error verifying key.';
      setTestKeyErrorLog((prev) => [{ status: 'error', message: msg, time: Date.now() }, ...prev.slice(0, 9)]);
      showToast(msg, 'error');
    } finally {
      setTestKeyBusy(false);
    }
  };

  // Dedicated Full-Screen "Test Your Key Here" Login Page
  if (testKeyPageOpen) {
    return (
      <div className="fixed inset-0 z-[140] bg-white overflow-y-auto nova-scroll flex flex-col">
        <div className="w-full max-w-4xl mx-auto px-4 pt-5 pb-2 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              setTestKeyPageOpen(false);
              setTestKeySession(null);
            }}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold italic text-[#0A0F1C] inline-flex items-center gap-1.5 shadow-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Test API</span>
          </button>
          {testProjectSnapshot && (
            <span className="text-[11px] font-mono-tabular font-semibold text-slate-500">
              API: {testProjectSnapshot.name}
            </span>
          )}
        </div>

        <div className="flex-1 flex flex-col items-center justify-center px-4 py-8">
          <div className="w-full max-w-md space-y-6">
            {/* Centered NoVa.Exe Header */}
            <div className="text-center space-y-2.5">
              <img
                src={NOVA_LOGO}
                alt="NoVa.Exe"
                className="h-12 sm:h-14 w-auto object-contain mx-auto select-none mix-blend-multiply"
              />
              <h1 className="text-2xl sm:text-3xl font-bold italic text-[#0A0F1C] tracking-tight">
                Test Your Key Here
              </h1>
              <p className="text-sm italic font-semibold text-[#0055FF]">
                Login With Key
              </p>
            </div>

            {testKeySession ? (
              <div className="nova-card-elevated rounded-3xl p-6 sm:p-7 space-y-5 border border-emerald-200 bg-emerald-50/30">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                      Key Validation
                    </p>
                    <p className="text-lg font-bold italic text-[#0A0F1C]">
                      Valid &amp; Active
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
                  <div>
                    <p className="text-[11px] font-semibold italic text-slate-500">Active Key</p>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <code className="font-mono-tabular text-sm sm:text-base font-bold text-[#0A0F1C] break-all">
                        {testKeySession.key}
                      </code>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(testKeySession.key).catch(() => {});
                          showToast('Key copied!', 'success');
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold italic inline-flex items-center gap-1 shrink-0"
                      >
                        <Copy className="w-3 h-3" /> Copy
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                    <div>
                      <p className="text-[11px] font-semibold italic text-slate-500 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#0055FF]" /> Countdown
                      </p>
                      <p className="font-mono-tabular text-sm font-extrabold text-[#0055FF] mt-0.5">
                        {formatCountdown(testKeySession.expiresAt - nowTick)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold italic text-slate-500">Package &amp; Project</p>
                      <p className="text-xs font-bold italic text-[#0A0F1C] mt-0.5 truncate">
                        {testKeySession.pkg} · {testKeySession.project}
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setTestKeySession(null);
                    showToast('Logged out of key session.', 'info');
                  }}
                  className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold italic flex items-center justify-center gap-2 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <div className="nova-card-elevated rounded-3xl p-6 sm:p-7 space-y-4">
                <form onSubmit={handleTestKeyLogin} className="space-y-4">
                  <div>
                    <label className="text-xs font-bold italic text-[#0A0F1C] block mb-1.5">
                      Enter License Key
                    </label>
                    <input
                      value={testKeyInput}
                      onChange={(e) => setTestKeyInput(e.target.value.toUpperCase())}
                      placeholder="e.g. NOVA-86JSJ-NIS8JB"
                      className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-[#0055FF] focus:outline-none font-mono-tabular text-sm font-semibold text-[#0A0F1C]"
                      autoFocus
                    />
                  </div>

                  {generatedKeyLog.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setTestKeyInput(generatedKeyLog[0].key)}
                      className="text-[11px] font-bold italic text-[#0055FF] hover:underline inline-flex items-center gap-1"
                    >
                      <KeyRound className="w-3 h-3" />
                      <span>Use latest key: {generatedKeyLog[0].key}</span>
                    </button>
                  )}

                  <button
                    type="submit"
                    disabled={testKeyBusy}
                    className="w-full py-3 rounded-xl bg-[#0055FF] hover:bg-[#0041C4] disabled:opacity-60 text-white text-sm font-bold italic flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(0,85,255,0.28)] transition-all"
                  >
                    <KeyRound className="w-4 h-4" />
                    <span>{testKeyBusy ? 'Checking Key...' : 'Login With Key'}</span>
                  </button>
                </form>

                {/* Error / Blocked Status Log on Login Page */}
                {testKeyErrorLog.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-red-700 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Login Log (Access Blocked)</span>
                    </p>
                    <div className="max-h-40 overflow-y-auto nova-scroll space-y-1.5">
                      {testKeyErrorLog.map((entry, idx) => (
                        <div
                          key={`${entry.time}-${idx}`}
                          className={`rounded-xl border px-3 py-2 text-xs italic ${
                            entry.status === 'frozen'
                              ? 'border-sky-200 bg-sky-50 text-sky-900'
                              : 'border-red-200 bg-red-50 text-red-800'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[10px] font-mono-tabular opacity-80 mb-0.5">
                            <span className="uppercase font-bold">{entry.status}</span>
                            <span>{new Date(entry.time).toLocaleTimeString()}</span>
                          </div>
                          <p className="font-semibold">{entry.message}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Test API Workspace View
  if (testApiMode) {
    const liveProject = testProjectSnapshot
      ? projects.find((p) => p.id === testProjectSnapshot.id) || null
      : null;
    const isDeletedProject = Boolean(testProjectSnapshot && !liveProject);

    return (
      <div className="space-y-5 pb-28">
        {/* Top bar with Back & Corner API button */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setTestApiMode(false)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold italic text-slate-700 inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{dict.back}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTestCornerPopupOpen(false);
              setTestApiPickerOpen(true);
            }}
            className="px-4 py-2 rounded-xl bg-[#0055FF] hover:bg-[#0041C4] text-white text-xs font-bold italic inline-flex items-center gap-1.5 shadow-sm"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>API</span>
          </button>
        </div>

        <div className="nova-card rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold italic text-[#0A0F1C] flex items-center gap-2">
                <FlaskConical className="w-5 h-5 text-[#0055FF]" />
                <span>Test API Console</span>
              </h2>
              <p className="text-xs italic text-slate-500 mt-0.5">
                {testProjectSnapshot
                  ? `Project: ${testProjectSnapshot.name} · Prefix: ${testProjectSnapshot.startupCode} · Expire: ${testProjectSnapshot.expireOption}`
                  : 'Click the corner API button to select and load your project API detail.'}
              </p>
            </div>
            {testProjectSnapshot && (
              <span
                className={`text-[11px] font-bold uppercase px-2.5 py-1 rounded-full ${
                  isDeletedProject
                    ? 'bg-red-100 text-red-700'
                    : liveProject?.status === 'active'
                    ? 'bg-emerald-100 text-emerald-700'
                    : liveProject?.status === 'frozen'
                    ? 'bg-sky-100 text-sky-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {isDeletedProject ? 'DELETED' : liveProject?.status}
              </span>
            )}
          </div>

          {testProjectSnapshot && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <p className="font-mono-tabular text-slate-700 break-all">
                <strong className="text-[#0055FF]">GET</strong> {origin}/api/v1/{testProjectSnapshot.secretCode}/{testProjectSnapshot.name}/{testProjectSnapshot.tier === 'pro' ? 'getkeypro' : 'getkey'}
              </p>
              <p className="font-mono-tabular text-slate-700 break-all">
                <strong className="text-emerald-700">GET</strong> {origin}/api/v1/{testProjectSnapshot.secretCode}/{testProjectSnapshot.tier === 'pro' ? 'verify-fast' : 'verify'}?key=KEY
              </p>
            </div>
          )}

          {/* 1. Generate Key button */}
          <button
            type="button"
            disabled={generatingKey}
            onClick={handleGenerateInTestApi}
            className="w-full py-3 rounded-xl bg-[#0055FF] hover:bg-[#0041C4] disabled:opacity-60 text-white text-sm font-bold italic flex items-center justify-center gap-2 shadow-sm transition-colors"
          >
            <KeyRound className="w-4 h-4" />
            <span>{generatingKey ? 'Generating Key...' : 'Generate Key'}</span>
          </button>

          {/* 2. Box containing all generated keys */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold italic text-slate-600 uppercase tracking-wider">
                Generated Keys Box
              </span>
              <span className="font-mono-tabular text-[11px] font-bold text-[#0055FF]">
                {generatedKeyLog.length} Key{generatedKeyLog.length === 1 ? '' : 's'}
              </span>
            </div>
            <div className="max-h-56 overflow-y-auto nova-scroll space-y-2">
              {generatedKeyLog.length === 0 ? (
                <p className="py-6 text-center text-xs italic text-slate-400">
                  Generated keys will appear inside this box.
                </p>
              ) : (
                generatedKeyLog.map((item) => (
                  <div
                    key={item.key}
                    className="rounded-xl bg-white border border-slate-200 px-3 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <code className="font-mono-tabular text-xs sm:text-sm font-bold text-[#0A0F1C] block truncate">
                        {item.key}
                      </code>
                      <p className="text-[10px] italic text-slate-500">
                        {item.pkg} · {item.project} · {new Date(item.createdAt).toLocaleTimeString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(item.key).catch(() => {});
                        setCopiedKeyId(item.key);
                        setTestKeyInput(item.key);
                        showToast('Key copied & ready to test!', 'success');
                        setTimeout(() => setCopiedKeyId(null), 1500);
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-[11px] font-bold italic text-slate-700 inline-flex items-center gap-1 shrink-0"
                    >
                      {copiedKeyId === item.key ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedKeyId === item.key ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* 3. Test Key button opening dedicated login page */}
          <button
            type="button"
            onClick={() => {
              if (!testProjectSnapshot) {
                setTestCornerPopupOpen(true);
                return;
              }
              if (generatedKeyLog.length > 0 && !testKeyInput) {
                setTestKeyInput(generatedKeyLog[0].key);
              }
              setTestKeyPageOpen(true);
            }}
            className="w-full py-3 rounded-xl bg-[#0A0F1C] hover:bg-slate-800 text-white text-sm font-bold italic flex items-center justify-center gap-2 transition-colors"
          >
            <ShieldCheck className="w-4 h-4 text-sky-400" />
            <span>Test Key</span>
          </button>
        </div>

        {/* First-entry popup instruction */}
        {testCornerPopupOpen && (
          <div className="fixed inset-0 z-[120] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="animate-fade-scale w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 text-[#0055FF] flex items-center justify-center mx-auto">
                <KeyRound className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold italic text-[#0A0F1C]">
                Click Corner API button to set API detail
              </h3>
              <p className="text-xs italic text-slate-500">
                Choose one of your created projects from the top-right API button to load its key generation and verification endpoints.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setTestCornerPopupOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold italic text-slate-700"
                >
                  OK
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTestCornerPopupOpen(false);
                    setTestApiPickerOpen(true);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-[#0055FF] hover:bg-[#0041C4] text-white text-xs font-bold italic"
                >
                  Open API Button
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Corner API Project Picker Modal */}
        {testApiPickerOpen && (
          <div className="fixed inset-0 z-[125] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="animate-fade-scale w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold italic text-[#0A0F1C]">Select Project API Detail</h3>
                <button type="button" onClick={() => setTestApiPickerOpen(false)} className="text-slate-400">
                  <X className="w-4 h-4" />
                </button>
              </div>
              {projects.length === 0 ? (
                <div className="py-6 text-center space-y-2">
                  <p className="text-xs italic text-slate-500">No projects found yet. Create an API project first.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setTestApiPickerOpen(false);
                      setCreateOpen(true);
                    }}
                    className="px-4 py-2 rounded-xl bg-[#0055FF] text-white text-xs font-bold italic"
                  >
                    Create API Project
                  </button>
                </div>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto nova-scroll">
                  {projects.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => selectTestProject(p)}
                      className="w-full text-left rounded-xl border border-slate-200 hover:border-[#0055FF] hover:bg-blue-50/40 px-4 py-3 flex items-center justify-between gap-2 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold italic text-[#0A0F1C] truncate">{p.name}</p>
                        <p className="text-[11px] font-mono-tabular text-slate-500 truncate">
                          {p.startupCode} · {p.expireOption} · {p.keys?.length || 0} keys
                        </p>
                      </div>
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full shrink-0 ${
                          p.status === 'active'
                            ? 'bg-emerald-100 text-emerald-700'
                            : p.status === 'frozen'
                            ? 'bg-sky-100 text-sky-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {p.status}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
        {createOpen && (
          <CreateProjectModal
            ownerSecretCode={ownerSecretCode}
            onClose={() => setCreateOpen(false)}
            onCreated={onRefresh}
            showToast={showToast}
          />
        )}
      </div>
    );
  }

  // Project Detail View
  if (selectedProject) {
    const current = projects.find((p) => p.id === selectedProject.id) || selectedProject;
    const createUrl = `${origin}/api/v1/${ownerSecretCode}/${current.name}/${current.tier === 'pro' ? 'getkeypro' : 'getkey'}`;
    const verifyUrl = `${origin}/api/v1/${ownerSecretCode}/${current.tier === 'pro' ? 'verify-fast' : 'verify'}`;

    const runGenerateTest = async () => {
      try {
        const res = await fetch(createUrl);
        const data = await res.json();
        if (!res.ok) {
          showToast(data.toast || data.error, data.status === 'frozen' ? 'freeze' : 'warning', true);
          return;
        }
        setGeneratedKey(data.key);
        setVerifyInput(data.key);
        await onRefresh();
        showToast(`Generated Key: ${data.key} (${data.usage})`, 'success');
      } catch (err: any) {
        showToast(err.message, 'error');
      }
    };

    const runVerifyTest = async () => {
      try {
        const res = await fetch(`${verifyUrl}?key=${encodeURIComponent(verifyInput.trim())}`);
        const data = await res.json();
        if (!res.ok) {
          showToast(data.toast || data.error, 'error', true);
          return;
        }
        setVerifiedSession({ key: data.key, pkg: data.package, expiresAt: data.expiresAt });
        showToast(data.toast, 'success', true);
      } catch (err: any) {
        showToast(err.message, 'error');
      }
    };

    return (
      <div className="space-y-5 pb-28">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onSelectProject(null)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold italic text-slate-700 inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{dict.back}</span>
          </button>
          <span className="text-xs font-semibold italic text-slate-500">
            Status: <strong className="text-slate-900 uppercase">{current.status}</strong>
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold italic text-slate-900">{current.name}</h2>
              <p className="text-xs italic text-slate-500 flex items-center gap-1.5 mt-1">
                <Calendar className="w-3.5 h-3.5" />
                <span>{dict.apiCreationDate}: {new Date(current.createdAt).toLocaleDateString()}</span>
              </p>
            </div>
            <div className="text-right">
              <div className="text-[11px] font-semibold italic text-slate-500">{dict.totalCreatedKeys}</div>
              <div className="font-mono-tabular text-2xl font-bold text-[#0055FF]">{current.totalCreatedKeys}</div>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex items-center justify-between text-[11px] font-bold text-[#0055FF] mb-1">
                <span>Key Generation Endpoint</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(createUrl).catch(() => {});
                    showToast('Endpoint copied!', 'success');
                  }}
                  className="inline-flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" /> Copy
                </button>
              </div>
              <p className="font-mono-tabular text-xs break-all text-slate-800">{createUrl}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex items-center justify-between text-[11px] font-bold text-emerald-700 mb-1">
                <span>Verify Endpoint</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(verifyUrl).catch(() => {});
                    showToast('Endpoint copied!', 'success');
                  }}
                  className="inline-flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" /> Copy
                </button>
              </div>
              <p className="font-mono-tabular text-xs break-all text-slate-800">{verifyUrl}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={async () => {
                const res = await apiFetch(`/api/projects/${current.id}/freeze`, {
                  method: 'POST',
                  body: JSON.stringify({ minutes: 60 }),
                });
                await onRefresh();
                showToast(res.toast, 'freeze', true);
              }}
              className="py-2.5 rounded-xl border border-sky-200 bg-sky-50 text-sky-900 text-xs font-bold italic flex items-center justify-center gap-1.5"
            >
              <Pause className="w-3.5 h-3.5" />
              <span>{dict.pauseApi}</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                const res = await apiFetch(`/api/projects/${current.id}/stop`, { method: 'POST' });
                await onRefresh();
                showToast(res.toast, 'warning', true);
              }}
              className="py-2.5 rounded-xl border border-amber-200 bg-amber-50 text-amber-950 text-xs font-bold italic flex items-center justify-center gap-1.5"
            >
              <Square className="w-3.5 h-3.5" />
              <span>{dict.stopApi}</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                await apiFetch(`/api/projects/${current.id}`, { method: 'DELETE' });
                onSelectProject(null);
                await onRefresh();
                showToast('Project removed.', 'info');
              }}
              className="py-2.5 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-bold italic flex items-center justify-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{dict.removeApi}</span>
            </button>
          </div>
          {current.status !== 'active' && current.status !== 'banned' && (
            <button
              type="button"
              onClick={async () => {
                await apiFetch(`/api/projects/${current.id}/start`, { method: 'POST' });
                await onRefresh();
                showToast('API resumed!', 'success');
              }}
              className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold italic flex items-center justify-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Resume API</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              const payload = {
                project: current.name,
                startupCode: current.startupCode,
                exportedAt: new Date().toISOString(),
                totalKeys: current.keys?.length || 0,
                keys: current.keys || [],
              };
              const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `${current.name}-keys.json`;
              a.click();
              URL.revokeObjectURL(url);
              showToast(`Exported ${payload.totalKeys} key(s) for ${current.name}.`, 'success');
            }}
            className="w-full py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold italic flex items-center justify-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-[#0055FF]" />
            <span>Export Generated Keys ({current.keys?.length || 0})</span>
          </button>
        </div>

        {/* Interactive Key Generation & Verification Tester */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3.5">
          <h3 className="text-sm font-bold italic text-slate-900">Live Key Generate & Verify Tester</h3>
          <button
            type="button"
            onClick={runGenerateTest}
            className="w-full py-2.5 rounded-xl bg-[#0055FF] hover:bg-[#0041C4] text-white text-xs font-bold italic"
          >
            Generate Live Key Now
          </button>
          {generatedKey && (
            <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 font-mono-tabular text-sm font-bold text-slate-900 text-center">
              {generatedKey}
            </div>
          )}
          <div className="flex gap-2">
            <input
              value={verifyInput}
              onChange={(e) => setVerifyInput(e.target.value)}
              placeholder="Enter key to verify..."
              className="flex-1 px-3 py-2 rounded-xl border border-slate-300 font-mono-tabular text-xs"
            />
            <button
              type="button"
              onClick={runVerifyTest}
              className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold italic shrink-0"
            >
              Verify Key
            </button>
          </div>
          {verifiedSession && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold italic text-emerald-900">
                  Logged in with {verifiedSession.key}
                </p>
                <p className="text-[11px] text-emerald-700 italic">Valid for {verifiedSession.pkg}</p>
              </div>
              <span className="font-mono-tabular text-xs font-bold text-emerald-900">
                {formatCountdown(verifiedSession.expiresAt - nowTick)}
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-28">
      {/* Top 3 buttons in one row */}
      <div className="grid grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="py-3 px-2.5 sm:px-4 rounded-xl bg-[#0055FF] hover:bg-[#0041C4] text-white text-xs sm:text-sm font-bold italic flex items-center justify-center gap-1.5 shadow-sm"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span className="truncate">{dict.createApi}</span>
        </button>
        <button
          type="button"
          onClick={() => setEngagementOpen((v) => !v)}
          className="py-3 px-2.5 sm:px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-900 text-xs sm:text-sm font-bold italic flex items-center justify-center gap-1.5"
        >
          <Activity className="w-4 h-4 text-[#0055FF] shrink-0" />
          <span className="truncate">{dict.engagement}</span>
        </button>
        <button
          type="button"
          onClick={openTestApiMode}
          className="py-3 px-2.5 sm:px-4 rounded-xl bg-[#0A0F1C] hover:bg-slate-800 text-white text-xs sm:text-sm font-bold italic flex items-center justify-center gap-1.5 shadow-sm"
        >
          <FlaskConical className="w-4 h-4 text-sky-400 shrink-0" />
          <span className="truncate">Test API</span>
        </button>
      </div>

      {engagementOpen && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 grid grid-cols-3 gap-3 text-center">
          <div>
            <div className="text-[11px] text-slate-500 font-semibold italic">Projects</div>
            <div className="font-mono-tabular text-xl font-bold text-slate-900">{projects.length}</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 font-semibold italic">Total Keys</div>
            <div className="font-mono-tabular text-xl font-bold text-[#0055FF]">
              {projects.reduce((s, p) => s + p.totalCreatedKeys, 0)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 font-semibold italic">Active APIs</div>
            <div className="font-mono-tabular text-xl font-bold text-emerald-600">
              {projects.filter((p) => p.status === 'active').length}
            </div>
          </div>
        </div>
      )}

      {/* API Management Table (vertical scroll only) */}
      <div className="space-y-2">
        <h2 className="text-lg font-bold italic text-slate-900">{dict.apiManagement}</h2>
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="grid grid-cols-[44px_1fr_110px_44px] px-4 py-3 bg-slate-50 border-b border-slate-200 text-[11px] font-bold tracking-wider text-slate-500">
            <span>#</span>
            <span>{dict.projectName}</span>
            <span className="text-right">LIVE USAGE</span>
            <span />
          </div>
          <div className="divide-y divide-slate-100 max-h-[55vh] overflow-y-auto nova-scroll">
            {projects.length === 0 ? (
              <p className="p-6 text-center text-xs italic text-slate-500">No API projects created yet.</p>
            ) : (
              projects.map((p, i) => (
                <div key={p.id} className="grid grid-cols-[44px_1fr_110px_44px] items-center px-4 py-3 hover:bg-slate-50">
                  <span className="font-mono-tabular text-xs text-slate-400">{i + 1}</span>
                  <div className="min-w-0 pr-2">
                    <div className="font-bold italic text-sm text-slate-900 truncate">{p.name}</div>
                    <div className="text-[11px] font-mono-tabular text-slate-500 truncate">{p.startupCode} · {p.status}</div>
                  </div>
                  <div className="text-right font-mono-tabular text-xs font-bold text-slate-900">
                    {p.usedToday} / {p.dailyLimit >= 999999 ? '∞' : p.dailyLimit + p.rolloverBonus}
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => onSelectProject(p)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-[#0055FF]"
                    >
                      <Settings className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {createOpen && (
        <CreateProjectModal
          ownerSecretCode={ownerSecretCode}
          onClose={() => setCreateOpen(false)}
          onCreated={onRefresh}
          showToast={showToast}
        />
      )}
    </div>
  );
}
