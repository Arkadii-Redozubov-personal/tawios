import { expect, it } from 'vitest';
import { serializeStoreContent } from '@/lib/store-content';
import { getDemoSnapshot } from '@/server/store-repository';

it('does not report unsaved changes when the server reorders photo object keys', () => {
  const snapshot = structuredClone(getDemoSnapshot());
  const photo = snapshot.products[0]!.variants[0]!.images[0]!;
  photo.role = 'studio';
  const returned = structuredClone(snapshot);
  returned.products[0]!.variants[0]!.images[0] = Object.fromEntries(Object.entries(photo).reverse()) as typeof photo;
  const content = (store: typeof snapshot) => ({ products: store.products, currencies: store.currencies, storeSettings: store.storeSettings });
  expect(serializeStoreContent(content(returned)) === serializeStoreContent(content(snapshot))).toBe(true);
  returned.products[0]!.variants.reverse();
  expect(serializeStoreContent(content(returned))).not.toBe(serializeStoreContent(content(snapshot)));
  returned.products[0]!.variants.reverse();
  returned.products[0]!.basePricePln += 1;
  expect(serializeStoreContent(content(returned))).not.toBe(serializeStoreContent(content(snapshot)));
});
