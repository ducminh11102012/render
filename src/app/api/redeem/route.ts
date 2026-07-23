import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Please sign in first' }, { status: 401 });

    const body = await req.json().catch(() => null);
    const code = String(body?.code ?? '').trim().toUpperCase();
    if (!code) return NextResponse.json({ error: 'Please enter a code' }, { status: 400 });

    const redeem = await db.redeemCode.findUnique({ where: { code } });
    if (!redeem) return NextResponse.json({ error: 'Invalid code' }, { status: 404 });
    if (redeem.maxUses !== -1 && redeem.usedCount >= redeem.maxUses) {
      return NextResponse.json({ error: 'This code has reached its usage limit' }, { status: 410 });
    }

    // Already used by this user?
    const already = await db.usedRedeemCode.findUnique({
      where: { code_userId: { code, userId: user.id } },
    });
    if (already) {
      return NextResponse.json({ error: 'You have already redeemed this code' }, { status: 409 });
    }

    // Apply the plan
    const now = new Date();
    let planExpiresAt: Date | null = null;
    if (redeem.durationDays) {
      planExpiresAt = new Date(now.getTime() + redeem.durationDays * 24 * 60 * 60 * 1000);
    }

    await db.$transaction([
      db.usedRedeemCode.create({
        data: { code, userId: user.id },
      }),
      db.redeemCode.update({
        where: { code },
        data: { usedCount: { increment: 1 } },
      }),
      db.user.update({
        where: { id: user.id },
        data: { plan: redeem.planType, planExpiresAt },
      }),
    ]);

    const updated = await db.user.findUnique({ where: { id: user.id } });
    return NextResponse.json({
      ok: true,
      message:
        redeem.durationDays == null
          ? 'Lifetime plan activated! Enjoy Claude Max forever.'
          : `Plan activated for ${redeem.durationDays} days.`,
      user: updated && {
        id: updated.id,
        email: updated.email,
        name: updated.name,
        role: updated.role,
        plan: updated.plan,
        planExpiresAt: updated.planExpiresAt,
      },
    });
  } catch (e) {
    console.error('[redeem] error', e);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
