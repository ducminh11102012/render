import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { ClaudeLogo } from '@/components/ClaudeLogo';
import { SignUpForm } from './SignUpForm';

export const metadata: Metadata = {
  title: 'Sign up — Claude',
  description: 'Create a new Claude account',
};

export const dynamic = 'force-dynamic';

export default async function SignUpPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect(user.role === 'admin' ? '/admin' : '/dashboard');
  }
  return (
    <main className="claude-app flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-[460px]">
        <div className="mb-8 flex flex-col items-center text-center">
          <ClaudeLogo size={48} className="mb-5" />
          <h1
            className="text-[28px] font-normal tracking-tight text-[var(--claude-text-primary)]"
            style={{ fontFamily: 'var(--claude-font-sans)' }}
          >
            Create your account
          </h1>
          <p className="mt-2 text-[15px] text-[var(--claude-text-secondary)]">
            Sign up to start using Claude
          </p>
        </div>

        <div className="claude-card p-7">
          <SignUpForm />
        </div>

        <p className="mt-6 text-center text-[14px] text-[var(--claude-text-secondary)]">
          Already have an account?{' '}
          <a
            href="/signin"
            className="font-medium text-[var(--claude-clay)] underline decoration-[var(--claude-clay)] decoration-2 underline-offset-4 hover:text-[var(--claude-clay-hover)]"
          >
            Sign in
          </a>
        </p>

        <p className="mt-8 text-center text-[12px] text-[var(--claude-text-tertiary)]">
          By creating an account you agree to our Terms of Service and acknowledge our Privacy Policy.
        </p>
      </div>
    </main>
  );
}
