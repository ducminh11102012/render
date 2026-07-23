'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ClaudeLogo } from '@/components/ClaudeLogo';
import { fetchJson, planLabel, planBadgeClass, type UserInfo } from '@/lib/client';

type ProviderSummary = {
  id: string;
  name: string;
  type: string;
  modelName: string;
  isDefault: boolean;
};

const Icon = {
  Plus: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14" /><path d="M12 5v14" />
    </svg>
  ),
  ChatBubble: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
    </svg>
  ),
  FolderStack: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M13 5H4a2 2 0 0 0-2 2v10" />
      <path d="M4 7v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-7" />
      <path d="m11 5 1.5-2h4L18 5" />
    </svg>
  ),
  Box: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" /><path d="M12 22V12" />
    </svg>
  ),
  Code: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="m16 18 6-6-6-6" /><path d="m8 6-6 6 6 6" />
    </svg>
  ),
  Sliders: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <line x1="4" x2="4" y1="21" y2="14" /><line x1="4" x2="4" y1="10" y2="3" />
      <line x1="12" x2="12" y1="21" y2="12" /><line x1="12" x2="12" y1="8" y2="3" />
      <line x1="20" x2="20" y1="21" y2="16" /><line x1="20" x2="20" y1="12" y2="3" />
      <line x1="2" x2="6" y1="14" y2="14" /><line x1="10" x2="14" y1="8" y2="8" /><line x1="18" x2="22" y1="16" y2="16" />
    </svg>
  ),
  Palette: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.555C21.965 6.012 17.461 2 12 2z" />
    </svg>
  ),
  PanelLeftClose: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="18" height="18" x="3" y="3" rx="2" /><path d="M15 3v18" /><path d="m9 15 3-3-3-3" />
    </svg>
  ),
};

export function DashboardClient({
  user,
  providers,
}: {
  user: UserInfo;
  providers: ProviderSummary[];
}) {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [currentPlan, setCurrentPlan] = useState(user.plan);
  const [expiresAt, setExpiresAt] = useState<string | null>(user.planExpiresAt);

  async function onRedeem(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (!code.trim()) {
      setMsg({ kind: 'err', text: 'Please enter a code' });
      return;
    }
    setRedeeming(true);
    try {
      const res = await fetchJson<{ message: string; user: UserInfo }>('/api/redeem', {
        method: 'POST',
        body: JSON.stringify({ code }),
      });
      setMsg({ kind: 'ok', text: res.message || 'Plan activated' });
      setCurrentPlan(res.user.plan);
      setExpiresAt(res.user.planExpiresAt);
      setCode('');
    } catch (err: any) {
      setMsg({ kind: 'err', text: err?.message || 'Unable to redeem code' });
    } finally {
      setRedeeming(false);
    }
  }

  async function onLogout() {
    await fetchJson('/api/auth/logout', { method: 'POST' });
    router.push('/signin');
    router.refresh();
  }

  const hasMax = currentPlan === 'max' || currentPlan === 'max_lifetime';
  const expires = expiresAt ? new Date(expiresAt) : null;
  const firstName = user.name || user.email.split('@')[0];

  const sidebarItems = [
    { label: 'New chat', icon: <Icon.Plus />, href: '/chat' },
    { label: 'Chats', icon: <Icon.ChatBubble />, href: '/chat' },
    { label: 'Projects', icon: <Icon.FolderStack />, href: '/dashboard' },
    { label: 'Artifacts', icon: <Icon.Box />, href: '/dashboard' },
    { label: 'Code', icon: <Icon.Code />, href: '/dashboard' },
    { label: 'Customize', icon: <Icon.Sliders />, href: '/dashboard' },
  ];

  return (
    <div className="claude-app flex h-screen w-full overflow-hidden">
      {/* ============ Sidebar (Claude-style) ============ */}
      <aside className="claude-sidebar flex w-[260px] flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 pt-4 pb-2">
          <a href="/chat" className="flex items-center gap-2">
            <ClaudeLogo size={28} />
            <span className="text-[15px] font-semibold tracking-tight text-[var(--claude-text-primary)]">
              Claude
            </span>
          </a>
          <a href="/chat" className="claude-btn-icon" title="Back to chat">
            <Icon.PanelLeftClose />
          </a>
        </div>

        <nav className="px-3 py-2 space-y-0.5">
          {sidebarItems.map((it) => (
            <a key={it.label} href={it.href} className="claude-sidebar-item">
              {it.icon}
              <span>{it.label}</span>
            </a>
          ))}
        </nav>

        <div className="px-3 pt-4 pb-1">
          <p className="claude-section-label">Products</p>
          <div className="space-y-0.5">
            <a href="/dashboard" className="claude-sidebar-item">
              <Icon.Palette />
              <span>Design</span>
            </a>
          </div>
        </div>

        <div className="flex-1" />

        <div className="border-t border-[var(--claude-border)] p-2">
          <div className="claude-sidebar-item">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#374151] text-[12px] font-medium text-white">
              {firstName[0].toUpperCase()}
            </div>
            <div className="flex flex-1 flex-col leading-tight min-w-0">
              <span className="truncate text-[13px] font-medium text-[var(--claude-text-primary)]">
                {firstName}
              </span>
              <span className="truncate text-[11px] text-[var(--claude-text-tertiary)]">
                {planLabel(currentPlan)}
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* ============ Main ============ */}
      <main className="flex flex-1 flex-col overflow-y-auto claude-scroll bg-[var(--claude-bg-page)] min-w-0">
        {/* Top bar */}
        <header className="flex h-14 shrink-0 items-center justify-between px-6">
          <div className="flex items-center gap-2 text-[13px] text-[var(--claude-text-secondary)]">
            <span>{planLabel(currentPlan)}</span>
            {!hasMax && (
              <>
                <span className="text-[var(--claude-text-tertiary)]">•</span>
                <span className="font-medium text-[var(--claude-clay)]">Upgrade</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            <a href="/chat" className="claude-btn-ghost">Open Claude</a>
            <button onClick={onLogout} className="claude-btn-ghost">Sign out</button>
          </div>
        </header>

        <div className="mx-auto w-full max-w-4xl px-6 py-10">
          <div className="mb-8">
            <h1
              className="text-[32px] font-normal tracking-tight text-[var(--claude-text-primary)]"
              style={{ fontFamily: 'var(--claude-font-serif)' }}
            >
              Hello, {firstName}
            </h1>
            <p className="mt-1 text-[15px] text-[var(--claude-text-secondary)]">
              Manage your plan, redeem codes, and launch Claude.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {/* Plan card */}
            <section className="claude-card p-6">
              <p className="text-[12px] uppercase tracking-wider text-[var(--claude-text-tertiary)]">
                Current plan
              </p>
              <div className="mt-2 flex items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-medium ring-1 ring-inset ${planBadgeClass(currentPlan)}`}
                >
                  {planLabel(currentPlan)}
                </span>
                {hasMax && (
                  <span className="text-[12px] text-[var(--claude-text-tertiary)]">Activated</span>
                )}
              </div>
              {expires && currentPlan !== 'max_lifetime' && (
                <p className="mt-3 text-[13px] text-[var(--claude-text-secondary)]">
                  Renews/expires on{' '}
                  <span className="font-medium text-[var(--claude-text-primary)]">
                    {expires.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                  </span>
                </p>
              )}
              {currentPlan === 'max_lifetime' && (
                <p className="mt-3 text-[13px] text-[var(--claude-text-secondary)]">
                  Lifetime access — never expires.
                </p>
              )}
              {currentPlan === 'free' && (
                <p className="mt-3 text-[13px] text-[var(--claude-text-secondary)]">
                  Redeem a plan code below to unlock Claude Max.
                </p>
              )}
            </section>

            {/* Redeem card */}
            <section className="claude-card p-6 md:col-span-2">
              <p className="text-[12px] uppercase tracking-wider text-[var(--claude-text-tertiary)]">
                Redeem a plan code
              </p>
              <h2 className="mt-1 text-[18px] font-semibold text-[var(--claude-text-primary)]">
                Have a code? Activate it now
              </h2>
              <form onSubmit={onRedeem} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start">
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="e.g. MAXCLAUDE"
                  className="claude-input flex-1 font-mono tracking-wider"
                />
                <button
                  type="submit"
                  disabled={redeeming}
                  className="claude-btn-primary py-2.5"
                >
                  {redeeming ? 'Redeeming…' : 'Redeem'}
                </button>
              </form>
              {msg && (
                <div
                  className={`mt-3 rounded-md border px-3 py-2 text-[13px] ${
                    msg.kind === 'ok'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-red-200 bg-red-50 text-red-700'
                  }`}
                >
                  {msg.text}
                </div>
              )}
              <p className="mt-3 text-[12px] text-[var(--claude-text-tertiary)]">
                Tip: ask your administrator for a code. The code{' '}
                <span className="font-mono font-semibold text-[var(--claude-text-secondary)]">MAXCLAUDE</span>{' '}
                grants lifetime Claude Max access.
              </p>
            </section>
          </div>

          {/* Available models */}
          <section className="claude-card mt-8 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[12px] uppercase tracking-wider text-[var(--claude-text-tertiary)]">
                  Available models
                </p>
                <h2 className="mt-1 text-[18px] font-semibold text-[var(--claude-text-primary)]">
                  AI providers configured by your admin
                </h2>
              </div>
              <a
                href="/chat"
                className="rounded-md bg-[var(--claude-text-primary)] px-4 py-2 text-[13px] font-medium text-white hover:bg-black transition-colors"
              >
                Open Claude →
              </a>
            </div>
            <ul className="mt-4 divide-y divide-[var(--claude-bg-hover)]">
              {providers.length === 0 && (
                <li className="py-4 text-[14px] text-[var(--claude-text-secondary)]">
                  No providers configured yet. An admin must add at least one AI provider in the admin portal.
                </li>
              )}
              {providers.map((p) => (
                <li key={p.id} className="flex items-center justify-between py-3.5">
                  <div>
                    <p className="text-[14px] font-medium text-[var(--claude-text-primary)]">{p.name}</p>
                    <p className="mt-0.5 text-[12px] text-[var(--claude-text-tertiary)]">
                      <span className="rounded bg-[var(--claude-bg-page)] px-1.5 py-0.5 font-mono">{p.type}</span>
                      <span className="mx-1.5">·</span>
                      <span className="font-mono">{p.modelName}</span>
                    </p>
                  </div>
                  {p.isDefault && (
                    <span className="rounded-full bg-[var(--claude-clay-10)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--claude-clay)] ring-1 ring-inset ring-[var(--claude-clay-20)]">
                      Default
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}
