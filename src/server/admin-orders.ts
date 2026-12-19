import 'server-only';
import { FieldPath } from 'firebase-admin/firestore';
import { z } from 'zod';
import { getStoreDb } from '@/server/firebase/admin';
import { HttpError } from '@/server/http';
import { ORDER_STATUSES } from '@/lib/order-status';
import { ACTIVE_ORDER_STATUSES, orderMatches, type ManagedOrder, type OrderManagement } from '@/lib/admin-orders';
import type { DemoOrder } from '@/lib/types';

export const OrderIdSchema = z.string().regex(/^[a-f0-9]{64}$/);
const cursorSchema = z.object({ at: z.string().datetime(), id: OrderIdSchema }).strict();
export const OrderListSchema = z.object({ q: z.string().trim().max(120).default(''),
  status: z.enum(['all', ...ORDER_STATUSES]).default('all'),
  cursor: z.string().max(512).optional(), limit: z.coerce.number().int().min(1).max(50).default(25) }).strict();
export const OrderEditSchema = z.object({ revision: z.number().int().nonnegative(), status: z.enum(ORDER_STATUSES),
  internalNote: z.string().trim().max(4000), carrier: z.string().trim().max(100),
  trackingNumber: z.string().trim().max(120) }).strict().refine((value) => !!value.carrier === !!value.trackingNumber,
  'Carrier and tracking number must be provided together');

function management(data: Record<string, unknown>, order: DemoOrder): OrderManagement {
  const saved = data.management as Partial<OrderManagement> | undefined;
  return { revision: saved?.revision ?? 0, internalNote: saved?.internalNote ?? '',
    carrier: saved?.carrier ?? order.shipment?.carrier ?? '', trackingNumber: saved?.trackingNumber ?? order.shipment?.trackingNumber ?? '',
    history: saved?.history ?? [], ...(saved?.updatedAt ? { updatedAt: saved.updatedAt } : {}) };
}
function record(data: Record<string, unknown>): ManagedOrder {
  const order = data.order as DemoOrder;
  return { order, management: management(data, order) };
}
export async function readManagedOrder(id: string) {
  const doc = await getStoreDb().doc(`orders/${id}`).get();
  if (!doc.exists) throw new HttpError(404, 'ORDER_NOT_FOUND');
  return record(doc.data()!);
}
export async function listManagedOrders(input: z.infer<typeof OrderListSchema>) {
  const db = getStoreDb();
  let anchor: z.infer<typeof cursorSchema> | undefined;
  if (input.cursor) {
    try { anchor = cursorSchema.parse(JSON.parse(Buffer.from(input.cursor, 'base64url').toString('utf8'))); }
    catch { throw new HttpError(400, 'INVALID_CURSOR'); }
  }
  const orders: DemoOrder[] = [];
  let scanned = 0;
  let more = true;
  // Bounded scans need only Firestore's default index. Search covers older
  // orders through the returned cursor, without truncating to the latest 100.
  while (orders.length < input.limit && scanned < 250 && more) {
    const batchSize = Math.min(input.q || input.status !== 'all' ? 100 : input.limit + 1, 250 - scanned);
    let query = db.collection('orders').orderBy('createdAt', 'desc').orderBy(FieldPath.documentId(), 'desc').limit(batchSize);
    if (anchor) query = query.startAfter(anchor.at, anchor.id);
    const batch = await query.get();
    if (batch.empty) { more = false; break; }
    for (const doc of batch.docs) {
      anchor = { at: doc.get('createdAt'), id: doc.id };
      scanned++;
      const order = doc.get('order') as DemoOrder;
      if (orderMatches(order, input.q, input.status)) orders.push(order);
      if (orders.length === input.limit) break;
    }
    more = orders.length === input.limit || batch.size === batchSize;
  }
  const nextCursor = more && anchor ? Buffer.from(JSON.stringify(anchor)).toString('base64url') : null;
  const stats = input.cursor ? undefined : await Promise.all([
    db.collection('orders').count().get(),
    db.collection('orders').where('order.fulfillmentStatus', '==', 'demo_new').count().get(),
    db.collection('orders').where('order.fulfillmentStatus', 'in', [...ACTIVE_ORDER_STATUSES]).count().get(),
    db.collection('orders').where('order.fulfillmentStatus', '==', 'demo_completed').count().get(),
  ]).then(([total, fresh, active, completed]) => ({ total: total.data().count, new: fresh.data().count,
    active: active.data().count, completed: completed.data().count }));
  return { orders, nextCursor, ...(stats ? { stats } : {}) };
}
export async function editManagedOrder(id: string, input: z.infer<typeof OrderEditSchema>, actorUid: string) {
  const db = getStoreDb();
  return db.runTransaction(async (tx) => {
    const ref = db.doc(`orders/${id}`);
    const doc = await tx.get(ref);
    if (!doc.exists) throw new HttpError(404, 'ORDER_NOT_FOUND');
    const current = record(doc.data()!);
    if (current.management.revision !== input.revision) throw new HttpError(409, 'ORDER_CHANGED');
    const at = new Date().toISOString();
    const next: ManagedOrder = { order: { ...current.order, fulfillmentStatus: input.status }, management: {
      revision: input.revision + 1, internalNote: input.internalNote, carrier: input.carrier,
      trackingNumber: input.trackingNumber, updatedAt: at,
      history: [...current.management.history, { at, actorUid, from: current.order.fulfillmentStatus, to: input.status }].slice(-50),
    } };
    if (input.carrier && input.trackingNumber) next.order.shipment = { carrier: input.carrier, trackingNumber: input.trackingNumber };
    else delete next.order.shipment;
    tx.update(ref, next);
    return next;
  });
}
