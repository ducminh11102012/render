import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { DashboardClient } from './DashboardClient';

export const metadata: Metadata = { title: 'Dashboard — Claude' };
export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/signin');

  const providers = await db.provider.findMany({
    where: { isActive: true },
    orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
    select: { id: true, name: true, type: true, modelName: true, isDefault: true },
  });

  return (
    <DashboardClient
      user={{
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role as 'admin' | 'user',
        plan: user.plan,
        planExpiresAt: user.planExpiresAt?.toISOString() ?? null,
      }}
      providers={providers}
    />
  );
}
