import type { StoreSnapshot } from '@/lib/types';

// Validation and Firestore can return object keys in a different order. Only
// content changes (including the order of colors/photos) should mark an edit.
export function serializeStoreContent(value: Pick<StoreSnapshot, 'products' | 'currencies' | 'storeSettings' | 'configurator'>): string {
  return JSON.stringify(value, (_key, item) => {
    if (item && typeof item === 'object' && !Array.isArray(item)) {
      return Object.fromEntries(Object.entries(item).sort(([a], [b]) => a.localeCompare(b)));
    }
    return item;
  });
}
