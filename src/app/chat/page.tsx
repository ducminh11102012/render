import type { Metadata } from 'next';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { ChatClient } from './ChatClient';

export const metadata: Metadata = { title: 'Claude — Chat' };
export const dynamic = 'force-dynamic';

export default async function ChatPage() {
  const user = await getCurrentUser().catch(() => null);
  const providers = await db.provider.findMany({
    where: { isActive: true },
    orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
    select: { id: true, name: true, modelName: true, isDefault: true },
  });
  return (
    <ChatClient
      user={user ? { email: user.email, name: user.name, role: user.role } : null}
      providers={providers}
    />
  );
}
