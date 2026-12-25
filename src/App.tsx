import React, { useCallback, useEffect, useState } from 'react';
import {
  FileWarning,
  Home,
  KeyRound,
  MessageSquare,
  Settings,
  ShieldAlert,
} from 'lucide-react';
import type {
  GeoInfo,
  LangCode,
  LoginApprovalRequest,
  ProjectRecord,
  UserPublic,
} from './types';
import { apiFetch, setAuthToken, setUnauthorizedHandler } from './lib/api';
import { getDict } from './lib/i18n';
import {
  HeadlineLoop,
  LanguageWelcomeModal,
  NovaHeader,
  ToastHost,
  type ToastItem,
} from './components/NovaUI';
import { ApiSetupGuidePage, LandingPage } from './components/LandingAndGuide';
import { AuthViews } from './components/AuthViews';
import { ApiTab, DashboardHome } from './components/DashboardAndApi';
import { InboxTab } from './components/InboxTab';
import { SettingTab } from './components/SettingsAndStore';
import { AdminPanel, EmployeeReportsPanel } from './components/AdminAndEmployee';

type RootView = 'landing' | 'guide' | 'auth' | 'app';
type AppTab = 'home' | 'inbox' | 'api' | 'setting' | 'admin' | 'reports';

export default function App() {
  const [view, setView] = useState<RootView>('landing');
  const [tab, setTab] = useState<AppTab>('home');
  const [user, setUser] = useState<UserPublic | null>(null);
  const [headline, setHeadline] = useState<string>('');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState('');
  const [pinnedSupportUsername, setPinnedSupportUsername] = useState<string>('nova.support');
  const [guideReturnView, setGuideReturnView] = useState<'landing' | 'app'>('landing');
  const [openTestApiSignal, setOpenTestApiSignal] = useState(0);

  // Language & Geo detection
  const [geo, setGeo] = useState<GeoInfo>({
    countryCode: 'BD',
    countryName: 'Bangladesh',
    defaultLang: 'bn',
    preferredLangs: ['en', 'bn'],
  });
  const [lang, setLang] = useState<LangCode>('en');
  const [langModalOpen, setLangModalOpen] = useState(false);
  const [langModalMode, setLangModalMode] = useState<'welcome' | 'all'>('welcome');

  // Projects state
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [projectLimit, setProjectLimit] = useState(1);
  const [ownerSecretCode, setOwnerSecretCode] = useState('');
  const [selectedApiProject, setSelectedApiProject] = useState<ProjectRecord | null>(null);

  // Settings / Inbox cross-navigation
  const [settingInitialSub, setSettingInitialSub] = useState<'store' | null>(null);
  const [inboxInitialPeerId, setInboxInitialPeerId] = useState<string | null>(null);

  // Incoming Quick Login Approval Popup
  const [pendingApproval, setPendingApproval] = useState<LoginApprovalRequest | null>(null);

  // Toasts
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const showToast = useCallback(
    (
      message: string,
      variant: ToastItem['variant'] = 'info',
      italic = false
    ) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, variant, italic }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const loadSiteMeta = useCallback(async () => {
    try {
      const res = await apiFetch<{
        headline: string;
        pinnedSupportUsername: string;
        maintenanceMode?: boolean;
        maintenanceMessage?: string;
        seo?: {
          title?: string;
          description?: string;
          googleSiteVerification?: string;
        };
      }>('/api/site/meta');
      setHeadline(res.headline || '');
      setPinnedSupportUsername(res.pinnedSupportUsername || 'nova.support');
      setMaintenanceMode(Boolean(res.maintenanceMode));
      setMaintenanceMessage(res.maintenanceMessage || '');
      if (res.seo?.title) {
        document.title = res.seo.title;
      }
      if (res.seo?.description) {
        let metaDesc = document.querySelector('meta[name="description"]');
        if (metaDesc) metaDesc.setAttribute('content', res.seo.description);
      }
      if (res.seo?.googleSiteVerification) {
        let gsv = document.querySelector('meta[name="google-site-verification"]');
        if (!gsv) {
          gsv = document.createElement('meta');
          gsv.setAttribute('name', 'google-site-verification');
          document.head.appendChild(gsv);
        }
        gsv.setAttribute('content', res.seo.googleSiteVerification);
      }
    } catch {
      // ignore
    }
  }, []);

  const loadProjects = useCallback(async () => {
    try {
      const res = await apiFetch<{
        projects: ProjectRecord[];
        projectLimit: number;
        ownerSecretCode: string;
      }>('/api/projects');
      setProjects(res.projects);
      setProjectLimit(res.projectLimit);
      setOwnerSecretCode(res.ownerSecretCode);
    } catch {
      // ignore
    }
  }, []);

  // Register global 401 session expiration handler
  useEffect(() => {
    setUnauthorizedHandler((msg) => {
      setAuthToken(null);
      setUser(null);
      setProjects([]);
      setSelectedApiProject(null);
      setView('auth');
      showToast(msg, 'warning');
    });
    return () => setUnauthorizedHandler(null);
  }, [showToast]);

  // Boot: Geo + Language welcome popup + site headline + restore active cookie session
  useEffect(() => {
    loadSiteMeta();
    apiFetch<{ token: string; user: UserPublic }>('/api/auth/me')
      .then(async (res) => {
        if (res.token && res.user) {
          setAuthToken(res.token);
          setUser(res.user);
          setView('app');
          setTab(res.user.role === 'employee' ? 'inbox' : 'home');
          await loadProjects();
        }
      })
      .catch(() => {
        // not signed in; stay on landing view
      });
    apiFetch<GeoInfo>('/api/geo')
      .then((g) => {
        setGeo(g);
        const saved = localStorage.getItem('nova_lang_pref') as LangCode | null;
        if (saved) {
          setLang(saved);
        } else {
          setLang(g.defaultLang);
          setLangModalMode('welcome');
          setLangModalOpen(true);
        }
      })
      .catch(() => {
        // fallback cleanly
      });
  }, [loadSiteMeta, loadProjects]);

  // Poll incoming Quick Login approval requests when logged in
  useEffect(() => {
    if (!user) return;
    const t = setInterval(async () => {
      try {
        const res = await apiFetch<{ pendingApprovals: LoginApprovalRequest[] }>('/api/devices');
        if (res.pendingApprovals && res.pendingApprovals.length > 0) {
          setPendingApproval(res.pendingApprovals[0]);
        } else {
          setPendingApproval(null);
        }
      } catch {
        // ignore
      }
    }, 3000);
    return () => clearInterval(t);
  }, [user]);

  const handleLanguageSelect = (code: LangCode) => {
    setLang(code);
    try {
      localStorage.setItem('nova_lang_pref', code);
    } catch {
      // ignore storage failure
    }
  };

  const handleAuthSuccess = async (token: string, loggedUser: UserPublic) => {
    setAuthToken(token);
    setUser(loggedUser);
    setView('app');
    setTab(loggedUser.role === 'employee' ? 'inbox' : 'home');
    await loadSiteMeta();
    await loadProjects();
  };

  const handleLogout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setAuthToken(null);
    setUser(null);
    setProjects([]);
    setSelectedApiProject(null);
    setView('landing');
    setTab('home');
    showToast('Logged out successfully.', 'info');
  };

  const openSupportChat = async () => {
    try {
      const res = await apiFetch<{ users: any[] }>(
        `/api/inbox/search?q=${encodeURIComponent(pinnedSupportUsername)}`
      );
      if (res.users && res.users[0]) {
        setInboxInitialPeerId(res.users[0].id);
      }
    } catch {
      // ignore
    }
    setTab('inbox');
  };

  const dict = getDict(lang);

  // Public views
  if (view === 'landing') {
    return (
      <>
        <LandingPage
          headline={headline}
          lang={lang}
          onStartDeveloping={() => setView('auth')}
          onOpenGuide={() => {
            setGuideReturnView('landing');
            setView('guide');
          }}
          onOpenLanguage={() => {
            setLangModalMode('all');
            setLangModalOpen(true);
          }}
        />
        <LanguageWelcomeModal
          open={langModalOpen}
          geo={geo}
          currentLang={lang}
          mode={langModalMode}
          onSelect={handleLanguageSelect}
          onClose={() => setLangModalOpen(false)}
        />
        <ToastHost toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((x) => x.id !== id))} />
      </>
    );
  }

  if (view === 'guide') {
    return (
      <>
        <ApiSetupGuidePage
          lang={lang}
          onClose={() => setView(guideReturnView)}
          onOpenLanguage={() => {
            setLangModalMode('all');
            setLangModalOpen(true);
          }}
        />
        <LanguageWelcomeModal
          open={langModalOpen}
          geo={geo}
          currentLang={lang}
          mode={langModalMode}
          onSelect={handleLanguageSelect}
          onClose={() => setLangModalOpen(false)}
        />
        <ToastHost toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((x) => x.id !== id))} />
      </>
    );
  }

  if (view === 'auth' || !user) {
    return (
      <>
        <AuthViews
          lang={lang}
          onSuccess={handleAuthSuccess}
          onBackHome={() => setView('landing')}
          onOpenLanguage={() => {
            setLangModalMode('all');
            setLangModalOpen(true);
          }}
          showToast={showToast}
        />
        <LanguageWelcomeModal
          open={langModalOpen}
          geo={geo}
          currentLang={lang}
          mode={langModalMode}
          onSelect={handleLanguageSelect}
          onClose={() => setLangModalOpen(false)}
        />
        <ToastHost toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((x) => x.id !== id))} />
      </>
    );
  }

  // Authenticated Shell with Telegram iOS-style frosted glass bottom nav bar
  const navItems: Array<{ id: AppTab; label: string; icon: React.ComponentType<any> }> =
    user.role === 'employee'
      ? [
          { id: 'inbox', label: dict.navInbox, icon: MessageSquare },
          { id: 'reports', label: dict.navReports, icon: FileWarning },
          { id: 'setting', label: dict.navSetting, icon: Settings },
        ]
      : [
          { id: 'home', label: dict.navHome, icon: Home },
          { id: 'inbox', label: dict.navInbox, icon: MessageSquare },
          { id: 'api', label: dict.navApi, icon: KeyRound },
          { id: 'setting', label: dict.navSetting, icon: Settings },
        ];

  return (
    <div className="min-h-screen nova-app-bg text-[#0A0F1C] flex flex-col">
      <NovaHeader
        user={user}
        lang={lang}
        onLogoClick={() => setTab(user.role === 'employee' ? 'inbox' : 'home')}
        onOpenLanguage={() => {
          setLangModalMode('all');
          setLangModalOpen(true);
        }}
        onOpenStore={() => {
          setSettingInitialSub('store');
          setTab('setting');
        }}
        onOpenAdmin={() => setTab('admin')}
      />
      {tab === 'home' && <HeadlineLoop headline={headline} />}
      {maintenanceMode && (
        <div className="w-full bg-amber-50 border-b border-amber-200 px-4 py-2 text-center text-xs font-bold italic text-amber-900">
          {maintenanceMessage || 'Scheduled maintenance is in progress.'}
        </div>
      )}

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 pt-5">
        {tab === 'home' && (
          <DashboardHome
            user={user}
            projects={projects}
            projectLimit={projectLimit}
            ownerSecretCode={ownerSecretCode}
            lang={lang}
            onRefresh={loadProjects}
            onUserUpdate={setUser}
            onOpenApiDetail={(p) => {
              setSelectedApiProject(p);
              setTab('api');
            }}
            onOpenTestApi={() => {
              setOpenTestApiSignal((n) => n + 1);
              setSelectedApiProject(null);
              setTab('api');
            }}
            onOpenGuide={() => {
              setGuideReturnView('app');
              setView('guide');
            }}
            onOpenStore={() => {
              setSettingInitialSub('store');
              setTab('setting');
            }}
            onOpenSupport={openSupportChat}
            showToast={showToast}
          />
        )}

        {tab === 'inbox' && (
          <InboxTab
            user={user}
            lang={lang}
            initialPeerId={inboxInitialPeerId}
            onClearInitialPeer={() => setInboxInitialPeerId(null)}
            onUserUpdate={setUser}
            showToast={showToast}
          />
        )}

        {tab === 'api' && (
          <ApiTab
            projects={projects}
            ownerSecretCode={ownerSecretCode}
            selectedProject={selectedApiProject}
            onSelectProject={setSelectedApiProject}
            onRefresh={loadProjects}
            lang={lang}
            openTestSignal={openTestApiSignal}
            showToast={showToast}
          />
        )}

        {tab === 'setting' && (
          <SettingTab
            user={user}
            lang={lang}
            initialSub={settingInitialSub}
            onClearInitialSub={() => setSettingInitialSub(null)}
            onUserUpdate={setUser}
            onOpenLanguage={() => {
              setLangModalMode('all');
              setLangModalOpen(true);
            }}
            onOpenSupportChat={openSupportChat}
            onLogout={handleLogout}
            showToast={showToast}
          />
        )}

        {tab === 'reports' && user.role === 'employee' && (
          <EmployeeReportsPanel showToast={showToast} />
        )}

        {tab === 'admin' && user.role === 'admin' && (
          <AdminPanel
            onBack={() => setTab('home')}
            onHeadlineChanged={(h) => setHeadline(h)}
            onSiteMetaChanged={loadSiteMeta}
            showToast={showToast}
          />
        )}
      </main>

      {/* Telegram iOS-style Smooth Glass Bottom Navigation Bar */}
      {tab !== 'admin' && (
        <nav className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-24px)] max-w-[430px]">
          <div className="bg-white/85 backdrop-blur-2xl border border-slate-200/80 shadow-[0_14px_40px_rgba(10,15,28,0.14),inset_0_1px_0_rgba(255,255,255,0.95)] rounded-full p-1.5 flex items-center justify-between gap-1">
            {navItems.map((item) => {
              const active = tab === item.id;
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'home' || item.id === 'api') loadProjects();
                    setTab(item.id);
                  }}
                  className={`flex-1 py-2 px-2 rounded-full flex flex-col items-center justify-center gap-0.5 transition-all duration-200 ${
                    active
                      ? 'bg-[#0055FF] text-white shadow-[0_4px_12px_rgba(0,85,255,0.3)]'
                      : 'text-slate-500 hover:text-[#0A0F1C] hover:bg-slate-100/70'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" strokeWidth={active ? 2.3 : 1.9} />
                  <span className={`text-[10px] leading-none font-bold italic ${active ? 'text-white' : ''}`}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Incoming Quick Login Approval Popup */}
      {pendingApproval && (
        <div className="fixed inset-0 z-[125] bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="animate-fade-scale w-full max-w-sm bg-white rounded-2xl border border-blue-200 shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-[#0055FF]">
              <ShieldAlert className="w-6 h-6" />
              <h3 className="text-lg font-bold italic text-slate-900">New Login Request</h3>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <p><strong>Device:</strong> {pendingApproval.deviceName}</p>
              <p><strong>Browser:</strong> {pendingApproval.browserName}</p>
              <p><strong>Location:</strong> {pendingApproval.location}</p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={async () => {
                  await apiFetch(`/api/devices/approvals/${pendingApproval.id}/respond`, {
                    method: 'POST',
                    body: JSON.stringify({ approve: false }),
                  });
                  setPendingApproval(null);
                  showToast('Login request denied.', 'info');
                }}
                className="py-2.5 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-bold italic"
              >
                Denied Login
              </button>
              <button
                type="button"
                onClick={async () => {
                  await apiFetch(`/api/devices/approvals/${pendingApproval.id}/respond`, {
                    method: 'POST',
                    body: JSON.stringify({ approve: true }),
                  });
                  setPendingApproval(null);
                  showToast('Login approved!', 'success');
                }}
                className="py-2.5 rounded-xl bg-[#0055FF] text-white text-xs font-bold italic"
              >
                Success Login
              </button>
            </div>
          </div>
        </div>
      )}

      <LanguageWelcomeModal
        open={langModalOpen}
        geo={geo}
        currentLang={lang}
        mode={langModalMode}
        onSelect={handleLanguageSelect}
        onClose={() => setLangModalOpen(false)}
      />

      <ToastHost toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((x) => x.id !== id))} />
    </div>
  );
}
