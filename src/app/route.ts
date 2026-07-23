import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';

/**
 * Root route handler.
 *
 * - Signed-in admin -> redirect to /admin
 * - Signed-in user  -> redirect to /dashboard
 * - Anonymous       -> redirect to /chat
 *
 * Builds the redirect URL from the request's own origin (handles localhost,
 * space-z.ai preview domain, and any production domain). We read the
 * forwarded host/proto headers first so it works behind the Caddy reverse
 * proxy that powers the space-z.ai preview.
 */
function getOrigin(req: NextRequest): string {
  const proto =
    req.headers.get('x-forwarded-proto') ||
    req.nextUrl.protocol.replace(':', '') ||
    'https';
  const host =
    req.headers.get('x-forwarded-host') ||
    req.headers.get('host') ||
    req.nextUrl.host;
  return `${proto}://${host}`;
}

export async function GET(req: NextRequest) {
  const origin = getOrigin(req);
  try {
    const user = await getCurrentUser();
    if (user?.role === 'admin') {
      return NextResponse.redirect(new URL('/admin', origin), { status: 303 });
    }
    if (user) {
      return NextResponse.redirect(new URL('/dashboard', origin), { status: 303 });
    }
  } catch {
    // ignore — treat as anonymous
  }
  return NextResponse.redirect(new URL('/chat', origin), { status: 303 });
}
