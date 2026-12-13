import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/server/firebase/auth';
import { getStoreDb } from '@/server/firebase/admin';
import { apiError, checkMutationOrigin, HttpError, readJson } from '@/server/http';
import type { DemoOrder } from '@/lib/types';

const ProfileSchema = z.object({ fullName: z.string().trim().max(120),
  email: z.union([z.literal(''), z.string().trim().email().max(180)]), phone: z.string().trim().max(60),
  country: z.string().trim().max(80), city: z.string().trim().max(80),
  postalCode: z.string().trim().max(24), address: z.string().trim().max(200) }).strict();
const profileRef = (uid: string) => getStoreDb().doc(`profiles/${createHash('sha256').update(uid).digest('hex')}`);
export async function GET(request: Request) {
  try {
    const user = await requireUser(request);
    const [profile, orders] = await Promise.all([profileRef(user.uid).get(),
      getStoreDb().collection('orders').where('ownerUid', '==', user.uid).limit(100).get()]);
    const history = orders.docs.map((d) => d.data().order as DemoOrder).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return NextResponse.json({ profile: profile.exists ? profile.data() : null, orders: history });
  } catch (error) { return apiError(error); }
}
export async function PUT(request: Request) {
  try {
    checkMutationOrigin(request);
    const user = await requireUser(request);
    const parsed = ProfileSchema.safeParse(await readJson(request, 4096));
    if (!parsed.success) throw new HttpError(400, 'VALIDATION_ERROR');
    await profileRef(user.uid).set(parsed.data);
    return NextResponse.json({ ok: true, profile: parsed.data });
  } catch (error) { return apiError(error); }
}
