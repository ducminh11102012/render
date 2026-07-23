import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await requireAdmin();
    const users = await db.user.findMany({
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
    });
    const codes = await db.redeemCode.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ users, codes });
  } catch (e: any) {
    if (e?.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (e?.message === 'FORBIDDEN') return NextResponse.json({ error: 'Admin only' }, { status: 403 });
    console.error('[admin/users GET]', e);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    const body = await req.json().catch(() => null);
    const action = String(body?.action ?? '');

    if (action === 'create_code') {
      const code = String(body?.code ?? '').trim().toUpperCase();
      const planType = String(body?.planType ?? 'max');
      const durationDays = body?.durationDays == null ? null : Number(body.durationDays);
      const maxUses = Number(body?.maxUses ?? -1);
      if (!code) return NextResponse.json({ error: 'code required' }, { status: 400 });
      const exists = await db.redeemCode.findUnique({ where: { code } });
      if (exists) return NextResponse.json({ error: 'code already exists' }, { status: 409 });
      const created = await db.redeemCode.create({
        data: { code, planType, durationDays, maxUses },
      });
      return NextResponse.json({ ok: true, code: created });
    }

    if (action === 'set_user_plan') {
      const userId = String(body?.userId ?? '');
      const plan = String(body?.plan ?? 'free');
      const days = body?.days == null ? null : Number(body.days);
      const planExpiresAt =
        days == null ? null : new Date(Date.now() + days * 24 * 60 * 60 * 1000);
      const updated = await db.user.update({
        where: { id: userId },
        data: { plan, planExpiresAt },
      });
      return NextResponse.json({ ok: true, user: updated });
    }

    if (action === 'delete_code') {
      const code = String(body?.code ?? '');
      await db.redeemCode.delete({ where: { code } });
      return NextResponse.json({ ok: true });
    }

    if (action === 'delete_user') {
      const userId = String(body?.userId ?? '');
      // Prevent self-deletion
      const me = await requireAdmin();
      if (userId === me.id) {
        return NextResponse.json({ error: 'Cannot delete yourself' }, { status: 400 });
      }
      // Clean up related records first (FK constraints)
      await db.usedRedeemCode.deleteMany({ where: { userId } });
      await db.user.delete({ where: { id: userId } });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: 'unknown action' }, { status: 400 });
  } catch (e: any) {
    if (e?.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (e?.message === 'FORBIDDEN') return NextResponse.json({ error: 'Admin only' }, { status: 403 });
    console.error('[admin/users POST]', e);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
