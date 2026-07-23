import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await requireAdmin();
    const providers = await db.provider.findMany({ orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }] });
    // Mask API keys for display
    const masked = providers.map((p) => ({
      ...p,
      apiKey: p.apiKey ? maskKey(p.apiKey) : '',
    }));
    return NextResponse.json({ providers: masked });
  } catch (e: any) {
    if (e?.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (e?.message === 'FORBIDDEN') return NextResponse.json({ error: 'Admin only' }, { status: 403 });
    console.error('[admin/providers GET]', e);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    const body = await req.json().catch(() => null);
    const name = String(body?.name ?? '').trim();
    const type = String(body?.type ?? 'other');
    const baseUrl = String(body?.baseUrl ?? '').trim();
    const apiKey = String(body?.apiKey ?? '').trim();
    const modelName = String(body?.modelName ?? '').trim();
    const priority = Number(body?.priority ?? 100);
    const isDefault = Boolean(body?.isDefault ?? false);

    if (!name || !baseUrl || !modelName) {
      return NextResponse.json({ error: 'Name, baseUrl, and modelName are required' }, { status: 400 });
    }

    // If isDefault, unset others
    if (isDefault) {
      await db.provider.updateMany({ where: { isDefault: true }, data: { isDefault: false } });
    }

    const provider = await db.provider.create({
      data: { name, type, baseUrl, apiKey, modelName, priority, isDefault, isActive: true },
    });
    return NextResponse.json({ ok: true, provider: { ...provider, apiKey: maskKey(provider.apiKey) } });
  } catch (e: any) {
    if (e?.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (e?.message === 'FORBIDDEN') return NextResponse.json({ error: 'Admin only' }, { status: 403 });
    console.error('[admin/providers POST]', e);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await requireAdmin();
    const body = await req.json().catch(() => null);
    const id = String(body?.id ?? '');
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

    const data: any = {};
    for (const key of ['name', 'type', 'baseUrl', 'modelName', 'priority']) {
      if (body?.[key] !== undefined) data[key] = body[key];
    }
    if (typeof body?.isActive === 'boolean') data.isActive = body.isActive;
    if (typeof body?.isDefault === 'boolean') {
      data.isDefault = body.isDefault;
      if (body.isDefault) {
        await db.provider.updateMany({ where: { isDefault: true, NOT: { id } }, data: { isDefault: false } });
      }
    }
    // Only update apiKey if a non-empty string is provided
    if (typeof body?.apiKey === 'string' && body.apiKey.trim() !== '') {
      data.apiKey = body.apiKey.trim();
    }

    const updated = await db.provider.update({ where: { id }, data });
    return NextResponse.json({ ok: true, provider: { ...updated, apiKey: maskKey(updated.apiKey) } });
  } catch (e: any) {
    if (e?.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (e?.message === 'FORBIDDEN') return NextResponse.json({ error: 'Admin only' }, { status: 403 });
    console.error('[admin/providers PATCH]', e);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
    await db.provider.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    if (e?.message === 'UNAUTHORIZED') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (e?.message === 'FORBIDDEN') return NextResponse.json({ error: 'Admin only' }, { status: 403 });
    console.error('[admin/providers DELETE]', e);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

function maskKey(key: string): string {
  if (!key) return '';
  if (key.length <= 8) return '****';
  return key.slice(0, 4) + '••••' + key.slice(-4);
}
