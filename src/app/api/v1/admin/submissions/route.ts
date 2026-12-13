import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/server/firebase/auth';
import { getStoreDb } from '@/server/firebase/admin';
import { apiError, checkMutationOrigin, HttpError, readJson } from '@/server/http';

export async function GET(request: Request) {
  try {
    await requireAdmin(request);
    const db = getStoreDb();
    const [orders, inquiries] = await Promise.all([
      db.collection('orders').orderBy('createdAt', 'desc').limit(100).get(),
      db.collection('inquiries').orderBy('createdAt', 'desc').limit(100).get(),
    ]);
    return NextResponse.json({ orders: orders.docs.map((d) => d.data().order), inquiries: inquiries.docs.map((d) => d.data()) });
  } catch (error) { return apiError(error); }
}
const StatusSchema = z.object({ id: z.string().regex(/^[a-f0-9]{64}$/),
  status: z.enum(['demo_new', 'demo_in_review', 'demo_in_progress', 'demo_completed']) }).strict();
export async function PATCH(request: Request) {
  try {
    checkMutationOrigin(request);
    await requireAdmin(request);
    const parsed = StatusSchema.safeParse(await readJson(request, 2048));
    if (!parsed.success) throw new HttpError(400, 'VALIDATION_ERROR');
    const ref = getStoreDb().doc(`orders/${parsed.data.id}`);
    await getStoreDb().runTransaction(async (tx) => {
      if (!(await tx.get(ref)).exists) throw new HttpError(404, 'ORDER_NOT_FOUND');
      tx.update(ref, { 'order.fulfillmentStatus': parsed.data.status });
    });
    return NextResponse.json({ ok: true });
  } catch (error) { return apiError(error); }
}
