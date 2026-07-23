import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { AdminClient } from './AdminClient';

export const metadata: Metadata = { title: 'Admin Portal — Claude' };
export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/signin');
  if (user.role !== 'admin') redirect('/dashboard');

  const [providers, users, codes] = await Promise.all([
    db.provider.findMany({ orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }] }),
    db.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        plan: true,
        planExpiresAt: true,
        createdAt: true,
      },
    }),
    db.redeemCode.findMany({ orderBy: { createdAt: 'desc' } }),
  ]);

  const maskedProviders = providers.map((p) => ({
    ...p,
    apiKey: p.apiKey ? maskKey(p.apiKey) : '',
  }));

  return (
    <AdminClient
      admin={{
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        plan: user.plan,
        planExpiresAt: user.planExpiresAt?.toISOString() ?? null,
      }}
      providers={maskedProviders.map((p) => ({
        ...p,
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString(),
      }))}
      users={users.map((u) => ({
        ...u,
        planExpiresAt: u.planExpiresAt?.toISOString() ?? null,
        createdAt: u.createdAt.toISOString(),
      }))}
      codes={codes.map((c) => ({ ...c, createdAt: c.createdAt.toISOString() }))}
    />
  );
}

function maskKey(key: string): string {
  if (!key) return '';
  if (key.length <= 8) return '****';
  return key.slice(0, 4) + '••••' + key.slice(-4);
}
