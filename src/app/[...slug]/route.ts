import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

const STATIC_ROOT = path.resolve(process.cwd(), '..', 'my-project', 'claude-static');
const ALT_ROOT = path.resolve(process.cwd(), 'claude-static');
const SPA_HTML_PATH = path.resolve(process.cwd(), 'public', 'index.html');

// Map file extensions to MIME types
const MIME_TYPES: Record<string, string> = {
  '.js': 'application/javascript',
  '.mjs': 'application/javascript',
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json',
};

async function resolveFile(urlPath: string): Promise<{ fullPath: string; stat: import('fs').Stats } | null> {
  // Strip leading slash and query string
  let cleanPath = urlPath.split('?')[0].replace(/^\/+/, '');

  // List of candidate base directories to try (in priority order)
  const candidates: string[] = [
    STATIC_ROOT,
    ALT_ROOT,
  ];

  // Also try under claude.ai/ subdirectory (Cloudflare's cdn-cgi paths are rooted at claude.ai)
  const subCandidates: string[] = ['', 'claude.ai/'];

  for (const base of candidates) {
    for (const sub of subCandidates) {
      const candidate = path.join(base, sub, cleanPath);
      // Prevent path traversal
      if (!candidate.startsWith(base)) continue;
      try {
        const stat = await fs.stat(candidate);
        if (stat.isFile()) {
          return { fullPath: candidate, stat };
        }
      } catch {
        // File doesn't exist, try next candidate
      }
    }
  }

  return null;
}

/**
 * Determine whether a request looks like a static asset (has a file extension
 * that we know about) vs. a client-side SPA route like /login or /chat/abc.
 *
 * SPA routes should be served the SPA HTML so the client-side router can take
 * over; genuine asset requests should 404 if the file isn't found.
 */
function isAssetRequest(urlPath: string): boolean {
  const cleanPath = urlPath.split('?')[0];
  const ext = path.extname(cleanPath).toLowerCase();
  return ext !== '' && (ext in MIME_TYPES || ext === '.map');
}

async function serveSpaHtml(): Promise<NextResponse> {
  try {
    const html = await fs.readFile(SPA_HTML_PATH, 'utf-8');
    return new NextResponse(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
      },
    });
  } catch {
    return new NextResponse('SPA HTML not found', { status: 500 });
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string[] }> }
) {
  const { slug } = await params;
  const urlPath = '/' + slug.join('/');

  // Never intercept API routes — they have their own handlers under /api/*.
  // Also skip our auth-gated pages so Next.js can route them to page.tsx
  // instead of serving the SPA HTML.
  if (urlPath === '/api' || urlPath.startsWith('/api/')) {
    return new NextResponse('Not Found', { status: 404 });
  }
  const APP_PAGES = ['/signin', '/signup', '/dashboard', '/admin', '/redeem'];
  if (APP_PAGES.includes(urlPath)) {
    return new NextResponse('Not Found', { status: 404 });
  }

  const result = await resolveFile(urlPath);
  if (!result) {
    // If this looks like a SPA route (no file extension), serve the SPA HTML
    // so the client-side router can handle the route.
    if (!isAssetRequest(urlPath)) {
      return await serveSpaHtml();
    }
    return new NextResponse('Not Found', { status: 404 });
  }

  const ext = path.extname(result.fullPath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  const data = await fs.readFile(result.fullPath);

  return new NextResponse(data, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Content-Length': String(data.length),
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Access-Control-Allow-Origin': '*',
    },
  });
}

export async function HEAD(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string[] }> }
) {
  const { slug } = await params;
  const urlPath = '/' + slug.join('/');

  if (urlPath === '/api' || urlPath.startsWith('/api/')) {
    return new NextResponse(null, { status: 404 });
  }
  const APP_PAGES = ['/signin', '/signup', '/dashboard', '/admin', '/redeem'];
  if (APP_PAGES.includes(urlPath)) {
    return new NextResponse(null, { status: 404 });
  }

  const result = await resolveFile(urlPath);
  if (!result) {
    if (!isAssetRequest(urlPath)) {
      return new NextResponse(null, {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-cache, no-store, must-revalidate',
        },
      });
    }
    return new NextResponse(null, { status: 404 });
  }

  const ext = path.extname(result.fullPath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  return new NextResponse(null, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Content-Length': String(result.stat.size),
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
