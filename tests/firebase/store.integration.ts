import { GET as managedListGet } from '@/app/api/v1/admin/orders/route';
import { GET as managedGet, PATCH as managedPatch } from '@/app/api/v1/admin/orders/[id]/route';
import { ACCESSORY_PRODUCTS } from '@/lib/accessory-products';
import { beforeAll, afterAll, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { initializeApp, deleteApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getServerAuth, getStoreDb } from '@/server/firebase/admin';
import { getDemoSnapshot, getPublicStore, readFirebaseStore } from '@/server/store-repository';
import { requireAdmin } from '@/server/firebase/auth';
import { GET as adminGet, PUT as adminPut } from '@/app/api/v1/admin/store/route';
import { POST as orderPost } from '@/app/api/v1/orders/route';
import { POST as inquiryPost } from '@/app/api/v1/inquiries/route';
import { POST as trackingPost } from '@/app/api/v1/orders/track/route';
import { GET as accountGet, PUT as accountPut } from '@/app/api/v1/account/route';
import { GET as submissionsGet, PATCH as submissionsPatch } from '@/app/api/v1/admin/submissions/route';
import { defaultConfigurator, initialConfiguration } from '@/lib/configurator';
import { randomUUID } from 'node:crypto';
import { POST as mediaSignPost } from '@/app/api/v1/admin/media/sign/route';

vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn, revalidatePath: vi.fn(), revalidateTag: vi.fn() }));
let rules: RulesTestEnvironment;
const client = initializeApp({ apiKey: 'demo-key', projectId: 'demo-tawios' }, 'integration');
let ownerToken: string;
let customerToken: string;
let savedOrder: { id: string; orderNumber: string; baseTotalPln: number };
const key = randomUUID();
const orderInput = { orderMode: 'request', locale: 'pl', displayCurrency: 'EUR', displayRateHint: 999,
  customer: { fullName: 'Test Customer', email: 'customer@example.com', phone: '+48123456789' },
  items: [{ productId: getDemoSnapshot().products[0]!.id, variantId: getDemoSnapshot().products[0]!.variants[0]!.id, quantity: 2 }] };
function request(path: string, method = 'GET', token?: string, data?: unknown, extra: Record<string, string> = {}) {
  return new Request(`http://localhost:3000/api/v1/${path}`, { method,
    headers: { Host: '127.0.0.1:3000', Origin: 'http://127.0.0.1:3000',
      ...(data ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...extra },
    ...(data ? { body: JSON.stringify(data) } : {}) });
}
beforeAll(async () => {
  if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST) throw new Error('Emulators required');
  vi.stubEnv('STORE_BACKEND', 'firebase'); vi.stubEnv('FIREBASE_PROJECT_ID', 'demo-tawios'); vi.stubEnv('FIREBASE_ADMIN_UIDS', 'owner');
  rules = await initializeTestEnvironment({ projectId: 'demo-tawios', firestore: {
    host: '127.0.0.1', port: 8080, rules: readFileSync('firestore.rules', 'utf8') } });
  await rules.clearFirestore();
  await getStoreDb().doc('store/catalog').create(getDemoSnapshot());
  const serverAuth = getServerAuth();
  await serverAuth.createUser({ uid: 'owner', email: 'owner@example.com', password: 'pass-test-123', emailVerified: true });
  await serverAuth.createUser({ uid: 'customer', email: 'customer@example.com', password: 'pass-test-123', emailVerified: true });
  const auth = getAuth(client); connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  ownerToken = await (await signInWithEmailAndPassword(auth, 'owner@example.com', 'pass-test-123')).user.getIdToken();
  customerToken = await (await signInWithEmailAndPassword(auth, 'customer@example.com', 'pass-test-123')).user.getIdToken();
});
afterAll(async () => { await rules?.cleanup(); await deleteApp(client); await getStoreDb().terminate(); vi.unstubAllEnvs(); });

describe('Firebase authorization and store persistence', () => {
  it('allows only the owner to sign photo uploads and rejects arbitrary signing parameters', async () => {
    expect((await mediaSignPost(request('admin/media/sign', 'POST', undefined, {}))).status).toBe(401);
    expect((await mediaSignPost(request('admin/media/sign', 'POST', customerToken, {}))).status).toBe(403);
    vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'test-cloud');
    vi.stubEnv('CLOUDINARY_API_KEY', 'test-key');
    vi.stubEnv('CLOUDINARY_API_SECRET', 'test-secret');
    const signed = await mediaSignPost(request('admin/media/sign', 'POST', ownerToken, {}));
    expect(signed.status).toBe(200);
    expect(await signed.json()).toMatchObject({ cloudName: 'test-cloud', params: { overwrite: false } });
    expect((await mediaSignPost(request('admin/media/sign', 'POST', ownerToken, { public_id: 'other/path' }))).status).toBe(400);
    expect((await mediaSignPost(request('admin/media/sign', 'POST', ownerToken, {}, { Origin: 'https://attacker.example' }))).status).toBe(403);
    vi.stubEnv('CLOUDINARY_CLOUD_NAME', '');
    expect((await mediaSignPost(request('admin/media/sign', 'POST', ownerToken, {}))).status).toBe(503);
  });
  it('denies browser reads and writes even for an authenticated owner', async () => {
    for (const context of [rules.unauthenticatedContext(), rules.authenticatedContext('customer'), rules.authenticatedContext('owner')]) {
      await assertFails(getDoc(doc(context.firestore(), 'store/catalog')));
      await assertFails(setDoc(doc(context.firestore(), 'orders/arbitrary'), { total: 1 }));
    }
  });
  it('requires a valid owner token on server routes', async () => {
    expect((await adminGet(request('admin/store'))).status).toBe(401);
    expect((await adminGet(request('admin/store', 'GET', 'bad-token'))).status).toBe(401);
    expect((await adminGet(request('admin/store', 'GET', customerToken))).status).toBe(403);
    expect((await adminGet(request('admin/store', 'GET', ownerToken))).status).toBe(200);
    await expect(requireAdmin(request('admin/store', 'GET', customerToken))).rejects.toMatchObject({ status: 403 });
  });
  it('saves catalog changes, rejects stale writes and invalid data', async () => {
    const store = getDemoSnapshot(); store.products = structuredClone(store.products);
    store.products[0]!.basePricePln = 777;
    const response = await adminPut(request('admin/store', 'PUT', ownerToken, store));
    expect(response.status).toBe(200); expect((await response.json()).store.revision).toBe(1);
    expect((await adminPut(request('admin/store', 'PUT', ownerToken, store))).status).toBe(409);
    expect((await adminPut(request('admin/store', 'PUT', ownerToken, { ...store, currencies: [] }))).status).toBe(400);
    expect((await adminPut(request('admin/store', 'PUT', ownerToken, store, { Origin: 'https://attacker.example' }))).status).toBe(403);
  });
  it('uses the current database price, persists once on retry, and disables fake payment', async () => {
    const req = () => request('orders', 'POST', customerToken, orderInput, { 'Idempotency-Key': key });
    const first = await orderPost(req()); expect(first.status).toBe(201);
    savedOrder = (await first.json()).order;
    expect(savedOrder.baseTotalPln).toBe(1554);
    const stored = await getStoreDb().doc(`orders/${savedOrder.id}`).get();
    expect(stored.data()?.ownerUid).toBe('customer');
    expect(stored.data()?.order).toMatchObject({ demoMode: false, paymentStatus: 'unpaid' });
    const second = await orderPost(req()); expect((await second.json()).order.id).toBe(savedOrder.id);
    expect((await getStoreDb().collection('orders').get()).size).toBe(1);
    const fakePayment = { ...orderInput, orderMode: 'online_demo', customer: { ...orderInput.customer,
      country: 'PL', city: 'Warsaw', postalCode: '00-000', address: 'Test street 1' } };
    expect((await orderPost(request('orders', 'POST', customerToken, fakePayment, { 'Idempotency-Key': randomUUID() }))).status).toBe(400);
  });
  it('requires an exact contact to look up an order and does not return private customer data', async () => {
    expect((await trackingPost(request('orders/track', 'POST', undefined, { number: savedOrder.orderNumber, contact: 'customer' }))).status).toBe(404);
    const response = await trackingPost(request('orders/track', 'POST', undefined, { number: savedOrder.orderNumber, contact: orderInput.customer.email }));
    expect(response.status).toBe(200); expect(await response.json()).not.toHaveProperty('customer');
  });
  it('persists inquiries and exposes submissions and status changes only to the owner', async () => {
    const response = await inquiryPost(request('inquiries', 'POST', undefined, { kind: 'workshop', locale: 'pl', email: 'hello@example.com', preferredFormat: 'video' }));
    expect(response.status).toBe(201);
    expect((await submissionsGet(request('admin/submissions', 'GET', customerToken))).status).toBe(403);
    const data = await (await submissionsGet(request('admin/submissions', 'GET', ownerToken))).json();
    expect(data.inquiries).toHaveLength(1); expect(data.orders).toHaveLength(1);
    expect((await submissionsPatch(request('admin/submissions', 'PATCH', customerToken, { id: savedOrder.id, status: 'demo_completed' }))).status).toBe(403);
    expect((await submissionsPatch(request('admin/submissions', 'PATCH', ownerToken, { id: savedOrder.id, status: 'demo_in_review' }))).status).toBe(200);
  });
  it('keeps customer profiles and order histories isolated', async () => {
    const profile = { fullName: 'Test', email: 'customer@example.com', phone: '', country: '', city: '', postalCode: '', address: '' };
    expect((await accountPut(request('account', 'PUT', customerToken, profile))).status).toBe(200);
    const customer = await (await accountGet(request('account', 'GET', customerToken))).json();
    expect(customer.profile).toEqual(profile); expect(customer.orders).toHaveLength(1);
    const owner = await (await accountGet(request('account', 'GET', ownerToken))).json();
    expect(owner.profile).toBeNull(); expect(owner.orders).toHaveLength(0);
  });
  it('persists color deletion, updates the storefront and refuses orders for a removed color', async () => {
    const snapshot = await readFirebaseStore();
    const product = snapshot.products[0]!;
    const removed = product.variants[0]!;
    product.variants = product.variants.slice(1);
    expect((await adminPut(request('admin/store', 'PUT', ownerToken, snapshot))).status).toBe(200);
    const storefront = await getPublicStore();
    expect(storefront.products[0]!.variants.some((variant) => variant.id === removed.id)).toBe(false);
    expect((await orderPost(request('orders', 'POST', customerToken, orderInput,
      { 'Idempotency-Key': randomUUID() }))).status).toBe(400);
    const current = await readFirebaseStore();
    current.products[0]!.variants = [];
    expect((await adminPut(request('admin/store', 'PUT', ownerToken, current))).status).toBe(400);
  });
  it('reads legacy catalogs and persists one primary collection, section and sale price', async () => {
    const snapshot = await readFirebaseStore();
    delete snapshot.products[0]!.collection;
    delete snapshot.products[0]!.catalogSection;
    snapshot.products[0]!.collections = ['everyday', 'elegant'];
    expect((await adminPut(request('admin/store', 'PUT', ownerToken, snapshot))).status).toBe(200);
    expect((await getPublicStore()).products[0]!.collections).toEqual(['elegant']);
    expect((await readFirebaseStore()).products[0]!.collections).toEqual(['everyday', 'elegant']);
    const assigned = await readFirebaseStore();
    Object.assign(assigned.products[0]!, { collection: 'trendy', collections: ['trendy'], catalogSection: 'shoulder-bags', previousPricePln: assigned.products[0]!.basePricePln + 200 });
    expect((await adminPut(request('admin/store', 'PUT', ownerToken, assigned))).status).toBe(200);
    const publicProduct = (await getPublicStore()).products[0]!;
    expect(publicProduct.collections).toEqual(['trendy']);
    expect(publicProduct.catalogSection).toBe('shoulder-bags');
    expect(publicProduct.previousPricePln).toBe(publicProduct.basePricePln + 200);
    const invalid = await readFirebaseStore();
    invalid.products[0]!.catalogSection = 'small-bags';
    expect((await adminPut(request('admin/store', 'PUT', ownerToken, invalid))).status).toBe(400);
    const reference = await readFirebaseStore();
    reference.products[0]!.previewOnly = true;
    expect((await adminPut(request('admin/store', 'PUT', ownerToken, reference))).status).toBe(400);
  });
  it('shows review additions over Firebase without changing the owner catalog or accepting reference orders', async () => {
    const before = await readFirebaseStore();
    vi.stubEnv('NEXT_PUBLIC_CATALOG_PREVIEW', 'true');
    try {
      const publicStore = await getPublicStore();
      const references = publicStore.products.filter((p) => p.previewOnly);
      expect(references).toHaveLength(3);
      expect(await readFirebaseStore()).toEqual(before);
      const admin = await adminGet(request('admin/store', 'GET', ownerToken));
      expect((await admin.json()).store).toEqual(before);
      const count = (await getStoreDb().collection('orders').count().get()).data().count;
      const reference = references[0]!;
      const response = await orderPost(request('orders', 'POST', undefined, {
        ...orderInput, items: [{ productId: reference.id, variantId: reference.variants[0]!.id, quantity: 1 }],
      }, { 'Idempotency-Key': randomUUID() }));
      expect(response.status).toBe(400);
      expect((await getStoreDb().collection('orders').count().get()).data().count).toBe(count);
      expect((await adminPut(request('admin/store', 'PUT', ownerToken, before))).status).toBe(200);
      expect((await readFirebaseStore()).products).toEqual(before.products);
    } finally { vi.stubEnv('NEXT_PUBLIC_CATALOG_PREVIEW', 'false'); }
  });
  it('persists standard guest delivery details and payment preference without charging, and handles retries', async () => {
    const store = await readFirebaseStore();
    const product = store.products[0]!;
    const variant = product.variants.find((item) => item.available)!;
    const input = { ...orderInput, orderMode: 'standard', paymentMethod: 'blik',
      customer: { ...orderInput.customer, country: 'Polska', city: 'Warszawa', postalCode: '00-001', address: 'Testowa 1' },
      items: [{ productId: product.id, variantId: variant.id, quantity: 1 }] };
    const checkoutKey = randomUUID();
    const req = () => request('orders', 'POST', undefined, input, { 'Idempotency-Key': checkoutKey });
    const response = await orderPost(req());
    expect(response.status).toBe(201);
    const { order } = await response.json();
    const stored = await getStoreDb().doc(`orders/${order.id}`).get();
    expect(stored.data()?.ownerUid).toBeNull();
    expect(stored.data()?.order).toMatchObject({ orderMode: 'standard', paymentMethod: 'blik',
      paymentStatus: 'unpaid', demoMode: false, customer: input.customer });
    expect(order.baseTotalPln).toBe(product.basePricePln);
    const retry = await orderPost(req());
    expect(retry.status).toBe(201);
    expect((await retry.json()).order.id).toBe(order.id);
  });
  it('persists configurator settings and full custom orders using current database surcharges', async () => {
    const store = await readFirebaseStore();
    store.configurator = defaultConfigurator(store.products);
    store.configurator.materials.find(m => m.id === 'woven')!.surchargePln = 47;
    store.configurator.extras.strap = 33;
    store.configurator.stepIcons = { material: '/images/configurator/material-cotton-v2.webp' };
    store.configurator.models[0]!.stepIcons = { color: '/images/configurator/material-velvet-v2.webp' };
    expect((await adminPut(request('admin/store', 'PUT', ownerToken, store))).status).toBe(200);
    const current = await readFirebaseStore();
    expect((await getPublicStore()).configurator?.extras.strap).toBe(33);
    expect((await getPublicStore()).configurator?.stepIcons?.material).toBe(store.configurator.stepIcons!.material);
    expect(current.configurator!.models[0]!.stepIcons?.color).toBe(store.configurator.models[0]!.stepIcons!.color);
    expect(current.configurator!.version).toBeGreaterThan(store.configurator.version);
    const model = current.configurator!.models.find(m => m.productId === 'prod-ring-backpack')!;
    const product = current.products.find(p => p.id === model.productId)!;
    const config = { ...initialConfiguration(current.configurator!, model, 'lux')!, materialId: 'woven',
      colors: { body: 'lime', handles: 'brown', bottom: 'olive', strap: 'navy' },
      pocket: true, handleLengthCm: 55, strapLengthCm: 120 };
    const expected = 310 + 47 + 25 + 25 + 33;
    const line = { productId: product.id, variantId: product.variants[0]!.id, quantity: 2, configuration: config, quotedUnitPricePln: expected };
    const input = { ...orderInput, items: [line] };
    const checkoutKey = randomUUID();
    const req = () => request('orders', 'POST', customerToken, input, { 'Idempotency-Key': checkoutKey });
    const response = await orderPost(req()); expect(response.status).toBe(201);
    const { order } = await response.json();
    expect(order.baseTotalPln).toBe(expected * 2);
    expect(order.items[0].configuredBag.selection).toEqual(config);
    expect(order.items[0].productName).toBe('Lux');
    expect(order.items[0].configuredBag.strapPricePln).toBe(33);
    const persisted = (await getStoreDb().doc(`orders/${order.id}`).get()).data()!.order;
    expect(persisted).toEqual(order);
    expect((await (await orderPost(req())).json()).order.id).toBe(order.id);
    const submissions = await (await submissionsGet(request('admin/submissions', 'GET', ownerToken))).json();
    expect(submissions.orders.find((item: { id: string }) => item.id === order.id).items[0].configuredBag.selection.colors).toEqual(config.colors);
    const changed = await readFirebaseStore(); changed.configurator!.extras.strap = 99;
    expect((await adminPut(request('admin/store', 'PUT', ownerToken, changed))).status).toBe(200);
    const reconfigured = { ...input, items: [{ ...line, configuration: { ...config, version: (await readFirebaseStore()).configurator!.version } }] };
    const rejected = await orderPost(request('orders', 'POST', customerToken, reconfigured, { 'Idempotency-Key': randomUUID() }));
    expect(rejected.status).toBe(400); expect((await rejected.json()).error).toBe('PRICE_CHANGED');
    expect((await getStoreDb().doc(`orders/${order.id}`).get()).data()!.order).toEqual(order);
    const disabled = await readFirebaseStore(); disabled.configurator!.colors.find(c => c.id === 'lime')!.enabled = false;
    expect((await adminPut(request('admin/store', 'PUT', ownerToken, disabled))).status).toBe(200);
    const unavailableInput = { ...input, items: [{ ...line, configuration: { ...config, version: (await readFirebaseStore()).configurator!.version } }] };
    const unavailable = await orderPost(request('orders', 'POST', customerToken, unavailableInput, { 'Idempotency-Key': randomUUID() }));
    expect(unavailable.status).toBe(400); expect((await unavailable.json()).error).toBe('INVALID_CONFIGURATION');
  });

  it('accepts bundled accessories from an older catalog and persists their own photos and authoritative prices', async () => {
    const ref = getStoreDb().doc('store/catalog');
    const original = (await ref.get()).data()!;
    await ref.update({ products: original.products.filter((p: { id: string }) => !ACCESSORY_PRODUCTS.some(a => a.id === p.id)) });
    try {
      expect((await readFirebaseStore()).products.filter(p => p.accessoryKind)).toHaveLength(3);
      const input = { ...orderInput, items: ACCESSORY_PRODUCTS.map(p => ({ productId: p.id, variantId: p.variants[0]!.id, quantity: 1, quotedUnitPricePln: p.basePricePln })) };
      const response = await orderPost(request('orders', 'POST', customerToken, input, { 'Idempotency-Key': randomUUID() }));
      expect(response.status).toBe(201);
      const { order } = await response.json();
      expect(order.baseTotalPln).toBe(154);
      expect(order.items.map((item: { imageUrl: string }) => item.imageUrl)).toEqual(ACCESSORY_PRODUCTS.map(p => p.variants[0]!.images[0]!.url));
      expect((await getStoreDb().doc(`orders/${order.id}`).get()).data()!.order).toEqual(order);
    } finally { await ref.set(original); }
  });

  it('protects managed-order endpoints and persists versioned shipment updates without changing item snapshots', async () => {
    const context = { params: Promise.resolve({ id: savedOrder.id }) };
    const endpoint = `admin/orders/${savedOrder.id}`;
    expect((await managedListGet(request('admin/orders'))).status).toBe(401);
    expect((await managedListGet(request('admin/orders', 'GET', customerToken))).status).toBe(403);
    expect((await managedGet(request(endpoint, 'GET', customerToken), context)).status).toBe(403);
    const list = await managedListGet(request('admin/orders?limit=1', 'GET', ownerToken));
    expect(list.status).toBe(200);
    expect((await list.json()).orders).toHaveLength(1);
    const response = await managedGet(request(endpoint, 'GET', ownerToken), context);
    expect(response.status).toBe(200);
    const original = await response.json();
    const edit = { revision: original.management.revision, status: 'demo_shipped', internalNote: 'Integration test note', carrier: 'InPost', trackingNumber: 'TEST-123456' };
    expect((await managedPatch(request(endpoint, 'PATCH', customerToken, edit), context)).status).toBe(403);
    const saved = await managedPatch(request(endpoint, 'PATCH', ownerToken, edit), context);
    expect(saved.status).toBe(200);
    const changed = await saved.json();
    expect(changed.management.revision).toBe(edit.revision + 1);
    expect(changed.management.history.at(-1)).toMatchObject({ actorUid: 'owner', to: 'demo_shipped' });
    expect(changed.order.items).toEqual(original.order.items);
    expect(changed.order.shipment).toEqual({ carrier: 'InPost', trackingNumber: 'TEST-123456' });
    expect((await managedPatch(request(endpoint, 'PATCH', ownerToken, edit), context)).status).toBe(409);
    const tracked = await trackingPost(request('orders/track', 'POST', undefined, { number: savedOrder.orderNumber, contact: orderInput.customer.email }));
    expect(tracked.status).toBe(200);
    const publicData = await tracked.json();
    expect(publicData.shipment).toEqual(changed.order.shipment);
    expect(publicData).not.toHaveProperty('management');
    expect(publicData).not.toHaveProperty('internalNote');
  });

});
