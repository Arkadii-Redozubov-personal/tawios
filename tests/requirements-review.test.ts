import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import * as React from 'react';
import CreateBagPage from '@/app/[locale]/create-bag/page';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { CATALOG_SEED } from '@/server/data/catalog-seed';
import { getPreviewCatalog } from '@/server/data/catalog-preview';
import { COLLECTION_COVERS, COLLECTION_ORDER_PHOTOS, getProductCollection } from '@/lib/collections';
import { collectionModels, defaultConfigurator, initialConfiguration, configureBag } from '@/lib/configurator';
import { navigationHref } from '@/lib/catalog-navigation';

beforeAll(() => vi.stubGlobal('React', React));
afterAll(() => vi.unstubAllGlobals());

const catalog = defaultConfigurator(CATALOG_SEED);
describe('Client requirements regression review', () => {
  it('keeps the chosen collection through navigation into the corresponding custom models', async () => {
    for (const collection of ['everyday', 'elegant', 'trendy'] as const) {
      const href = navigationHref('pl', 'create', collection === 'elegant' ? 'evening' : 'backpack', collection);
      const query = new URL(href, 'https://example.test').searchParams;
      const page = await CreateBagPage({ params: Promise.resolve({ locale: 'pl' }), searchParams: Promise.resolve(Object.fromEntries(query)) });
      expect(page.props.initialCollection).toBe(collection);
      expect(page.props.initialType).toBe(query.get('type'));
      const choices = collectionModels(CATALOG_SEED, catalog.models, query.get('view')!).filter(m => m.type === query.get('type'));
      expect(choices.length).toBeGreaterThan(0);
      expect(choices.every(m => getProductCollection(CATALOG_SEED.find(p => p.id === m.productId)!) === collection)).toBe(true);
    }
  });
  it('can price every enabled named model with each of its compatible fabrics and extras', () => {
    for (const model of catalog.models.filter(m => m.enabled && CATALOG_SEED.find(p => p.id === m.productId)?.status === 'published')) {
      for (const design of model.designs?.filter(d => d.enabled) ?? [undefined]) {
        for (const materialId of model.materialIds) {
          const selection = initialConfiguration(catalog, model, design?.id)!;
          const material = catalog.materials.find(m => m.id === materialId)!;
          const color = catalog.colors.find(c => c.enabled && material.colorIds.includes(c.id) && model.colorIds.includes(c.id))!;
          const parts = design?.parts ?? model.parts;
          const colors = Object.fromEntries(parts.map(part => [part, color.id])) as typeof selection.colors;
          const bag = configureBag(CATALOG_SEED, catalog, { ...selection, materialId, colors, pocket: model.pocket });
          expect(bag.unitPricePln).toBe((design?.basePricePln ?? model.basePricePln ?? CATALOG_SEED.find(p => p.id === model.productId)!.basePricePln) + material.surchargePln + (model.pocket ? catalog.extras.pocket : 0));
          expect(Object.keys(bag.colors).sort()).toEqual([...parts].sort());
        }
      }
    }
  });
  it('ships all catalog, accessory, collection and fabric-reference image files', () => {
    const images = new Set([
      ...getPreviewCatalog().flatMap(p => p.variants.flatMap(v => v.images.map(i => i.url))),
      ...Object.values(COLLECTION_COVERS), ...Object.values(COLLECTION_ORDER_PHOTOS).map(p => p.src),
      '/images/configurator/material-reference.png',
      ...[1, 2, 3].map(n => `/images/hero/hero-campaign-${n}.webp`),
    ]);
    for (const image of images) {
      expect(image.startsWith('/images/')).toBe(true);
      expect(existsSync(path.join(process.cwd(), 'public', image)), image).toBe(true);
    }
  });
});
