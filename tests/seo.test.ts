import { afterEach, describe, expect, it, vi } from 'vitest';
import { absoluteUrl, getSiteUrl, localizedAlternates, pageMetadata,
  productStructuredData, serializeJsonLd } from '@/lib/seo';
import sitemap from '@/app/sitemap';
import robots from '@/app/robots';
import { CATALOG_SEED } from '@/server/data/catalog-seed';
import { getProductBySlug, getPublishedProducts } from '@/server/services/catalog-service';
import { LOCALES } from '@/i18n/config';

afterEach(() => vi.unstubAllEnvs());

describe('Multilingual SEO and demo indexing policy', () => {
  it('uses the planned domain and supports a configured origin', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '');
    expect(getSiteUrl().origin).toBe('https://tawios.pl');
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://shop.example.org/');
    expect(absoluteUrl('/pl/shop')).toBe('https://shop.example.org/pl/shop');
  });

  it.each(['https://tawios.pl/shop', 'https://user:pass@tawios.pl',
    'https://tawios.pl?demo=1', 'https://tawios.pl#home', 'file:///tmp/site'])
  ('rejects a malformed canonical origin: %s', (origin) => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', origin);
    expect(getSiteUrl).toThrow();
  });

  it.each(LOCALES)('keeps canonical, social copy and language alternates aligned for %s', (locale) => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://tawios.pl');
    vi.stubEnv('SITE_INDEXABLE', 'true');
    const meta = pageMetadata({ locale, path: '/shop', title: 'Catalog — TAWIOS', description: 'Textile bags' });
    expect(meta.alternates?.canonical).toBe(`https://tawios.pl/${locale}/shop`);
    expect(meta.alternates?.languages).toEqual({
      uk: 'https://tawios.pl/uk/shop', en: 'https://tawios.pl/en/shop',
      pl: 'https://tawios.pl/pl/shop', de: 'https://tawios.pl/de/shop',
      'x-default': 'https://tawios.pl/uk/shop',
    });
    expect(meta.openGraph).toMatchObject({ title: meta.title, description: meta.description,
      url: meta.alternates?.canonical, locale: expect.stringMatching(/^[a-z]{2}_[A-Z]{2}$/) });
    expect(meta.twitter).toMatchObject({ card: 'summary_large_image', title: meta.title });
    expect(meta.robots).toMatchObject({ index: true, follow: true });
  });

  it('keeps preview pages out of search until explicit launch', async () => {
    vi.stubEnv('SITE_INDEXABLE', '');
    expect(pageMetadata({ locale: 'pl', title: 'TAWIOS', description: 'Bags' }).robots)
      .toMatchObject({ index: false });
    expect(await sitemap()).toEqual([]);
    // Do not block HTML crawling: bots must be able to read noindex.
    expect(robots()).toEqual({ rules: { userAgent: '*', allow: '/', disallow: '/api/' } });
  });

  it('keeps utility pages noindex even when the public site is launched', () => {
    vi.stubEnv('SITE_INDEXABLE', 'true');
    const meta = pageMetadata({ locale: 'en', path: '/checkout', title: 'Checkout',
      description: 'Checkout', noIndex: true });
    expect(meta.robots).toMatchObject({ index: false });
    expect(meta.alternates?.canonical).toBe(absoluteUrl('/en/checkout'));
  });

  it('includes only public pages, reciprocal translations and absolute product images in the sitemap', async () => {
    vi.stubEnv('SITE_INDEXABLE', 'true');
    const entries = await sitemap();
    expect(entries).toHaveLength(LOCALES.length * (7 + getPublishedProducts().length));
    expect(new Set(entries.map((e) => e.url)).size).toBe(entries.length);
    for (const entry of entries) {
      expect(entry.url).not.toMatch(/\/(admin|cart|order|checkout|account|wishlist|track-order|legal)(\/|$)/);
      const path = new URL(entry.url).pathname.replace(/^\/(uk|en|pl|de)/, '');
      expect(entry.alternates?.languages).toEqual(localizedAlternates(path));
      expect(entry.lastModified).toBeUndefined();
      for (const image of entry.images ?? []) expect(image).toMatch(/^https?:\/\//);
    }
    expect(robots().sitemap).toBe(absoluteUrl('/sitemap.xml'));
  });

  it('does not advertise any seeded demo price or invented stock as a real offer', () => {
    for (const product of CATALOG_SEED) {
      const data = productStructuredData(product, 'pl');
      expect(data).not.toHaveProperty('offers');
      expect(data).not.toHaveProperty('aggregateRating');
      expect(data.url).toBe(absoluteUrl(`/pl/product/${product.slug}`));
      expect(data.image.every((url) => url.startsWith('https://'))).toBe(true);
    }
  });

  it('does not expose server-side drafts through product lookup', () => {
    const draft = { ...CATALOG_SEED[0]!, status: 'draft' as const };
    expect(getProductBySlug(draft.slug, [draft])).toBeUndefined();
    expect(getPublishedProducts([draft])).toEqual([]);
  });

  it('excludes reference products from the sitemap even with the deployed review flag enabled', async () => {
    vi.stubEnv('STORE_BACKEND', 'demo');
    vi.stubEnv('SITE_INDEXABLE', 'true');
    vi.stubEnv('NEXT_PUBLIC_CATALOG_PREVIEW', 'true');
    const entries = await sitemap();
    expect(entries.some((entry) => entry.url.includes('/product/preview-'))).toBe(false);
    expect(entries).toHaveLength(LOCALES.length * (7 + getPublishedProducts().length));
  });

  it('escapes script-closing text while preserving the original JSON value', () => {
    const payload = { name: '</script><script>alert(1)</script>' };
    const serialized = serializeJsonLd(payload);
    expect(serialized).not.toContain('<');
    expect(JSON.parse(serialized)).toEqual(payload);
  });
});
