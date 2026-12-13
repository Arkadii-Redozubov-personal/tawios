import 'server-only';
import { NextResponse } from 'next/server';

export class HttpError extends Error {
  constructor(public status: number, public code: string) { super(code); }
}

export async function readJson(request: Request, maxBytes = 32 * 1024): Promise<unknown> {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
    throw new HttpError(415, 'JSON_REQUIRED');
  }
  if (Number(request.headers.get('content-length') || 0) > maxBytes) throw new HttpError(413, 'BODY_TOO_LARGE');
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError(400, 'INVALID_JSON');
  let bytes = 0;
  const chunks: Uint8Array[] = [];
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) { await reader.cancel(); throw new HttpError(413, 'BODY_TOO_LARGE'); }
      chunks.push(value);
    }
    const body = Buffer.concat(chunks).toString('utf8');
    try { return JSON.parse(body); } catch { throw new HttpError(400, 'INVALID_JSON'); }
  } finally { reader.releaseLock(); }
}

export function checkMutationOrigin(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin) return;
  const requestUrl = new URL(request.url);
  // Next.js can construct request.url with its internal listening hostname
  // (localhost), even when the browser actually requested 127.0.0.1 or a public
  // domain. Host identifies the requested authority; the URL retains the
  // protocol determined by the server. Do not trust X-Forwarded-Host here.
  const host = request.headers.get('host');
  let expectedOrigin = requestUrl.origin;
  if (host) {
    let external: URL;
    try { external = new URL(`${requestUrl.protocol}//${host}`); }
    catch { throw new HttpError(403, 'ORIGIN_NOT_ALLOWED'); }
    if (external.username || external.password || external.pathname !== '/' || external.search || external.hash) {
      throw new HttpError(403, 'ORIGIN_NOT_ALLOWED');
    }
    expectedOrigin = external.origin;
  }
  if (origin !== expectedOrigin) throw new HttpError(403, 'ORIGIN_NOT_ALLOWED');
}

export function apiError(error: unknown) {
  if (error instanceof HttpError) return NextResponse.json({ ok: false, error: error.code }, { status: error.status });
  console.error('Store API operation failed:', error instanceof Error ? error.name : 'UnknownError');
  return NextResponse.json({ ok: false, error: 'STORE_UNAVAILABLE' }, { status: 503 });
}
