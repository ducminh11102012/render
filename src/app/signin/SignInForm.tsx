'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchJson } from '@/lib/client';

export function SignInForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetchJson<{ redirect?: string }>('/api/auth/signin', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      const target = res.redirect || '/dashboard';
      router.push(target);
      router.refresh();
    } catch (err: any) {
      setError(err?.message || 'Unable to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="space-y-1.5">
        <label htmlFor="email" className="block text-[13px] font-medium text-[var(--claude-text-primary)]">
          Email
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="claude-input"
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor="password" className="block text-[13px] font-medium text-[var(--claude-text-primary)]">
            Password
          </label>
          <button
            type="button"
            onClick={() => setShowPass((v) => !v)}
            className="text-[12px] font-medium text-[var(--claude-text-secondary)] hover:text-[var(--claude-text-primary)] transition-colors"
          >
            {showPass ? 'Hide' : 'Show'}
          </button>
        </div>
        <input
          id="password"
          type={showPass ? 'text' : 'password'}
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          className="claude-input"
        />
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="claude-btn-primary w-full py-2.5 text-[15px]"
      >
        {submitting ? 'Signing in…' : 'Continue'}
      </button>

      <p className="text-center text-[12px] text-[var(--claude-text-tertiary)]">
        Use the email and password set up by your administrator.
      </p>
    </form>
  );
}
