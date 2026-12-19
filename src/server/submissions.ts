import 'server-only';
import { mergeAccessoryProducts } from '@/lib/accessory-products';
import { createHash, randomUUID } from 'node:crypto';
import { getStoreDb } from '@/server/firebase/admin';
import { HttpError } from '@/server/http';
import { StoreSnapshotSchema } from '@/lib/store-validation';
import { createDemoOrderSnapshot } from '@/server/services/order-service';
import type { CheckoutOrderInput } from '@/lib/validation';
import type { DemoOrder, StoreInquiry } from '@/lib/types';

// Netlify's trusted client-IP header; absent locally, all requests share a bucket.
// Daily documents avoid an unbounded in-memory limiter on serverless instances.
export async function limitSubmission(request: Request, scope: string) {
  const ip = request.headers.get('x-nf-client-connection-ip') || 'local';
  const day = new Date().toISOString().slice(0, 10);
  const key = createHash('sha256').update(`${scope}:${day}:${ip}`).digest('hex');
  const db = getStoreDb();
  await db.runTransaction(async (tx) => {
    const ref = db.doc(`submissionLimits/${day}-${key}`);
    const document = await tx.get(ref);
    const count = document.data()?.count ?? 0;
    if (count >= 30) throw new HttpError(429, 'TOO_MANY_REQUESTS');
    tx.set(ref, { count: count + 1, day });
  });
}

export async function saveOrderRequest(input: CheckoutOrderInput, idempotencyKey: string, ownerUid: string | null = null): Promise<DemoOrder> {
  if (input.orderMode !== 'request' && input.orderMode !== 'standard') throw new HttpError(400, 'ONLINE_PAYMENT_NOT_AVAILABLE');
  const db = getStoreDb();
  const fingerprint = createHash('sha256').update(JSON.stringify({ input, ownerUid })).digest('hex');
  const id = createHash('sha256').update(idempotencyKey).digest('hex');
  return db.runTransaction(async (tx) => {
    const ref = db.doc(`orders/${id}`);
    const existing = await tx.get(ref);
    if (existing.exists) {
      if (existing.data()?.fingerprint !== fingerprint) throw new HttpError(409, 'IDEMPOTENCY_CONFLICT');
      // Opaque per-checkout key is needed to retrieve this response.
      return existing.data()!.order as DemoOrder;
    }
    const store = await tx.get(db.doc('store/catalog'));
    if (!store.exists) throw new HttpError(503, 'STORE_NOT_INITIALIZED');
    const { products, currencies, configurator } = StoreSnapshotSchema.parse(store.data());
    // Never use a client-supplied exchange rate in the persisted request.
    const result = createDemoOrderSnapshot({ ...input, displayRateHint: undefined }, mergeAccessoryProducts(products), currencies, configurator);
    if (!result.ok) throw new HttpError(400, result.code);
    const order: DemoOrder = { ...result.order, id, orderNumber: `TW-${id.slice(0, 16).toUpperCase()}`,
      demoMode: false, paymentStatus: 'unpaid' };
    // JSON normalization omits optional undefined fields, unsupported by Firestore.
    tx.create(ref, JSON.parse(JSON.stringify({ order, fingerprint, ownerUid, createdAt: order.createdAt })));
    return order;
  });
}

export async function saveInquiry(input: Omit<StoreInquiry, 'id' | 'createdAt'>) {
  const inquiry = { ...input, id: randomUUID(), createdAt: new Date().toISOString() };
  await getStoreDb().doc(`inquiries/${inquiry.id}`).create(inquiry);
  return inquiry.id;
}
