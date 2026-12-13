import { NextResponse } from 'next/server';
import { requireUser, isAdminUid } from '@/server/firebase/auth';
import { apiError } from '@/server/http';

export async function GET(request: Request) {
  try {
    const user = await requireUser(request);
    return NextResponse.json({ uid: user.uid, email: user.email ?? null,
      isAdmin: Boolean(user.email_verified) && isAdminUid(user.uid) });
  } catch (error) { return apiError(error); }
}
