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
    <form onSubmit={onSubmit} className="space-y-6">
      {/* Email Address Section */}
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

      {/* Password Section */}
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
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password..."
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

      {/* Submit Button */}
      <button
        type="submit"
        disabled={submitting}
        className="w-full bg-[var(--claude-clay)] hover:bg-[var(--claude-clay-hover)] active:bg-[var(--claude-clay-pressed)] text-white font-medium rounded-[var(--claude-radius-md)] py-3 text-[15px] cursor-pointer transition-colors duration-[var(--claude-dur-fast)] disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-4 focus:ring-[var(--claude-clay-soft)]"
        style={{ fontFamily: 'var(--claude-font-sans)' }}
      >
        {submitting ? 'Signing in…' : 'Continue'}
      </button>

      {/* Admin setups / Info section */}
      <div className="pt-2 border-t border-[var(--claude-border)]">
        <p className="text-center text-[12px] text-[var(--claude-text-tertiary)] leading-relaxed">
          Use the credentials set up by your system administrator.
        </p>
      </div>
    </form>
  );
}
