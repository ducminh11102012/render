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
    <main className="claude-app flex min-h-screen flex-col items-center justify-center px-4 py-12 bg-[var(--claude-bg-page)]">
      <div className="w-full max-w-[460px] flex flex-col items-center">
        {/* Genuine Claude 11-spoke logo in container */}
        <div className="mb-6 flex justify-center">
          <ClaudeLogo size={48} container={true} />
        </div>

        <div className="w-full text-center mb-8">
          <h1
            className="text-[30px] font-normal tracking-tight text-[var(--claude-text-primary)] leading-tight"
            style={{ fontFamily: 'var(--claude-font-sans)' }}
          >
            Create your account
          </h1>
          <p className="mt-2 text-[15px] text-[var(--claude-text-secondary)]">
            Sign up to start using Claude
          </p>
        </div>

        {/* Minimalist elevated authentic Claude card container */}
        <div className="w-full bg-[var(--claude-bg-surface-2)] border border-[var(--claude-border)] rounded-[var(--claude-radius-lg)] p-8 shadow-[var(--claude-shadow-md)]">
          <SignUpForm />
        </div>

        <div className="mt-6 text-center text-[14px] text-[var(--claude-text-secondary)]">
          Already have an account?{' '}
          <a
            href="/signin"
            className="font-medium text-[var(--claude-clay)] hover:text-[var(--claude-clay-hover)] underline underline-offset-4 transition-colors"
          >
            Sign in
          </a>
        </div>

        <div className="mt-12 text-center text-[12px] text-[var(--claude-text-tertiary)] max-w-[340px] leading-relaxed">
          By continuing you agree to our <span className="underline cursor-pointer">Terms of Service</span> and acknowledge our <span className="underline cursor-pointer">Privacy Policy</span>.
        </div>
      </div>
    </main>
  );
}
