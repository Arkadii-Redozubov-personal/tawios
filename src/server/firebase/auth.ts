import 'server-only';
import { getServerAuth, getStoreBackend } from './admin';
import { HttpError } from '@/server/http';

export function isAdminUid(uid: string): boolean {
  return (process.env.FIREBASE_ADMIN_UIDS || '').split(',').map((s) => s.trim()).filter(Boolean).includes(uid);
}

export async function requireUser(request: Request) {
  if (getStoreBackend() !== 'firebase') throw new HttpError(503, 'FIREBASE_NOT_ENABLED');
  const match = request.headers.get('authorization')?.match(/^Bearer (\S+)$/);
  if (!match) throw new HttpError(401, 'AUTH_REQUIRED');
  try { return await getServerAuth().verifyIdToken(match[1]!, true); }
  catch { throw new HttpError(401, 'INVALID_TOKEN'); }
}

export async function requireAdmin(request: Request) {
  const user = await requireUser(request);
  if (!isAdminUid(user.uid) || !user.email_verified) throw new HttpError(403, 'ADMIN_REQUIRED');
  return user;
}
