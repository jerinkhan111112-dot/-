import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Ban,
  FileText,
  Headphones,
  Image as ImageIcon,
  MessageSquare,
  MoreVertical,
  Paperclip,
  Pin,
  Search,
  Send,
  Settings,
  Smile,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import type { ChatMessage, ConversationSummary, LangCode, UserPublic } from '../types';
import { apiFetch } from '../lib/api';
import { getDict } from '../lib/i18n';
import { NOVA_SUPPORT_BADGE } from './NovaUI';

const QUICK_EMOJIS = ['👍', '✅', '🙏', '🔥', '💯', '⚡', '👋', '😊'];

export function InboxTab({
  user,
  lang,
  initialPeerId,
  onClearInitialPeer,
  onUserUpdate,
  showToast,
}: {
  user: UserPublic;
  lang: LangCode;
  initialPeerId?: string | null;
  onClearInitialPeer?: () => void;
  onUserUpdate: (u: UserPublic) => void;
  showToast: (msg: string, variant?: 'info' | 'success' | 'warning' | 'error' | 'freeze', italic?: boolean) => void;
}) {
  const dict = getDict(lang);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [searchQ, setSearchQ] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [viewMode, setViewMode] = useState<'list' | 'requests' | 'chat' | 'settings'>('list');
  const [activePeer, setActivePeer] = useState<ConversationSummary['peer'] | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [limitReached, setLimitReached] = useState(false);
  const [draft, setDraft] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [menuPeerId, setMenuPeerId] = useState<string | null>(null);
  const [lists, setLists] = useState<{ blocked: any[]; rejected: any[] }>({ blocked: [], rejected: [] });
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const msgEndRef = useRef<HTMLDivElement | null>(null);

  const loadConversations = async () => {
    try {
      const res = await apiFetch<{ conversations: ConversationSummary[] }>('/api/inbox/conversations');
      setConversations(res.conversations);
      return res.conversations;
    } catch {
      return [];
    }
  };

  const loadMessages = async (peerId: string) => {
    try {
      const res = await apiFetch<{ messages: ChatMessage[]; limitReached: boolean }>(
        `/api/inbox/messages/${peerId}`
      );
      setMessages(res.messages);
      setLimitReached(Boolean(res.limitReached));
      setTimeout(() => msgEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadConversations().then((list) => {
      if (initialPeerId) {
        const found = list.find((c) => c.peer.id === initialPeerId);
        if (found) {
          setActivePeer(found.peer);
          setViewMode('chat');
          loadMessages(found.peer.id);
        }
        onClearInitialPeer?.();
      }
    });
  }, [initialPeerId]);

  useEffect(() => {
    if (!searchQ.trim()) {
      setSearchResults([]);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const res = await apiFetch<{ users: any[] }>(`/api/inbox/search?q=${encodeURIComponent(searchQ.trim())}`);
        setSearchResults(res.users);
      } catch {
        setSearchResults([]);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [searchQ]);

  const openChat = async (peer: ConversationSummary['peer']) => {
    setActivePeer(peer);
    setViewMode('chat');
    setMenuPeerId(null);
    await loadMessages(peer.id);
  };

  const handleSend = async (attachment?: { name: string; type: string; size: number; dataUrl?: string }) => {
    if (!activePeer || (!draft.trim() && !attachment)) return;
    try {
      const res = await apiFetch<{ message: ChatMessage }>('/api/inbox/send', {
        method: 'POST',
        body: JSON.stringify({
          receiverId: activePeer.id,
          text: draft.trim(),
          attachment,
        }),
      });
      setMessages((prev) => [...prev, res.message]);
      setDraft('');
      setEmojiOpen(false);
      await loadConversations();
      setTimeout(() => msgEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    } catch (err: any) {
      if (err.data?.limitReached) setLimitReached(true);
      showToast(err.message, 'warning', true);
    }
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 40 * 1024 * 1024) {
      showToast('Maximum document size is 40 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      handleSend({
        name: file.name,
        type: file.type,
        size: file.size,
        dataUrl: typeof reader.result === 'string' && file.size <= 4 * 1024 * 1024 ? reader.result : undefined,
      });
    };
    if (file.type.startsWith('image/') && file.size <= 4 * 1024 * 1024) {
      reader.readAsDataURL(file);
    } else {
      handleSend({ name: file.name, type: file.type, size: file.size });
    }
    e.target.value = '';
  };

  const pinned = conversations.filter((c) => c.peer.isPinnedSupport);
  const recent = conversations.filter((c) => !c.peer.isPinnedSupport && !c.isRequest);
  const requests = conversations.filter((c) => c.isRequest);

  // Settings (Blocked / Rejected)
  if (viewMode === 'settings') {
    return (
      <div className="space-y-4 pb-28">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold italic inline-flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> {dict.back}
          </button>
          <h2 className="text-lg font-bold italic text-slate-900">Inbox Settings</h2>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
          <h3 className="text-sm font-bold italic text-slate-900">Blocked Users ({lists.blocked.length})</h3>
          {lists.blocked.length === 0 ? (
            <p className="text-xs italic text-slate-400">No blocked users.</p>
          ) : (
            lists.blocked.map((u) => (
              <div key={u.id} className="flex items-center justify-between py-2 border-t border-slate-100">
                <span className="text-xs font-semibold">@{u.username}</span>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await apiFetch<{ user: UserPublic }>(`/api/inbox/user/${u.id}/block`, {
                      method: 'POST',
                      body: JSON.stringify({ unblock: true }),
                    });
                    onUserUpdate(res.user);
                    const nl = await apiFetch('/api/inbox/lists');
                    setLists(nl);
                    await loadConversations();
                  }}
                  className="text-xs font-bold text-[#0055FF]"
                >
                  Unblock
                </button>
              </div>
            ))
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
          <h3 className="text-sm font-bold italic text-slate-900">Rejected Users ({lists.rejected.length})</h3>
          {lists.rejected.length === 0 ? (
            <p className="text-xs italic text-slate-400">No rejected users.</p>
          ) : (
            lists.rejected.map((u) => (
              <div key={u.id} className="flex items-center justify-between py-2 border-t border-slate-100">
                <span className="text-xs font-semibold">@{u.username}</span>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await apiFetch<{ user: UserPublic }>(`/api/inbox/user/${u.id}/unreject`, { method: 'POST' });
                    onUserUpdate(res.user);
                    const nl = await apiFetch('/api/inbox/lists');
                    setLists(nl);
                    await loadConversations();
                  }}
                  className="text-xs font-bold text-[#0055FF]"
                >
                  Restore
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // Message Requests View
  if (viewMode === 'requests') {
    return (
      <div className="space-y-4 pb-28">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold italic inline-flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> {dict.back}
          </button>
          <h2 className="text-lg font-bold italic text-slate-900">{dict.messageRequests}</h2>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
          {requests.length === 0 ? (
            <p className="p-6 text-center text-xs italic text-slate-400">No pending message requests.</p>
          ) : (
            requests.map((c) => (
              <div key={c.peer.id} className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold italic text-sm text-slate-900 truncate">{c.peer.name}</p>
                  <p className="text-xs text-slate-500 truncate">@{c.peer.username} · {c.lastMessage?.text}</p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/api/inbox/request/${c.peer.id}/respond`, {
                        method: 'POST',
                        body: JSON.stringify({ accept: true }),
                      });
                      await loadConversations();
                      showToast('Request accepted! Moved to Recent Chats.', 'success');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#0055FF] text-white text-xs font-bold italic"
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/api/inbox/request/${c.peer.id}/respond`, {
                        method: 'POST',
                        body: JSON.stringify({ accept: false }),
                      });
                      await loadConversations();
                      showToast('Request rejected.', 'info');
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold italic text-slate-600"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // Active Chat View
  if (viewMode === 'chat' && activePeer) {
    return (
      <div className="flex flex-col h-[calc(100dvh-160px)] bg-white rounded-2xl border border-slate-200 overflow-hidden mb-20">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                setViewMode('list');
                loadConversations();
              }}
              className="w-8 h-8 rounded-lg hover:bg-slate-200 flex items-center justify-center"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <img
              src={activePeer.isPinnedSupport ? NOVA_SUPPORT_BADGE : activePeer.avatar || NOVA_SUPPORT_BADGE}
              alt={activePeer.name}
              className="w-9 h-9 rounded-full object-cover border border-slate-200 bg-white shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <span className="font-bold italic text-sm text-slate-900 truncate">{activePeer.name}</span>
                {activePeer.blueBadge && <BadgeCheck className="w-3.5 h-3.5 text-[#0055FF] shrink-0" />}
                {activePeer.role === 'employee' && <Headphones className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
              </div>
              <p className="text-[11px] text-slate-500 truncate">@{activePeer.username}</p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto nova-scroll p-4 space-y-2.5 bg-slate-50/40">
          {messages.length === 0 ? (
            <p className="text-center text-xs italic text-slate-400 pt-10">Start a conversation with @{activePeer.username}.</p>
          ) : (
            messages.map((m) => {
              const mine = m.senderId === user.id;
              return (
                <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-sm shadow-sm ${
                      mine ? 'bg-[#0055FF] text-white' : 'bg-white border border-slate-200 text-slate-900'
                    }`}
                  >
                    {m.attachment && (
                      <div className="mb-1.5">
                        {m.attachment.dataUrl && m.attachment.type.startsWith('image/') ? (
                          <img src={m.attachment.dataUrl} alt={m.attachment.name} className="rounded-lg max-h-44 object-cover" />
                        ) : (
                          <div className={`flex items-center gap-2 text-xs p-2 rounded-lg ${mine ? 'bg-white/15' : 'bg-slate-100'}`}>
                            <FileText className="w-4 h-4 shrink-0" />
                            <span className="truncate">{m.attachment.name}</span>
                            <span className="opacity-75 shrink-0">{(m.attachment.size / 1024).toFixed(0)} KB</span>
                          </div>
                        )}
                      </div>
                    )}
                    {m.text && <p className="whitespace-pre-wrap break-words">{m.text}</p>}
                  </div>
                </div>
              );
            })
          )}
          <div ref={msgEndRef} />
        </div>

        {limitReached ? (
          <div className="p-3 bg-amber-50 border-t border-amber-200 text-center text-xs font-bold italic text-amber-900">
            {dict.requestLimitText}
          </div>
        ) : (
          <div className="p-2.5 border-t border-slate-200 bg-white space-y-2">
            {emojiOpen && (
              <div className="flex items-center gap-2 px-2 py-1 bg-slate-50 rounded-lg border border-slate-200 overflow-x-auto">
                {QUICK_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setDraft((d) => d + em)}
                    className="text-lg hover:scale-110 transition-transform"
                  >
                    {em}
                  </button>
                ))}
              </div>
            )}
            <div className="flex items-center gap-1.5">
              <input ref={fileInputRef} type="file" className="hidden" onChange={handleFilePick} />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-9 h-9 rounded-xl border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-900 shrink-0"
                title="Attach image or document (max 40MB)"
              >
                <Paperclip className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setEmojiOpen((v) => !v)}
                className="w-9 h-9 rounded-xl border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-900 shrink-0"
                title="Emoji"
              >
                <Smile className="w-4 h-4" />
              </button>
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSend();
                }}
                placeholder="Write a message..."
                className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0055FF]"
              />
              <button
                type="button"
                onClick={() => handleSend()}
                className="w-9 h-9 rounded-xl bg-[#0055FF] text-white flex items-center justify-center shrink-0 hover:bg-[#0041C4]"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-28">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold italic text-slate-900">Inbox</h1>
          {user.blueBadge && <BadgeCheck className="w-5 h-5 text-[#0055FF]" />}
        </div>
        <button
          type="button"
          onClick={async () => {
            const nl = await apiFetch('/api/inbox/lists');
            setLists(nl);
            setViewMode('settings');
          }}
          className="w-9 h-9 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-50"
          title="Rejected & Blocked Users"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>

      {/* Search bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          value={searchQ}
          onChange={(e) => setSearchQ(e.target.value)}
          placeholder={dict.searchUsername}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-[#0055FF]"
        />
      </div>

      {searchResults.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
          {searchResults.map((u) => (
            <div key={u.id} className="px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-700 text-xs shrink-0 overflow-hidden">
                  {u.avatar ? <img src={u.avatar} alt={u.name} className="w-full h-full object-cover" /> : u.name.slice(0, 2)}
                </div>
                <div className="min-w-0">
                  <div className="font-bold italic text-sm text-slate-900 truncate flex items-center gap-1">
                    {u.name}
                    {u.blueBadge && <BadgeCheck className="w-3.5 h-3.5 text-[#0055FF]" />}
                  </div>
                  <div className="text-xs text-slate-500 truncate">@{u.username}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSearchQ('');
                  setSearchResults([]);
                  openChat(u);
                }}
                className="px-3 py-1.5 rounded-lg bg-[#0055FF] text-white text-xs font-bold italic shrink-0"
              >
                {dict.sendMessage}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Pinned Support Accounts */}
      {pinned.length > 0 && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 divide-y divide-emerald-100">
          {pinned.map((c) => (
            <button
              key={c.peer.id}
              type="button"
              onClick={() => openChat(c.peer)}
              className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-emerald-50 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={NOVA_SUPPORT_BADGE}
                  alt={c.peer.name}
                  className="w-11 h-11 rounded-full object-cover border border-emerald-200 bg-white shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <Pin className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span className="font-bold italic text-sm text-slate-900 truncate">{c.peer.name}</span>
                  </div>
                  <p className="text-xs text-emerald-800 italic truncate">
                    @{c.peer.username} · {c.peer.supportSpecialty || 'Support Desk'}
                  </p>
                </div>
              </div>
              <Headphones className="w-4 h-4 text-emerald-700 shrink-0" />
            </button>
          ))}
        </div>
      )}

      {/* Recent Chats */}
      <div className="space-y-2 pt-1">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 italic px-1">
          {dict.recentChats}
        </h2>
        <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
          {recent.length === 0 ? (
            <div className="p-6 text-center text-xs italic text-slate-400">
              <MessageSquare className="w-6 h-6 mx-auto mb-1.5 text-slate-300" />
              Search a username above to start chatting.
            </div>
          ) : (
            recent.map((c) => (
              <div key={c.peer.id} className="relative px-4 py-3 flex items-center justify-between gap-2 hover:bg-slate-50">
                <button
                  type="button"
                  onClick={() => openChat(c.peer)}
                  className="flex items-center gap-3 min-w-0 flex-1 text-left"
                >
                  <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-700 text-xs shrink-0 overflow-hidden">
                    {c.peer.avatar ? <img src={c.peer.avatar} alt={c.peer.name} className="w-full h-full object-cover" /> : c.peer.name.slice(0, 2)}
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold italic text-sm text-slate-900 truncate flex items-center gap-1">
                      {c.peer.name}
                      {c.peer.blueBadge && <BadgeCheck className="w-3.5 h-3.5 text-[#0055FF]" />}
                    </div>
                    <p className="text-xs text-slate-500 truncate">{c.lastMessage?.text || 'Attachment'}</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setMenuPeerId(menuPeerId === c.peer.id ? null : c.peer.id)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>
                {menuPeerId === c.peer.id && (
                  <div className="absolute right-4 top-12 z-20 w-44 bg-white rounded-xl border border-slate-200 shadow-xl py-1 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await apiFetch<{ user: UserPublic }>(`/api/inbox/user/${c.peer.id}/block`, { method: 'POST', body: JSON.stringify({}) });
                        onUserUpdate(res.user);
                        setMenuPeerId(null);
                        await loadConversations();
                        showToast('User blocked.', 'info');
                      }}
                      className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-slate-50 text-red-600"
                    >
                      <Ban className="w-3.5 h-3.5" /> Block User
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/api/inbox/conversation/${c.peer.id}`, { method: 'DELETE' });
                        setMenuPeerId(null);
                        await loadConversations();
                        showToast('Conversation deleted.', 'info');
                      }}
                      className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-slate-50 text-slate-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete Conversation
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch('/api/reports', {
                          method: 'POST',
                          body: JSON.stringify({
                            subject: `Reported @${c.peer.username}`,
                            message: `User reported from Inbox chat list.`,
                            reportedUserId: c.peer.id,
                            reportedUsername: c.peer.username,
                          }),
                        });
                        setMenuPeerId(null);
                        showToast('User reported to Support Desk.', 'success');
                      }}
                      className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-slate-50 text-amber-700"
                    >
                      <UserCheck className="w-3.5 h-3.5" /> Report User
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Message Requests Button */}
      <button
        type="button"
        onClick={() => setViewMode('requests')}
        className="w-full py-3 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-between text-xs font-bold italic text-slate-800"
      >
        <span className="flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-[#0055FF]" />
          <span>{dict.messageRequests}</span>
        </span>
        <span className="font-mono-tabular px-2 py-0.5 rounded bg-blue-50 text-[#0055FF]">
          {requests.length}
        </span>
      </button>
    </div>
  );
}
