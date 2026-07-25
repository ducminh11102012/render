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
    <form onSubmit={onSubmit} className="space-y-6">
      {/* Full Name Input Section */}
      <div className="space-y-2">
        <label
          htmlFor="name"
          className="block text-[13px] font-medium text-[var(--claude-text-secondary)] tracking-tight"
          style={{ fontFamily: 'var(--claude-font-sans)' }}
        >
          Full name <span className="text-[var(--claude-text-tertiary)] font-normal">(optional)</span>
        </label>
        <input
          id="name"
          type="text"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter your full name..."
          className="w-full bg-[var(--claude-bg-surface-2)] border border-[var(--claude-border)] rounded-[var(--claude-radius-md)] px-4 py-3 text-[15px] text-[var(--claude-text-primary)] outline-none placeholder-[var(--claude-text-tertiary)] transition-all duration-[var(--claude-dur-fast)] focus:border-[var(--claude-clay)] focus:ring-4 focus:ring-[var(--claude-clay-soft)]"
          style={{ fontFamily: 'var(--claude-font-sans)' }}
        />
      </div>

      {/* Email Input Section */}
      <div className="space-y-2">
        <label
          htmlFor="email"
          className="block text-[13px] font-medium text-[var(--claude-text-secondary)] tracking-tight"
          style={{ fontFamily: 'var(--claude-font-sans)' }}
        >
          Email address
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email address..."
          className="w-full bg-[var(--claude-bg-surface-2)] border border-[var(--claude-border)] rounded-[var(--claude-radius-md)] px-4 py-3 text-[15px] text-[var(--claude-text-primary)] outline-none placeholder-[var(--claude-text-tertiary)] transition-all duration-[var(--claude-dur-fast)] focus:border-[var(--claude-clay)] focus:ring-4 focus:ring-[var(--claude-clay-soft)]"
          style={{ fontFamily: 'var(--claude-font-sans)' }}
        />
      </div>

      {/* Password Input Section */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label
            htmlFor="password"
            className="block text-[13px] font-medium text-[var(--claude-text-secondary)] tracking-tight"
            style={{ fontFamily: 'var(--claude-font-sans)' }}
          >
            Password
          </label>
          <button
            type="button"
            onClick={() => setShowPass((v) => !v)}
            className="text-[12px] font-medium text-[var(--claude-text-secondary)] hover:text-[var(--claude-text-primary)] transition-colors focus:outline-none"
            style={{ fontFamily: 'var(--claude-font-sans)' }}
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
          placeholder="Choose a secure password (min 6 chars)..."
          className="w-full bg-[var(--claude-bg-surface-2)] border border-[var(--claude-border)] rounded-[var(--claude-radius-md)] px-4 py-3 text-[15px] text-[var(--claude-text-primary)] outline-none placeholder-[var(--claude-text-tertiary)] transition-all duration-[var(--claude-dur-fast)] focus:border-[var(--claude-clay)] focus:ring-4 focus:ring-[var(--claude-clay-soft)]"
          style={{ fontFamily: 'var(--claude-font-sans)' }}
        />
      </div>

      {/* Confirm Password Input Section */}
      <div className="space-y-2">
        <label
          htmlFor="confirm"
          className="block text-[13px] font-medium text-[var(--claude-text-secondary)] tracking-tight"
          style={{ fontFamily: 'var(--claude-font-sans)' }}
        >
          Confirm password
        </label>
        <input
          id="confirm"
          type={showPass ? 'text' : 'password'}
          autoComplete="new-password"
          required
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="Re-enter your password..."
          className="w-full bg-[var(--claude-bg-surface-2)] border border-[var(--claude-border)] rounded-[var(--claude-radius-md)] px-4 py-3 text-[15px] text-[var(--claude-text-primary)] outline-none placeholder-[var(--claude-text-tertiary)] transition-all duration-[var(--claude-dur-fast)] focus:border-[var(--claude-clay)] focus:ring-4 focus:ring-[var(--claude-clay-soft)]"
          style={{ fontFamily: 'var(--claude-font-sans)' }}
        />
      </div>

      {/* Error messages if any */}
      {error && (
        <div className="rounded-[var(--claude-radius-md)] border border-red-200 bg-red-50/50 px-4 py-3 text-[13px] text-red-700 leading-normal font-sans">
          {error}
        </div>
      )}

      {/* Submit button */}
      <button
        type="submit"
        disabled={submitting}
        className="w-full bg-[var(--claude-clay)] hover:bg-[var(--claude-clay-hover)] active:bg-[var(--claude-clay-pressed)] text-white font-medium rounded-[var(--claude-radius-md)] py-3 text-[15px] cursor-pointer transition-colors duration-[var(--claude-dur-fast)] disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-4 focus:ring-[var(--claude-clay-soft)]"
        style={{ fontFamily: 'var(--claude-font-sans)' }}
      >
        {submitting ? 'Creating account…' : 'Create account'}
      </button>

      {/* Plan highlight/redemption card info at bottom */}
      <div className="pt-4 border-t border-[var(--claude-border)]">
        <div className="bg-[var(--claude-bg-page)] rounded-[var(--claude-radius-md)] border border-[var(--claude-border)] px-4 py-3 text-center text-[12px] text-[var(--claude-text-secondary)] leading-relaxed">
          After signing up you can redeem a plan code (e.g.{' '}
          <span className="font-mono font-semibold text-[var(--claude-text-primary)]">MAXCLAUDE</span>) to unlock Claude Max.
        </div>
      </div>
    </form>
  );
}
