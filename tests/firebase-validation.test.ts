import { afterEach, describe, expect, it, vi } from 'vitest';
import { StoreSnapshotSchema, InquirySchema } from '@/lib/store-validation';
import { CATALOG_SEED, STORE_SETTINGS_SEED } from '@/server/data/catalog-seed';
import { CURRENCIES_SEED } from '@/server/data/currencies-seed';
import { readJson, checkMutationOrigin } from '@/server/http';
import { isAdminUid } from '@/server/firebase/auth';
const store = () => structuredClone({ products: CATALOG_SEED, currencies: CURRENCIES_SEED,
  storeSettings: STORE_SETTINGS_SEED, revision: 0 });
afterEach(() => vi.unstubAllEnvs());
describe('Firebase mutation boundaries', () => {
  it('accepts the initial catalog and rejects duplicate slugs and modified settlement currency', () => {
    expect(StoreSnapshotSchema.safeParse(store()).success).toBe(true);
    const duplicate = store(); duplicate.products[1]!.slug = duplicate.products[0]!.slug;
    expect(StoreSnapshotSchema.safeParse(duplicate).success).toBe(false);
    const currency = store(); currency.currencies[0]!.rateFromPln = 2;
    expect(StoreSnapshotSchema.safeParse(currency).success).toBe(false);
  });
  it('rejects executable media and foreign settings URLs', () => {
    const media = store(); media.products[0]!.variants[0]!.images[0]!.url = 'https://attacker.example/file.svg';
    expect(StoreSnapshotSchema.safeParse(media).success).toBe(false);
    const settings = store(); settings.storeSettings.instagramUrl = 'javascript:alert(1)';
    expect(StoreSnapshotSchema.safeParse(settings).success).toBe(false);
  });
  it('validates inquiry type requirements, limits and unknown fields', () => {
    expect(InquirySchema.safeParse({ kind: 'workshop', locale: 'pl', email: 'a@example.com', preferredFormat: 'video' }).success).toBe(true);
    expect(InquirySchema.safeParse({ kind: 'contact', locale: 'pl', email: 'a@example.com' }).success).toBe(false);
    expect(InquirySchema.safeParse({ kind: 'consultation', locale: 'pl', name: 'Test', contact: '12345', message: 'x'.repeat(1001) }).success).toBe(false);
    expect(InquirySchema.safeParse({ kind: 'workshop', locale: 'pl', email: 'a@example.com', admin: true }).success).toBe(false);
  });
  it('fails closed with an empty UID list and matches exact UIDs only', () => {
    vi.stubEnv('FIREBASE_ADMIN_UIDS', ''); expect(isAdminUid('owner')).toBe(false);
    vi.stubEnv('FIREBASE_ADMIN_UIDS', ' owner, second ');
    expect(isAdminUid('owner')).toBe(true); expect(isAdminUid('own')).toBe(false);
    expect(isAdminUid('owner@example.com')).toBe(false);
  });
  it('enforces JSON type and actual streamed byte length', async () => {
    await expect(readJson(new Request('http://localhost/api', { method: 'POST', body: '{}' }))).rejects.toMatchObject({ status: 415 });
    const tooBig = new Request('http://localhost/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ value: 'x'.repeat(100) }) });
    await expect(readJson(tooBig, 20)).rejects.toMatchObject({ status: 413 });
    const malformed = new Request('http://localhost/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' });
    await expect(readJson(malformed)).rejects.toMatchObject({ status: 400 });
  });
  it('rejects cross-origin browser mutations', () => {
    expect(() => checkMutationOrigin(new Request('http://localhost/api', { headers: { Origin: 'https://attacker.example' } }))).toThrow();
    expect(() => checkMutationOrigin(new Request('http://localhost/api', { headers: { Origin: 'http://localhost' } }))).not.toThrow();
  });
  it('uses the actual Host when Next.js exposes its internal hostname in request.url', () => {
    const request = new Request('http://localhost:3000/api/v1/admin/store', {
      headers: { Host: '127.0.0.1:3000', Origin: 'http://127.0.0.1:3000' },
    });
    expect(() => checkMutationOrigin(request)).not.toThrow();
    expect(() => checkMutationOrigin(new Request(request, {
      headers: { Host: '127.0.0.1:3000', Origin: 'http://localhost:3000' },
    }))).toThrow();
  });
  it('rejects different ports, protocols, malformed hosts and spoofed forwarding headers', () => {
    const cases: Record<string, string>[] = [
      { Host: '127.0.0.1:3000', Origin: 'http://127.0.0.1:3001' },
      { Host: '127.0.0.1:3000', Origin: 'https://127.0.0.1:3000' },
      { Host: 'user:pass@127.0.0.1:3000', Origin: 'http://127.0.0.1:3000' },
      { Host: '127.0.0.1:3000/path', Origin: 'http://127.0.0.1:3000' },
      { Host: '127.0.0.1:3000', Origin: 'https://attacker.example', 'X-Forwarded-Host': 'attacker.example' },
    ];
    for (const headers of cases) expect(() => checkMutationOrigin(new Request('http://localhost:3000/api', { headers }))).toThrow();
    expect(() => checkMutationOrigin(new Request('https://internal.example/api', {
      headers: { Host: 'tawios.pl', Origin: 'https://tawios.pl' },
    }))).not.toThrow();
  });
});
