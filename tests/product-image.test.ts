import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import * as React from 'react';
import { getImageProps } from 'next/image';
import { ProductImage } from '@/components/ProductImage';
import { ACCESSORY_PRODUCTS } from '@/lib/accessory-products';

beforeAll(() => vi.stubGlobal('React', React));
afterAll(() => vi.unstubAllGlobals());

describe('Accessory image delivery', () => {
  it('loads every bundled accessory WebP directly without the image optimizer or AVIF conversion', () => {
    for (const product of ACCESSORY_PRODUCTS) {
      const src = product.variants[0]!.images[0]!.url;
      const element = ProductImage({ src, alt: product.name.pl!, width: 80, height: 80 });
      const { props } = getImageProps(element.props);
      expect(props.src).toBe(src);
      expect(props.srcSet).toBeUndefined();
    }
  });
  it('preserves optimization for regular product photos', () => {
    const element = ProductImage({ src: '/images/products/round-bag-slate-studio.webp', alt: 'Bag', width: 80, height: 80 });
    expect(getImageProps(element.props).props.src).toContain('/_next/image?');
  });
});
