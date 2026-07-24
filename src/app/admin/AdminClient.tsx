'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ClaudeLogo } from '@/components/ClaudeLogo';
import { fetchJson, planLabel, planBadgeClass, type UserInfo } from '@/lib/client';

type Provider = {
  id: string;
  name: string;
  type: string;
  baseUrl: string;
  apiKey: string;
  modelName: string;
  isActive: boolean;
  isDefault: boolean;
  priority: number;
  createdAt: string;
  updatedAt: string;
};

type AdminUser = {
  id: string;
  email: string;
  name: string | null;
  role: string;
  plan: string;
  planExpiresAt: string | null;
  createdAt: string;
};

type RedeemCode = {
  code: string;
  planType: string;
  durationDays: number | null;
  maxUses: number;
  usedCount: number;
  createdAt: string;
};

const PROVIDER_TYPES: { value: string; label: string; hint: string }[] = [
  { value: 'claude', label: 'Claude (Anthropic-compatible)', hint: 'https://api.anthropic.com' },
  { value: 'nvidia_nims', label: 'NVIDIA NIMS API', hint: 'https://integrate.api.nvidia.com/v1' },
  { value: 'openai_compat', label: 'OpenAI-compatible (other)', hint: 'OpenAI-compatible endpoint' },
  { value: 'other', label: 'Other / custom', hint: 'Custom endpoint' },
];

const sidebarIcons = {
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
  PanelLeftClose: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="18" height="18" x="3" y="3" rx="2" /><path d="M15 3v18" /><path d="m9 15 3-3-3-3" />
    </svg>
  ),
};

export function AdminClient({
  admin,
  providers,
  users,
  codes,
}: {
  admin: UserInfo;
  providers: Provider[];
  users: AdminUser[];
  codes: RedeemCode[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<'providers' | 'users' | 'codes'>('providers');
  const [editing, setEditing] = useState<Provider | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onLogout() {
    await fetchJson('/api/auth/logout', { method: 'POST' });
    router.push('/signin');
    router.refresh();
  }

  async function refresh() {
    router.refresh();
  }

  async function deleteProvider(id: string) {
    if (!confirm('Delete this provider?')) return;
    setBusy(true);
    try {
      await fetchJson(`/api/admin/providers?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      await refresh();
    } catch (e: any) {
      setErr(e?.message || 'Failed to delete');
    } finally {
      setBusy(false);
    }
  }

  async function toggleDefault(p: Provider) {
    setBusy(true);
    try {
      await fetchJson('/api/admin/providers', {
        method: 'PATCH',
        body: JSON.stringify({ id: p.id, isDefault: !p.isDefault }),
      });
      await refresh();
    } catch (e: any) {
      setErr(e?.message || 'Failed to update');
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(p: Provider) {
    setBusy(true);
    try {
      await fetchJson('/api/admin/providers', {
        method: 'PATCH',
        body: JSON.stringify({ id: p.id, isActive: !p.isActive }),
      });
      await refresh();
    } catch (e: any) {
      setErr(e?.message || 'Failed to update');
    } finally {
      setBusy(false);
    }
  }

  async function deleteCode(code: string) {
    if (!confirm(`Delete code ${code}?`)) return;
    setBusy(true);
    try {
      await fetchJson('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({ action: 'delete_code', code }),
      });
      await refresh();
    } catch (e: any) {
      setErr(e?.message || 'Failed');
    } finally {
      setBusy(false);
    }
  }

  async function deleteUser(userId: string, email: string) {
    if (!confirm(`Delete user ${email}? This cannot be undone.`)) return;
    setBusy(true);
    try {
      await fetchJson('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({ action: 'delete_user', userId }),
      });
      await refresh();
    } catch (e: any) {
      setErr(e?.message || 'Failed');
    } finally {
      setBusy(false);
    }
  }

  async function setUserPlan(userId: string, plan: string, days: number | null) {
    setBusy(true);
    try {
      await fetchJson('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({ action: 'set_user_plan', userId, plan, days }),
      });
      await refresh();
    } catch (e: any) {
      setErr(e?.message || 'Failed');
    } finally {
      setBusy(false);
    }
  }

  const firstName = admin.name || admin.email.split('@')[0];

  return (
    <div className="claude-app flex h-screen w-full overflow-hidden">
      {/* ============ Sidebar (Claude-style) ============ */}
      <aside className="claude-sidebar flex w-[260px] flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 pt-4 pb-2">
          <a href="/admin" className="flex items-center">
            <span 
              className="text-[21px] font-normal tracking-tight text-[var(--claude-text-primary)]"
              style={{ fontFamily: 'var(--claude-font-serif)' }}
            >
              Claude
            </span>
          </a>
          <a href="/chat" className="claude-btn-icon" title="Back to chat">
            <sidebarIcons.PanelLeftClose />
          </a>
        </div>

        <nav className="px-3 py-2 space-y-0.5">
          <a href="/chat" className="claude-sidebar-item">
            <sidebarIcons.Plus />
            <span>New chat</span>
          </a>
          <a href="/chat" className="claude-sidebar-item">
            <sidebarIcons.ChatBubble />
            <span>Chats</span>
          </a>
          <a href="/admin" className="claude-sidebar-item is-active">
            <sidebarIcons.Sliders />
            <span>Admin portal</span>
          </a>
          <a href="/dashboard" className="claude-sidebar-item">
            <sidebarIcons.Code />
            <span>Dashboard</span>
          </a>
          <a href="/admin" className="claude-sidebar-item">
            <sidebarIcons.Box />
            <span>Providers</span>
          </a>
        </nav>

        <div className="px-3 pt-4 pb-1">
          <p className="claude-section-label">Admin</p>
          <div className="space-y-0.5">
            <button
              onClick={() => setTab('providers')}
              className={`claude-sidebar-item ${tab === 'providers' ? 'is-active' : ''}`}
            >
              <sidebarIcons.Box />
              <span>AI Providers</span>
            </button>
            <button
              onClick={() => setTab('users')}
              className={`claude-sidebar-item ${tab === 'users' ? 'is-active' : ''}`}
            >
              <sidebarIcons.ChatBubble />
              <span>Users</span>
            </button>
            <button
              onClick={() => setTab('codes')}
              className={`claude-sidebar-item ${tab === 'codes' ? 'is-active' : ''}`}
            >
              <sidebarIcons.Code />
              <span>Redeem Codes</span>
            </button>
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
                Admin
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* ============ Main ============ */}
      <main className="flex flex-1 flex-col overflow-y-auto claude-scroll bg-[var(--claude-bg-page)] min-w-0">
        <header className="flex h-14 shrink-0 items-center justify-between px-6">
          <div className="flex items-center gap-2 text-[13px] text-[var(--claude-text-secondary)]">
            <span className="font-medium text-[var(--claude-clay)]">Admin plan</span>
            <span className="text-[var(--claude-text-tertiary)]">•</span>
            <span>{admin.email}</span>
          </div>
          <div className="flex items-center gap-2">
            <a href="/dashboard" className="claude-btn-ghost">Dashboard</a>
            <a href="/chat" className="claude-btn-ghost">Open Claude</a>
            <button onClick={onLogout} className="claude-btn-ghost">Sign out</button>
          </div>
        </header>

        <div className="mx-auto w-full max-w-5xl px-6 py-8">
          <h1
            className="text-[28px] font-normal tracking-tight text-[var(--claude-text-primary)]"
            style={{ fontFamily: 'var(--claude-font-serif)' }}
          >
            Admin Portal
          </h1>
          <p className="mt-1 text-[14px] text-[var(--claude-text-secondary)]">
            Configure AI providers, manage users and plan redemption codes.
          </p>

          {/* Tab pills */}
          <nav className="mt-6 flex gap-1 border-b border-[var(--claude-border)]">
            {(['providers', 'users', 'codes'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`-mb-px border-b-2 px-4 py-2.5 text-[14px] font-medium capitalize transition-colors ${
                  tab === t
                    ? 'border-[var(--claude-clay)] text-[var(--claude-text-primary)]'
                    : 'border-transparent text-[var(--claude-text-secondary)] hover:text-[var(--claude-text-primary)]'
                }`}
              >
                {t === 'providers' ? 'AI Providers' : t === 'users' ? 'Users' : 'Redeem Codes'}
              </button>
            ))}
          </nav>

          {err && (
            <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">
              {err}
            </div>
          )}

          {tab === 'providers' && (
            <section className="mt-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-[18px] font-semibold text-[var(--claude-text-primary)]">
                  Configured providers ({providers.length})
                </h2>
                <button
                  onClick={() => {
                    setEditing(null);
                    setShowForm(true);
                  }}
                  className="claude-btn-primary"
                >
                  + Add provider
                </button>
              </div>

              <div className="overflow-hidden rounded-xl border border-[var(--claude-border)] bg-[var(--claude-bg-surface-2)] shadow-sm">
                <table className="w-full text-[13px]">
                  <thead className="bg-[var(--claude-bg-surface)] text-left text-[12px] uppercase tracking-wider text-[var(--claude-text-tertiary)]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Name</th>
                      <th className="px-4 py-3 font-medium">Type</th>
                      <th className="px-4 py-3 font-medium">Model</th>
                      <th className="px-4 py-3 font-medium">Base URL</th>
                      <th className="px-4 py-3 font-medium">API Key</th>
                      <th className="px-4 py-3 font-medium">Priority</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--claude-bg-hover)]">
                    {providers.length === 0 && (
                      <tr>
                        <td colSpan={8} className="px-4 py-8 text-center text-[var(--claude-text-secondary)]">
                          No providers yet. Click <span className="font-medium">+ Add provider</span> to configure your first AI endpoint (NVIDIA NIMS, Claude, or other).
                        </td>
                      </tr>
                    )}
                    {providers.map((p) => (
                      <tr key={p.id} className="align-top">
                        <td className="px-4 py-3 font-medium text-[var(--claude-text-primary)]">
                          {p.name}
                          {p.isDefault && (
                            <span className="ml-2 rounded-full bg-[var(--claude-clay-10)] px-2 py-0.5 text-[11px] font-medium text-[var(--claude-clay)] ring-1 ring-inset ring-[var(--claude-clay-20)]">
                              Default
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded bg-[var(--claude-bg-page)] px-1.5 py-0.5 font-mono text-[12px]">{p.type}</span>
                        </td>
                        <td className="px-4 py-3 font-mono text-[12px]">{p.modelName}</td>
                        <td className="px-4 py-3 font-mono text-[12px] text-[var(--claude-text-secondary)]">{p.baseUrl}</td>
                        <td className="px-4 py-3 font-mono text-[12px] text-[var(--claude-text-secondary)]">{p.apiKey}</td>
                        <td className="px-4 py-3">{p.priority}</td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => toggleActive(p)}
                            disabled={busy}
                            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset transition-colors ${
                              p.isActive
                                ? 'bg-emerald-100 text-emerald-800 ring-emerald-300 hover:bg-emerald-200'
                                : 'bg-stone-100 text-stone-600 ring-stone-300 hover:bg-stone-200'
                            }`}
                          >
                            {p.isActive ? 'Active' : 'Disabled'}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex justify-end gap-1.5">
                            <button
                              onClick={() => toggleDefault(p)}
                              disabled={busy}
                              className="rounded-md border border-[var(--claude-border)] px-2 py-1 text-[12px] hover:bg-[var(--claude-bg-hover)]"
                              title="Toggle default"
                            >
                              ★
                            </button>
                            <button
                              onClick={() => {
                                setEditing(p);
                                setShowForm(true);
                              }}
                              disabled={busy}
                              className="rounded-md border border-[var(--claude-border)] px-2 py-1 text-[12px] hover:bg-[var(--claude-bg-hover)]"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => deleteProvider(p.id)}
                              disabled={busy}
                              className="rounded-md border border-red-200 px-2 py-1 text-[12px] text-red-700 hover:bg-red-50"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {showForm && (
                <ProviderForm
                  initial={editing}
                  onClose={() => {
                    setShowForm(false);
                    setEditing(null);
                  }}
                  onSaved={async () => {
                    setShowForm(false);
                    setEditing(null);
                    await refresh();
                  }}
                />
              )}
            </section>
          )}

          {tab === 'users' && (
            <section className="mt-6">
              <h2 className="mb-4 text-[18px] font-semibold text-[var(--claude-text-primary)]">
                Registered users ({users.length})
              </h2>
              <div className="overflow-hidden rounded-xl border border-[var(--claude-border)] bg-[var(--claude-bg-surface-2)] shadow-sm">
                <table className="w-full text-[13px]">
                  <thead className="bg-[var(--claude-bg-surface)] text-left text-[12px] uppercase tracking-wider text-[var(--claude-text-tertiary)]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Email</th>
                      <th className="px-4 py-3 font-medium">Name</th>
                      <th className="px-4 py-3 font-medium">Role</th>
                      <th className="px-4 py-3 font-medium">Plan</th>
                      <th className="px-4 py-3 font-medium">Expires</th>
                      <th className="px-4 py-3 font-medium">Joined</th>
                      <th className="px-4 py-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--claude-bg-hover)]">
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="px-4 py-3 font-medium text-[var(--claude-text-primary)]">{u.email}</td>
                        <td className="px-4 py-3 text-[var(--claude-text-secondary)]">{u.name || '—'}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${
                              u.role === 'admin'
                                ? 'bg-amber-100 text-amber-900 ring-amber-300'
                                : 'bg-stone-100 text-stone-700 ring-stone-300'
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${planBadgeClass(u.plan)}`}>
                            {planLabel(u.plan)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-[12px] text-[var(--claude-text-secondary)]">
                          {u.planExpiresAt
                            ? new Date(u.planExpiresAt).toLocaleDateString()
                            : u.plan === 'max_lifetime'
                            ? 'Lifetime'
                            : '—'}
                        </td>
                        <td className="px-4 py-3 text-[12px] text-[var(--claude-text-secondary)]">
                          {new Date(u.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex justify-end gap-1.5">
                            <button
                              onClick={() => setUserPlan(u.id, 'max_lifetime', null)}
                              disabled={busy || u.role === 'admin'}
                              className="rounded-md border border-[var(--claude-border)] px-2 py-1 text-[12px] hover:bg-[var(--claude-bg-hover)] disabled:opacity-40"
                              title="Grant lifetime Max"
                            >
                              Grant Max
                            </button>
                            <button
                              onClick={() => setUserPlan(u.id, 'free', null)}
                              disabled={busy || u.role === 'admin'}
                              className="rounded-md border border-[var(--claude-border)] px-2 py-1 text-[12px] hover:bg-[var(--claude-bg-hover)] disabled:opacity-40"
                              title="Reset to free"
                            >
                              Reset
                            </button>
                            <button
                              onClick={() => deleteUser(u.id, u.email)}
                              disabled={busy || u.role === 'admin'}
                              className="rounded-md border border-red-200 px-2 py-1 text-[12px] text-red-700 hover:bg-red-50 disabled:opacity-40"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {tab === 'codes' && (
            <section className="mt-6">
              <h2 className="mb-4 text-[18px] font-semibold text-[var(--claude-text-primary)]">
                Redeem codes ({codes.length})
              </h2>
              <CreateCodeForm onSaved={refresh} />
              <div className="mt-4 overflow-hidden rounded-xl border border-[var(--claude-border)] bg-[var(--claude-bg-surface-2)] shadow-sm">
                <table className="w-full text-[13px]">
                  <thead className="bg-[var(--claude-bg-surface)] text-left text-[12px] uppercase tracking-wider text-[var(--claude-text-tertiary)]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Code</th>
                      <th className="px-4 py-3 font-medium">Plan</th>
                      <th className="px-4 py-3 font-medium">Duration</th>
                      <th className="px-4 py-3 font-medium">Uses</th>
                      <th className="px-4 py-3 font-medium">Created</th>
                      <th className="px-4 py-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--claude-bg-hover)]">
                    {codes.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-[var(--claude-text-secondary)]">
                          No codes yet. Create one above.
                        </td>
                      </tr>
                    )}
                    {codes.map((c) => (
                      <tr key={c.code}>
                        <td className="px-4 py-3 font-mono font-semibold text-[var(--claude-text-primary)]">{c.code}</td>
                        <td className="px-4 py-3">{planLabel(c.planType)}</td>
                        <td className="px-4 py-3 text-[12px] text-[var(--claude-text-secondary)]">
                          {c.durationDays == null ? 'Lifetime' : `${c.durationDays} days`}
                        </td>
                        <td className="px-4 py-3 text-[12px]">
                          {c.usedCount}
                          {c.maxUses !== -1 ? ` / ${c.maxUses}` : ' / ∞'}
                        </td>
                        <td className="px-4 py-3 text-[12px] text-[var(--claude-text-secondary)]">
                          {new Date(c.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => deleteCode(c.code)}
                            disabled={busy}
                            className="rounded-md border border-red-200 px-2 py-1 text-[12px] text-red-700 hover:bg-red-50"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

function ProviderForm({
  initial,
  onClose,
  onSaved,
}: {
  initial: Provider | null;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [type, setType] = useState(initial?.type ?? 'nvidia_nims');
  const [baseUrl, setBaseUrl] = useState(initial?.baseUrl ?? '');
  const [apiKey, setApiKey] = useState('');
  const [modelName, setModelName] = useState(initial?.modelName ?? '');
  const [priority, setPriority] = useState(initial?.priority ?? 100);
  const [isDefault, setIsDefault] = useState(initial?.isDefault ?? false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  function onTypeChange(t: string) {
    setType(t);
    if (!baseUrl) {
      const hint = PROVIDER_TYPES.find((p) => p.value === t)?.hint;
      if (hint && hint.startsWith('http')) setBaseUrl(hint);
    }
    if (!modelName) {
      if (t === 'nvidia_nims') setModelName('meta/llama-3.1-405b-instruct');
      else if (t === 'claude') setModelName('claude-3-5-sonnet-20241022');
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setSaving(true);
    try {
      const body: any = { name, type, baseUrl, modelName, priority, isDefault };
      if (apiKey) body.apiKey = apiKey;
      if (initial) {
        body.id = initial.id;
        await fetchJson('/api/admin/providers', { method: 'PATCH', body: JSON.stringify(body) });
      } else {
        if (!apiKey) {
          setErr('API key is required when creating a new provider');
          setSaving(false);
          return;
        }
        body.apiKey = apiKey;
        await fetchJson('/api/admin/providers', { method: 'POST', body: JSON.stringify(body) });
      }
      await onSaved();
    } catch (e: any) {
      setErr(e?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--claude-bg-overlay)] p-4">
      <div className="w-full max-w-lg rounded-2xl bg-[var(--claude-bg-surface-2)] p-6 shadow-xl">
        <h3 className="text-[18px] font-semibold text-[var(--claude-text-primary)]">
          {initial ? 'Edit provider' : 'Add new provider'}
        </h3>
        <form onSubmit={onSubmit} className="mt-4 space-y-4">
          <Field label="Display name">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. NVIDIA NIMS — Llama 3.1 405B"
              className={inputCls}
            />
          </Field>
          <Field label="Type">
            <select value={type} onChange={(e) => onTypeChange(e.target.value)} className={inputCls}>
              {PROVIDER_TYPES.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Base URL">
            <input
              required
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="https://integrate.api.nvidia.com/v1"
              className={inputCls}
            />
          </Field>
          <Field label="Model name">
            <input
              required
              value={modelName}
              onChange={(e) => setModelName(e.target.value)}
              placeholder="meta/llama-3.1-405b-instruct"
              className={inputCls}
            />
          </Field>
          <Field label={initial ? 'API key (leave blank to keep current)' : 'API key'}>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={initial ? '••••••••' : 'nvapi-xxxxxxx'}
              className={inputCls}
            />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Priority (lower = first)">
              <input
                type="number"
                value={priority}
                onChange={(e) => setPriority(Number(e.target.value))}
                className={inputCls}
              />
            </Field>
            <Field label="Default provider">
              <label className="flex h-[42px] items-center gap-2">
                <input
                  type="checkbox"
                  checked={isDefault}
                  onChange={(e) => setIsDefault(e.target.checked)}
                  className="h-4 w-4 accent-[var(--claude-clay)]"
                />
                <span className="text-[14px] text-[var(--claude-text-primary)]">Use as default</span>
              </label>
            </Field>
          </div>
          {err && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">
              {err}
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="claude-btn-ghost">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="claude-btn-primary">
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function CreateCodeForm({ onSaved }: { onSaved: () => void | Promise<void> }) {
  const [code, setCode] = useState('');
  const [planType, setPlanType] = useState('max_lifetime');
  const [durationDays, setDurationDays] = useState<string>('');
  const [maxUses, setMaxUses] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setSaving(true);
    try {
      await fetchJson('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({
          action: 'create_code',
          code: code.trim().toUpperCase(),
          planType,
          durationDays: durationDays === '' ? null : Number(durationDays),
          maxUses: maxUses === '' ? -1 : Number(maxUses),
        }),
      });
      setCode('');
      setDurationDays('');
      setMaxUses('');
      await onSaved();
    } catch (e: any) {
      setErr(e?.message || 'Failed');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-xl border border-[var(--claude-border)] bg-[var(--claude-bg-surface-2)] p-5 shadow-sm"
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
        <div>
          <label className="mb-1 block text-[12px] font-medium text-[var(--claude-text-secondary)]">Code</label>
          <input
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="MAXCLAUDE"
            className={`${inputCls} font-mono`}
          />
        </div>
        <div>
          <label className="mb-1 block text-[12px] font-medium text-[var(--claude-text-secondary)]">Plan</label>
          <select value={planType} onChange={(e) => setPlanType(e.target.value)} className={inputCls}>
            <option value="max_lifetime">Max (lifetime)</option>
            <option value="max">Max (limited days)</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[12px] font-medium text-[var(--claude-text-secondary)]">Days (blank=lifetime)</label>
          <input
            type="number"
            value={durationDays}
            onChange={(e) => setDurationDays(e.target.value)}
            placeholder="30"
            className={inputCls}
          />
        </div>
        <div>
          <label className="mb-1 block text-[12px] font-medium text-[var(--claude-text-secondary)]">Max uses (blank=∞)</label>
          <input
            type="number"
            value={maxUses}
            onChange={(e) => setMaxUses(e.target.value)}
            placeholder="∞"
            className={inputCls}
          />
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={saving}
            className="h-[42px] w-full rounded-md bg-[var(--claude-text-primary)] px-4 text-[13px] font-medium text-white hover:bg-black disabled:opacity-60"
          >
            {saving ? 'Creating…' : 'Create code'}
          </button>
        </div>
      </div>
      {err && (
        <div className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">
          {err}
        </div>
      )}
    </form>
  );
}

const inputCls =
  'w-full rounded-md border border-[var(--claude-border)] bg-[var(--claude-bg-surface-2)] px-3 py-2 text-[14px] text-[var(--claude-text-primary)] outline-none transition placeholder:text-[var(--claude-text-tertiary)] focus:border-[var(--claude-clay)] focus:ring-2 focus:ring-[var(--claude-clay-10)]';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1 block text-[12px] font-medium text-[var(--claude-text-secondary)]">{label}</label>
      {children}
    </div>
  );
}
