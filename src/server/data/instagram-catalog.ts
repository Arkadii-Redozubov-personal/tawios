import type { Product, ProductMedia } from '@/lib/types';
import products from './instagram/products.json';
import galleries from './instagram/gallery-additions.json';

export const INSTAGRAM_PRODUCTS = products as Product[];
export const INSTAGRAM_GALLERIES = galleries as {
  productId: string; variantId: string; images: ProductMedia[];
}[];

/** Add-only import. Existing merchant fields, variant order and cover photos are preserved. */
export function mergeInstagramCatalog(source: readonly Product[]): Product[] {
  const result = source.map((product) => {
    const additions = INSTAGRAM_GALLERIES.filter((entry) => entry.productId === product.id);
    if (!additions.length) return product;
    return { ...product, variants: product.variants.map((variant) => {
      const images = additions.filter((entry) => entry.variantId === variant.id).flatMap((entry) => entry.images);
      const extra = images.filter((image) => !variant.images.some((existing) => existing.id === image.id || existing.url === image.url));
      return extra.length ? { ...variant, images: [...variant.images, ...extra] } : variant;
    }) };
  });
  for (const product of INSTAGRAM_PRODUCTS) {
    const existing = result.find((item) => item.id === product.id || item.slug === product.slug);
    if (existing && (existing.id !== product.id || existing.slug !== product.slug)) throw new Error('Instagram product identifier collision');
    if (!existing) result.push(product);
  }
  return result;
}
