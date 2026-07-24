'use client';

import { useEffect, useRef, useState } from 'react';
import { ClaudeLogo } from '@/components/ClaudeLogo';

type Msg = { role: 'user' | 'assistant' | 'system'; content: string; pending?: boolean };
type Provider = { id: string; name: string; modelName: string; isDefault: boolean };

type Conversation = {
  id: string;
  title: string;
  messages: Msg[];
  createdAt: number;
};

/* ============================ Icons (inline SVG, Lucide-style) ============================ */
const Icon = {
  Search: (p: { size?: number; className?: string }) => (
    <svg width={p.size || 18} height={p.size || 18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={p.className}>
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  ),
  PanelLeftClose: (p: { size?: number; className?: string }) => (
    <svg width={p.size || 18} height={p.size || 18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={p.className}>
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M15 3v18" />
      <path d="m9 15 3-3-3-3" />
    </svg>
  ),
  PanelLeftOpen: (p: { size?: number; className?: string }) => (
    <svg width={p.size || 18} height={p.size || 18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={p.className}>
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M15 3v18" />
      <path d="m9 9-3 3 3 3" />
    </svg>
  ),
  Plus: (p: { size?: number; className?: string }) => (
    <svg width={p.size || 18} height={p.size || 18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={p.className}>
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </svg>
  ),
  ChatBubble: (p: { size?: number; className?: string }) => (
    <svg width={p.size || 18} height={p.size || 18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={p.className}>
      <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
    </svg>
  ),
  FolderStack: (p: { size?: number; className?: string }) => (
    <svg width={p.size || 18} height={p.size || 18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={p.className}>
      <path d="M13 5H4a2 2 0 0 0-2 2v10" />
      <path d="M4 7v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-7" />
      <path d="m11 5 1.5-2h4L18 5" />
    </svg>
  ),
  Box: (p: { size?: number; className?: string }) => (
    <svg width={p.size || 18} height={p.size || 18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={p.className}>
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
    </svg>
  ),
  Code: (p: { size?: number; className?: string }) => (
    <svg width={p.size || 18} height={p.size || 18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={p.className}>
      <path d="m16 18 6-6-6-6" />
      <path d="m8 6-6 6 6 6" />
    </svg>
  ),
  Sliders: (p: { size?: number; className?: string }) => (
    <svg width={p.size || 18} height={p.size || 18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={p.className}>
      <line x1="4" x2="4" y1="21" y2="14" />
      <line x1="4" x2="4" y1="10" y2="3" />
      <line x1="12" x2="12" y1="21" y2="12" />
      <line x1="12" x2="12" y1="8" y2="3" />
      <line x1="20" x2="20" y1="21" y2="16" />
      <line x1="20" x2="20" y1="12" y2="3" />
      <line x1="2" x2="6" y1="14" y2="14" />
      <line x1="10" x2="14" y1="8" y2="8" />
      <line x1="18" x2="22" y1="16" y2="16" />
    </svg>
  ),
  Palette: (p: { size?: number; className?: string }) => (
    <svg width={p.size || 18} height={p.size || 18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={p.className}>
      <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
      <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
      <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
      <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
      <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.555C21.965 6.012 17.461 2 12 2z" />
    </svg>
  ),
  Mic: (p: { size?: number; className?: string }) => (
    <svg width={p.size || 18} height={p.size || 18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={p.className}>
      <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" x2="12" y1="19" y2="22" />
    </svg>
  ),
  AudioLines: (p: { size?: number; className?: string }) => (
    <svg width={p.size || 18} height={p.size || 18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={p.className}>
      <path d="M2 10v3" />
      <path d="M6 6v11" />
      <path d="M10 3v18" />
      <path d="M14 8v7" />
      <path d="M18 5v13" />
      <path d="M22 10v3" />
    </svg>
  ),
  ChevronDown: (p: { size?: number; className?: string }) => (
    <svg width={p.size || 16} height={p.size || 16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={p.className}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  ),
  ArrowUp: (p: { size?: number; className?: string }) => (
    <svg width={p.size || 16} height={p.size || 16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={p.className}>
      <path d="m5 12 7-7 7 7" />
      <path d="M12 19V5" />
    </svg>
  ),
  Square: (p: { size?: number; className?: string }) => (
    <svg width={p.size || 14} height={p.size || 14} viewBox="0 0 24 24" fill="currentColor" className={p.className}>
      <rect x="4" y="4" width="16" height="16" rx="2" />
    </svg>
  ),
  Ghost: (p: { size?: number; className?: string }) => (
    <svg width={p.size || 18} height={p.size || 18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={p.className}>
      <path d="M9 10h.01" />
      <path d="M15 10h.01" />
      <path d="M12 2a8 8 0 0 0-8 8v12l3-3 2.5 2.5L12 18l2.5 1.5L17 22l3-3V10a8 8 0 0 0-8-8z" />
    </svg>
  ),
  Download: (p: { size?: number; className?: string }) => (
    <svg width={p.size || 18} height={p.size || 18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={p.className}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" x2="12" y1="15" y2="3" />
    </svg>
  ),
  ChevronUpDown: (p: { size?: number; className?: string }) => (
    <svg width={p.size || 16} height={p.size || 16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={p.className}>
      <path d="m7 15 5 5 5-5" />
      <path d="m7 9 5-5 5 5" />
    </svg>
  ),
};

/* ============================ Model label lookup (module-level) ============================ */
const MODEL_LABELS: Record<string, string> = {
  'claude-sonnet-4-5': 'Claude Sonnet 4.5',
  'claude-sonnet-4-5-20250929': 'Claude Sonnet 4.5',
  'claude-opus-4-1': 'Claude Opus 4.1',
  'claude-opus-4-1-20250805': 'Claude Opus 4.1',
  'claude-haiku-4-5': 'Claude Haiku 4.5',
  'claude-3-5-sonnet': 'Claude 3.5 Sonnet',
  'claude-3-5-haiku': 'Claude 3.5 Haiku',
  'gpt-4o': 'GPT-4o',
  'gpt-4o-mini': 'GPT-4o mini',
};
function modelLabel(p?: Provider): string {
  if (!p) return 'Claude Sonnet 4.5';
  if (/claude|sonnet|opus|haiku/i.test(p.name)) return p.name;
  return MODEL_LABELS[p.modelName] || p.name;
}

export function ChatClient({
  user,
  providers,
}: {
  user: { email: string; name: string | null; role: string } | null;
  providers: Provider[];
}) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [model, setModel] = useState<string>(
    providers.find((p) => p.isDefault)?.modelName || providers[0]?.modelName || 'claude-sonnet-4-5'
  );
  const [err, setErr] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  const active = conversations.find((c) => c.id === activeId) || null;
  const messages = active?.messages ?? [];

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  // Auto-grow textarea
  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 200) + 'px';
  }, [input]);

  function newChat() {
    const id = `c-${Date.now()}`;
    const conv: Conversation = { id, title: 'New chat', messages: [], createdAt: Date.now() };
    setConversations((prev) => [conv, ...prev]);
    setActiveId(id);
    setErr(null);
  }

  async function send() {
    const text = input.trim();
    if (!text || sending) return;
    if (!model) {
      setErr('No model available. Ask an admin to configure a provider at /admin.');
      return;
    }
    setErr(null);
    setSending(true);

    let convId = activeId;
    if (!convId) {
      convId = `c-${Date.now()}`;
      const conv: Conversation = {
        id: convId,
        title: text.slice(0, 40) + (text.length > 40 ? '…' : ''),
        messages: [],
        createdAt: Date.now(),
      };
      setConversations((prev) => [conv, ...prev]);
      setActiveId(convId);
    }

    const userMsg: Msg = { role: 'user', content: text };
    const assistantMsg: Msg = { role: 'assistant', content: '', pending: true };

    const historyForUpstream = [...(active?.messages ?? []), userMsg].map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? {
              ...c,
              title: c.messages.length === 0 ? userMsg.content.slice(0, 40) + (userMsg.content.length > 40 ? '…' : '') : c.title,
              messages: [...c.messages, userMsg, assistantMsg],
            }
          : c
      )
    );
    setInput('');

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, messages: historyForUpstream, stream: true }),
      });

      if (!res.ok) {
        const j = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
        throw new Error(j.error || `HTTP ${res.status}`);
      }
      if (!res.body) throw new Error('No response body');

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let acc = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (!line.startsWith('data:')) continue;
          const data = line.slice(5).trim();
          if (data === '[DONE]') continue;
          try {
            const parsed = JSON.parse(data);
            const delta = parsed?.choices?.[0]?.delta?.content;
            if (typeof delta === 'string' && delta) {
              acc += delta;
              setConversations((prev) =>
                prev.map((c) =>
                  c.id === convId
                    ? {
                        ...c,
                        messages: c.messages.map((m, i) =>
                          i === c.messages.length - 1
                            ? { role: 'assistant', content: acc, pending: false }
                            : m
                        ),
                      }
                    : c
                )
              );
            }
          } catch {
            // ignore partial JSON
          }
        }
      }

      if (!acc) {
        setConversations((prev) =>
          prev.map((c) =>
            c.id === convId
              ? {
                  ...c,
                  messages: c.messages.map((m, i) =>
                    i === c.messages.length - 1
                      ? { role: 'assistant', content: '(empty response)', pending: false }
                      : m
                  ),
                }
              : c
          )
        );
      }
    } catch (e: any) {
      setErr(e?.message || 'Chat failed');
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? {
                ...c,
                messages: c.messages.map((m, i) =>
                  i === c.messages.length - 1
                    ? { role: 'assistant', content: `⚠️ ${e?.message || 'Chat failed'}`, pending: false }
                    : m
                ),
              }
            : c
        )
      );
    } finally {
      setSending(false);
    }
  }

  function onKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  // Get greeting based on time of day — matches Claude's behavior
  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 5) return 'Burning the midnight oil';
    if (h < 12) return 'Clocking in for the morning shift';
    if (h < 17) return 'Clocking in for the afternoon shift';
    if (h < 21) return 'Clocking in for the evening shift';
    return 'Burning the midnight oil';
  })();

  const defaultProvider = providers.find((p) => p.modelName === model) || providers[0];

  function renderComposer() {
    return (
      <div className="mx-auto w-full max-w-3xl">
        {err && (
          <div className="mb-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">
            {err}
          </div>
        )}
        <div className="claude-composer px-3 pt-2.5 pb-2 bg-[var(--claude-bg-surface-2)]">
          <textarea
            ref={taRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKey}
            rows={1}
            placeholder={messages.length === 0 ? 'How can I help you today?' : 'Reply to Claude…'}
            className="w-full resize-none bg-transparent py-1.5 text-[15px] leading-[1.55] text-[var(--claude-text-primary)] outline-none placeholder:text-[var(--claude-text-tertiary)]"
            style={{ maxHeight: '200px' }}
          />
          <div className="flex items-center justify-between pt-1.5">
            <button className="claude-btn-icon" title="Add attachment">
              <Icon.Plus size={18} />
            </button>
            <div className="flex items-center gap-1.5">
              {defaultProvider && (
                <ModelPill
                  providers={providers}
                  value={model}
                  onChange={setModel}
                />
              )}
              {input.trim() === '' ? (
                <>
                  <button className="claude-btn-icon" title="Voice input">
                    <Icon.Mic size={18} />
                  </button>
                  <button className="claude-btn-icon" title="Audio mode">
                    <Icon.AudioLines size={18} />
                  </button>
                </>
              ) : (
                <button
                  onClick={send}
                  disabled={sending}
                  className="ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--claude-text-primary)] text-white transition hover:bg-black disabled:opacity-40 disabled:cursor-not-allowed"
                  title="Send"
                >
                  {sending ? <Icon.Square /> : <Icon.ArrowUp />}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="claude-app flex h-screen w-full overflow-hidden">
      {/* ============ Sidebar ============ */}
      <aside
        className={`claude-sidebar claude-sidebar-transition flex flex-col overflow-hidden ${
          sidebarOpen ? 'w-[260px]' : 'w-0'
        }`}
      >
        {/* Sidebar header */}
        <div className="flex items-center justify-between px-4 pt-4 pb-2">
          <div className="flex items-center">
            <span 
              className="text-[21px] font-normal tracking-tight text-[var(--claude-text-primary)]"
              style={{ fontFamily: 'var(--claude-font-serif)' }}
            >
              Claude
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button className="claude-btn-icon" title="Search">
              <Icon.Search />
            </button>
            <button
              onClick={() => setSidebarOpen(false)}
              className="claude-btn-icon"
              title="Close sidebar"
            >
              <Icon.PanelLeftClose />
            </button>
          </div>
        </div>

        {/* Primary nav — matches claude.ai order: New chat, Chats, Projects */}
        <nav className="px-3 py-2 space-y-0.5">
          <button className="claude-sidebar-item" onClick={newChat}>
            <Icon.Plus size={18} />
            <span>New chat</span>
          </button>
          <button className="claude-sidebar-item">
            <Icon.ChatBubble size={18} />
            <span>Chats</span>
          </button>
          <button className="claude-sidebar-item">
            <Icon.FolderStack size={18} />
            <span>Projects</span>
          </button>
        </nav>

        {/* Products section */}
        <div className="px-3 pt-4 pb-1">
          <p className="claude-section-label">Products</p>
          <div className="space-y-0.5">
            <button className="claude-sidebar-item">
              <Icon.Palette size={18} />
              <span>Design</span>
            </button>
          </div>
        </div>

        {/* Recents section */}
        <div className="flex-1 overflow-y-auto claude-scroll px-3 pt-4 pb-2">
          <p className="claude-section-label">Recents</p>
          <div className="space-y-0.5">
            {conversations.length === 0 && (
              <p className="px-3 py-1.5 text-[13px] text-[var(--claude-text-tertiary)]">
                No recent chats
              </p>
            )}
            {conversations.map((c) => (
              <button
                key={c.id}
                onClick={() => setActiveId(c.id)}
                className={`claude-sidebar-item ${c.id === activeId ? 'is-active' : ''}`}
              >
                <Icon.ChatBubble size={14} />
                <span className="truncate">{c.title}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Footer: user / auth */}
        <div className="border-t border-[var(--claude-border)] p-2">
          {user ? (
            <a
              href={user.role === 'admin' ? '/admin' : '/dashboard'}
              className="claude-sidebar-item relative"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#374151] text-[12px] font-medium text-white">
                {(user.name || user.email)[0].toUpperCase()}
              </div>
              <div className="flex flex-1 flex-col leading-tight min-w-0">
                <span className="truncate text-[13px] font-medium text-[var(--claude-text-primary)]">
                  {user.name || user.email.split('@')[0]}
                </span>
                <span className="truncate text-[11px] text-[var(--claude-text-tertiary)]">
                  {user.role === 'admin' ? 'Admin plan' : 'Free plan'}
                </span>
              </div>
              <div className="relative">
                <button className="claude-btn-icon" title="Download">
                  <Icon.Download size={16} />
                </button>
                <span className="claude-dot-notif" />
              </div>
              <button className="claude-btn-icon" title="Switch">
                <Icon.ChevronUpDown size={16} />
              </button>
            </a>
          ) : (
            <a href="/signin" className="claude-sidebar-item">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--claude-clay)] text-[12px] font-medium text-white">
                ?
              </div>
              <span>Sign in</span>
            </a>
          )}
        </div>
      </aside>

      {/* ============ Main chat area ============ */}
      <main className="flex flex-1 flex-col bg-[var(--claude-bg-page)] min-w-0">
        {/* Top bar */}
        <header className="flex h-14 shrink-0 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            {!sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="claude-btn-icon"
                title="Open sidebar"
              >
                <Icon.PanelLeftOpen />
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 text-[13px] text-[var(--claude-text-secondary)]">
            <a
              href={user ? '/dashboard' : '/signin'}
              className="hover:text-[var(--claude-text-primary)] transition-colors"
            >
              {user?.role === 'admin' ? 'Admin plan' : 'Free plan'}
            </a>
            <span className="text-[var(--claude-text-tertiary)]">•</span>
            <a
              href={user ? '/dashboard' : '/signin'}
              className="font-medium text-[var(--claude-clay)] hover:text-[var(--claude-clay-hover)] transition-colors"
            >
              Upgrade
            </a>
          </div>
          <div className="flex items-center gap-2">
            <button className="claude-btn-icon" title="Settings">
              <Icon.Ghost />
            </button>
          </div>
        </header>

        {/* Messages or welcome state */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto claude-scroll">
          {messages.length === 0 ? (
            <WelcomeState
              greeting={greeting}
              providers={providers}
              modelName={model}
              onPick={(text) => {
                setInput(text);
                setTimeout(() => taRef.current?.focus(), 0);
              }}
              composerNode={renderComposer()}
            />
          ) : (
            <div className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-8">
              {messages.map((m, i) => (
                <div key={i} className="flex flex-col">
                  {m.role === 'user' ? (
                    <div className="flex justify-end">
                      <div className="claude-msg-user">{m.content}</div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-3">
                      <ClaudeLogo size={28} className="mt-1" />
                      <div className="claude-msg-assistant">
                        {m.content || (m.pending ? <TypingDots /> : '')}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Composer — sits at bottom, full width up to max-w-3xl */}
        {messages.length === 0 ? (
          <div className="shrink-0 pb-4 text-center">
            <p className="text-[11px] text-[var(--claude-text-tertiary)]">
              Claude can make mistakes. Please verify important information.
            </p>
          </div>
        ) : (
          <div className="shrink-0 px-4 pb-4">
            {renderComposer()}
            <p className="mt-2 text-center text-[11px] text-[var(--claude-text-tertiary)]">
              Claude can make mistakes. Please verify important information.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

/* ============================ Model selector pill ============================ */
function ModelPill({
  providers,
  value,
  onChange,
}: {
  providers: Provider[];
  value: string;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const current = providers.find((p) => p.modelName === value) || providers[0];

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="claude-pill"
        title="Select model"
      >
        <span className="font-medium">{modelLabel(current)}</span>
        <Icon.ChevronDown size={14} />
      </button>
      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
          />
          <div className="absolute bottom-full right-0 z-50 mb-2 w-[280px] rounded-xl border border-[var(--claude-border)] bg-[var(--claude-bg-surface-2)] p-1.5 shadow-lg">
            <p className="px-3 py-2 text-[11px] font-medium uppercase tracking-wider text-[var(--claude-text-tertiary)]">
              Available models
            </p>
            {providers.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  onChange(p.modelName);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-[13px] transition hover:bg-[var(--claude-bg-hover)] ${
                  p.modelName === value ? 'text-[var(--claude-text-primary)]' : 'text-[var(--claude-text-secondary)]'
                }`}
              >
                <div className="flex flex-col">
                  <span className="font-medium">{modelLabel(p)}</span>
                  <span className="font-mono text-[11px] text-[var(--claude-text-tertiary)]">
                    {p.modelName}
                  </span>
                </div>
                {p.modelName === value && (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                )}
              </button>
            ))}
            {providers.length === 0 && (
              <p className="px-3 py-2 text-[12px] text-[var(--claude-text-tertiary)]">
                No model configured. Ask an admin to add one.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/* ============================ Welcome state ============================ */
function WelcomeState({
  greeting,
  providers,
  modelName,
  onPick,
  composerNode,
}: {
  greeting: string;
  providers: Provider[];
  modelName: string;
  onPick: (text: string) => void;
  composerNode?: React.ReactNode;
}) {
  const suggestions = [
    'Write a thank-you note to my colleague',
    'Help me plan a trip to Japan',
    'Explain quantum computing simply',
    'Write code to reverse a linked list',
  ];
  return (
    <div className="flex min-h-full flex-col items-center justify-center px-4 py-10">
      {/* Greeting: inline bare clay asterisk + serif text — matches Claude welcome screen exactly */}
      <div className="mb-8 flex flex-row items-center justify-center gap-3.5 text-center">
        <ClaudeLogo size={44} container={false} />
        <h1
          className="text-[38px] font-normal tracking-tight text-[var(--claude-text-primary)]"
          style={{ fontFamily: 'var(--claude-font-serif)' }}
        >
          {greeting}.
        </h1>
      </div>
      {providers.length === 0 && (
        <p className="mb-6 text-[14px] text-[var(--claude-text-secondary)]">
          No AI provider is configured yet.{' '}
          <a href="/admin" className="text-[var(--claude-clay)] underline">
            Configure one in the admin portal
          </a>
          .
        </p>
      )}

      {/* Center Composer Card */}
      {composerNode && (
        <div className="mb-8 w-full max-w-3xl">
          {composerNode}
        </div>
      )}

      {/* Suggestions — real Claude welcome shows 4 cards below the greeting */}
      <div className="grid w-full max-w-2xl grid-cols-1 gap-2 sm:grid-cols-2">
        {suggestions.map((s) => (
          <button
            key={s}
            onClick={() => onPick(s)}
            className="claude-suggestion"
          >
            <Icon.Plus size={14} className="opacity-60" />
            <span className="flex-1">{s}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ============================ Typing indicator ============================ */
function TypingDots() {
  return (
    <span className="inline-flex items-center gap-1 py-2">
      <span className="claude-dot" />
      <span className="claude-dot" />
      <span className="claude-dot" />
    </span>
  );
}
