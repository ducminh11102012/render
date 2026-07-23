'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchJson } from '@/lib/client';

export function SignUpForm() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError('Passwords do not match');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    setSubmitting(true);
    try {
      await fetchJson('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      });
      router.push('/dashboard');
      router.refresh();
    } catch (err: any) {
      setError(err?.message || 'Unable to sign up. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="space-y-1.5">
        <label htmlFor="name" className="block text-[13px] font-medium text-[var(--claude-text-primary)]">
          Full name <span className="text-[var(--claude-text-tertiary)]">(optional)</span>
        </label>
        <input
          id="name"
          type="text"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          className="claude-input"
        />
      </div>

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
          autoComplete="new-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 6 characters"
          className="claude-input"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="confirm" className="block text-[13px] font-medium text-[var(--claude-text-primary)]">
          Confirm password
        </label>
        <input
          id="confirm"
          type={showPass ? 'text' : 'password'}
          autoComplete="new-password"
          required
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="Re-enter your password"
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
        {submitting ? 'Creating account…' : 'Create account'}
      </button>

      <p className="rounded-md bg-[var(--claude-bg-page)] px-3 py-2 text-center text-[12px] text-[var(--claude-text-secondary)]">
        After signing up you can redeem a plan code (e.g.{' '}
        <span className="font-mono font-semibold text-[var(--claude-text-primary)]">MAXCLAUDE</span>) to unlock Claude Max.
      </p>
    </form>
  );
}
