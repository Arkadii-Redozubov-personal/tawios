import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ConfiguratorStep } from '@/components/ConfiguratorStep';
import { defaultConfigurator } from '@/lib/configurator';
import { StoreSnapshotSchema } from '@/lib/store-validation';
import { getDemoSnapshot } from '@/server/store-repository';
beforeAll(() => vi.stubGlobal('React', React));
afterAll(() => vi.unstubAllGlobals());

it('shows the current step, a title and a custom icon without hiding its number', () => {
  const html = renderToStaticMarkup(React.createElement(ConfiguratorStep, { number: '5', title: 'Material for handles', kind: 'material', active: true, complete: false, imageUrl: '/images/configurator/material-velvet-v2.webp' }));
  expect(html).toContain('aria-current="step"');
  expect(html.replace(/<[^>]*>/g, '')).toContain('Material for handles');
  expect(html).toContain('material-velvet-v2.webp');
  expect(html).toContain('5.');
  expect(html).not.toContain('clip-path');
});
it('persists global and model-specific icons but rejects unsupported image sources', () => {
  const store = getDemoSnapshot();
  const catalog = defaultConfigurator(store.products);
  catalog.stepIcons = { material: '/images/configurator/material-cotton-v2.webp' };
  catalog.models[0]!.stepIcons = { color: '/images/configurator/material-velvet-v2.webp' };
  const saved = StoreSnapshotSchema.parse({ ...store, configurator: catalog });
  expect(saved.configurator?.models[0]?.stepIcons?.color).toBe(catalog.models[0]!.stepIcons.color);
  expect(saved.configurator?.stepIcons?.material).toBe(catalog.stepIcons.material);
  catalog.models[0]!.stepIcons = { color: 'https://untrusted.example/image.png' };
  expect(StoreSnapshotSchema.safeParse({ ...store, configurator: catalog }).success).toBe(false);
});
