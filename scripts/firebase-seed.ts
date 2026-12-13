import { loadEnvConfig } from '@next/env';
import { readFileSync } from 'node:fs';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { CATALOG_SEED, STORE_SETTINGS_SEED } from '../src/server/data/catalog-seed';
import { CURRENCIES_SEED } from '../src/server/data/currencies-seed';
import { StoreSnapshotSchema } from '../src/lib/store-validation';

async function main() {
loadEnvConfig(process.cwd());
const store = StoreSnapshotSchema.parse({ products: CATALOG_SEED, currencies: CURRENCIES_SEED,
  storeSettings: STORE_SETTINGS_SEED, revision: 0 });
if (process.argv.includes('--dry-run')) {
  console.log(`Validated: ${store.products.length} products, ${store.currencies.length} currencies. No writes.`);
} else {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId) throw new Error('FIREBASE_PROJECT_ID is required');
  const emulator = process.env.FIRESTORE_EMULATOR_HOST;
  if (emulator && !projectId.startsWith('demo-')) throw new Error('Use a demo-* project for emulators');
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON || (!emulator && process.env.GOOGLE_APPLICATION_CREDENTIALS
    ? readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, 'utf8') : undefined);
  const account = raw ? JSON.parse(raw) : undefined;
  if (!emulator && (!account || account.project_id !== projectId)) throw new Error('Matching service account is required');
  const app = initializeApp({ projectId, ...(emulator ? {} : { credential: cert(account) }) });
  const db = getFirestore(app);
  try {
    const ref = db.doc('store/catalog');
    const existing = await ref.get();
    if (existing.exists) {
      const current = StoreSnapshotSchema.parse(existing.data());
      console.log(`Connected to ${projectId}. Catalog already exists: ${current.products.length} products; no changes made.`);
    } else if (process.argv.includes('--check')) {
      console.log(`Connected to ${projectId}. Catalog not initialized. Run npm run firebase:seed.`);
    } else {
      await ref.create(store); // Create-only: never overwrite the owner's catalog.
      console.log(`Created initial catalog in ${projectId}: ${store.products.length} products.`);
    }
  } finally { await db.terminate(); }
}

}
main().catch((error) => { console.error("Firebase setup failed:", error.code || error.name); process.exitCode = 1; });
