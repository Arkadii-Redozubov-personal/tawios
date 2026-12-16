import { loadEnvConfig } from '@next/env';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { mergeInstagramCatalog } from '../src/server/data/instagram-catalog';
import { StoreSnapshotSchema } from '../src/lib/store-validation';

async function main() {
  loadEnvConfig(process.cwd());
  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (projectId !== 'tawios' && !projectId?.startsWith('demo-')) throw new Error('Unexpected Firebase project');
  const emulator = process.env.FIRESTORE_EMULATOR_HOST;
  if (emulator && !projectId.startsWith('demo-')) throw new Error('Emulators require a demo-* project');
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON || (!emulator && process.env.GOOGLE_APPLICATION_CREDENTIALS
    ? readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, 'utf8') : undefined);
  const account = raw ? JSON.parse(raw) : undefined;
  if (!emulator && (!account || account.project_id !== projectId)) throw new Error('Matching service account required');
  const db = getFirestore(initializeApp({ projectId, ...(emulator ? {} : { credential: cert(account) }) }));
  try {
    const ref = db.doc('store/catalog');
    const document = await ref.get();
    if (!document.exists) throw new Error('Catalog is not initialized');
    const current = StoreSnapshotSchema.parse(document.data());
    const next = StoreSnapshotSchema.parse({ ...current, products: mergeInstagramCatalog(current.products) });
    const added = next.products.filter((product) => !current.products.some((old) => old.id === product.id));
    const addedPhotos = next.products.filter((product) => current.products.some((old) => old.id === product.id))
      .reduce((sum, product) => sum + product.variants.reduce((count, variant) => count + variant.images.length, 0)
        - current.products.find((old) => old.id === product.id)!.variants.reduce((count, variant) => count + variant.images.length, 0), 0);
    console.log(JSON.stringify({ projectId, revision: current.revision, addedModels: added.map((product) => product.slug), addedPhotos, totalModels: next.products.length }));
    if (isDeepStrictEqual(current, next)) { console.log('Already imported. No writes.'); return; }
    if (!process.argv.includes('--apply')) { console.log('Dry run. No writes. Use --apply to import.'); return; }
    mkdirSync('.secrets/catalog-backups', { recursive: true, mode: 0o700 });
    const backup = `.secrets/catalog-backups/before-instagram-${Date.now()}.json`;
    writeFileSync(backup, JSON.stringify(current, null, 2), { mode: 0o600, flag: 'wx' });
    await db.runTransaction(async (transaction) => {
      const latest = await transaction.get(ref);
      if (!latest.exists || !isDeepStrictEqual(StoreSnapshotSchema.parse(latest.data()), current)) throw new Error('Catalog changed during import; rerun to preserve owner changes');
      transaction.set(ref, { ...next, revision: current.revision + 1 });
    });
    const saved = StoreSnapshotSchema.parse((await ref.get()).data());
    if (!isDeepStrictEqual(saved, { ...next, revision: current.revision + 1 })) throw new Error('Import verification failed');
    console.log(`Imported and verified. Revision ${saved.revision}. Backup: ${backup}`);
  } finally { await db.terminate(); }
}
main().catch((error) => { console.error('Instagram import failed:', error.message); process.exitCode = 1; });
