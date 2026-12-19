import 'server-only';
import { mergeAccessoryProducts } from '@/lib/accessory-products';
import { unstable_cache } from 'next/cache';
import { CATALOG_SEED, STORE_SETTINGS_SEED } from '@/server/data/catalog-seed';
import { CURRENCIES_SEED } from '@/server/data/currencies-seed';
import { getStoreBackend, getStoreDb } from '@/server/firebase/admin';
import { defaultConfigurator } from '@/lib/configurator';
import { serializeStoreContent } from '@/lib/store-content';
import { StoreSnapshotSchema } from '@/lib/store-validation';
import type { StoreSnapshot } from '@/lib/types';
import { HttpError } from '@/server/http';
import { migrateProductCatalog } from '@/lib/collections';
import { getPreviewCatalog, isCatalogPreviewEnabled } from '@/server/data/catalog-preview';

export const STORE_CACHE_TAG = 'tawios-store';
export function getDemoSnapshot(): StoreSnapshot {
  return { products: isCatalogPreviewEnabled() ? getPreviewCatalog() : CATALOG_SEED, currencies: CURRENCIES_SEED, storeSettings: STORE_SETTINGS_SEED, revision: 0 };
}
export async function readFirebaseStore(): Promise<StoreSnapshot> {
  const document = await getStoreDb().doc('store/catalog').get();
  if (!document.exists) throw new HttpError(503, 'STORE_NOT_INITIALIZED');
  const store = StoreSnapshotSchema.parse(document.data());
  return { ...store, products: mergeAccessoryProducts(store.products) };
}
const cachedFirebaseStore = unstable_cache(readFirebaseStore, ['tawios-store-v1'], {
  revalidate: 60, tags: [STORE_CACHE_TAG],
});
export async function getServerStore(): Promise<StoreSnapshot> {
  return getStoreBackend() === 'firebase' ? cachedFirebaseStore() : getDemoSnapshot();
}
export async function getPublicStore(): Promise<StoreSnapshot> {
  const store = await getServerStore();
  const products = isCatalogPreviewEnabled() ? getPreviewCatalog(store.products) : store.products;
  return { ...store, products: products.filter((p) => p.status === 'published')
    .map(migrateProductCatalog) };
}
export async function saveFirebaseStore(input: StoreSnapshot): Promise<StoreSnapshot> {
  const next = StoreSnapshotSchema.parse(input);
  if (next.products.some((product) => product.previewOnly)) throw new HttpError(400, 'PREVIEW_PRODUCTS_NOT_ALLOWED');
  const db = getStoreDb();
  const ref = db.doc('store/catalog');
  return db.runTransaction(async (transaction) => {
    const existing = await transaction.get(ref);
    if (!existing.exists) throw new HttpError(503, 'STORE_NOT_INITIALIZED');
    if (existing.data()?.revision !== next.revision) throw new HttpError(409, 'STORE_CHANGED_RELOAD');
    const previous = StoreSnapshotSchema.parse(existing.data());
    const before = previous.configurator ?? defaultConfigurator(previous.products);
    // A saved palette/template change must not silently alter a design already in a cart.
    const changed = next.configurator && serializeStoreContent({ ...next, configurator: { ...next.configurator, version: before.version } }) !==
      serializeStoreContent({ ...next, configurator: before });
    const saved = { ...next, ...(next.configurator ? { configurator: { ...next.configurator, version: before.version + (changed ? 1 : 0) } } : {}), revision: next.revision + 1 };
    transaction.set(ref, saved);
    return saved;
  });
}
