import { afterEach, describe, expect, it, vi } from 'vitest';
import { MAX_PHOTO_BYTES, isProductMediaUrl, validatePhotoFile } from '@/lib/product-media';
import { createPhotoUploadSignature } from '@/server/media/cloudinary';
import { v2 as cloudinary } from 'cloudinary';
import { StoreSnapshotSchema } from '@/lib/store-validation';
import { getDemoSnapshot } from '@/server/store-repository';

afterEach(() => vi.unstubAllEnvs());
const cloud = 'test-cloud';
const url = `https://res.cloudinary.com/${cloud}/image/upload/v123/tawios/catalog/12345678-1234-1234-1234-123456789abc.webp`;
describe('Product photo boundaries', () => {
  it('accepts phone and desktop photos and rejects executable, empty and oversized files', () => {
    expect(validatePhotoFile({ name: 'camera.HEIC', type: '', size: 100 })).toBeNull();
    expect(validatePhotoFile({ name: 'photo.jpg', type: 'image/jpeg', size: MAX_PHOTO_BYTES })).toBeNull();
    expect(validatePhotoFile({ name: 'photo.jpg', type: 'image/jpeg', size: MAX_PHOTO_BYTES + 1 })).toBe('size');
    expect(validatePhotoFile({ name: 'photo.jpg', type: 'image/jpeg', size: 0 })).toBe('size');
    expect(validatePhotoFile({ name: 'file.svg', type: 'image/svg+xml', size: 100 })).toBe('format');
    expect(validatePhotoFile({ name: 'fake.jpg', type: 'text/html', size: 100 })).toBe('format');
  });
  it('limits saved URLs to bundled photos and the configured Cloudinary catalog folder', () => {
    expect(isProductMediaUrl('/images/products/photo.webp')).toBe(true);
    expect(isProductMediaUrl(url, cloud)).toBe(true);
    for (const candidate of [url.replace(cloud, 'other-cloud'), url.replace('/catalog/', '/private/'),
      url.replace('https:', 'http:'), `${url}?token=1`, url.replace('.webp', '.svg'),
      url.replace('res.cloudinary.com', 'res.cloudinary.com.attacker.example'), '/images/../secret.webp']) {
      expect(isProductMediaUrl(candidate, cloud)).toBe(false);
    }
    expect(isProductMediaUrl(url)).toBe(false);
  });
  it('allows remote photos in persisted catalogs only for the configured account and keeps a last color', () => {
    vi.stubEnv('CLOUDINARY_CLOUD_NAME', cloud);
    const snapshot = structuredClone(getDemoSnapshot());
    snapshot.products[0]!.variants[0]!.images[0]!.url = url;
    expect(StoreSnapshotSchema.safeParse(snapshot).success).toBe(true);
    vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'other-cloud');
    expect(StoreSnapshotSchema.safeParse(snapshot).success).toBe(false);
    snapshot.products[0]!.variants = [];
    expect(StoreSnapshotSchema.safeParse(snapshot).success).toBe(false);
  });
  it('fails closed without configuration and signs fixed, non-overwriting upload parameters', () => {
    vi.stubEnv('CLOUDINARY_CLOUD_NAME', '');
    expect(createPhotoUploadSignature).toThrow('MEDIA_NOT_CONFIGURED');
    vi.stubEnv('CLOUDINARY_CLOUD_NAME', cloud);
    vi.stubEnv('CLOUDINARY_API_KEY', 'test-key');
    vi.stubEnv('CLOUDINARY_API_SECRET', 'test-secret');
    const result = createPhotoUploadSignature();
    expect(result.params.public_id).toMatch(/^tawios\/catalog\/[a-f0-9-]{36}$/);
    expect(result.params.overwrite).toBe(false);
    expect(result.params.format).toBe('webp');
    expect(result.params).not.toHaveProperty('allowed_formats');
    expect(result.signature).toBe(cloudinary.utils.api_sign_request(result.params, 'test-secret'));
    expect(JSON.stringify(result)).not.toContain('test-secret');
    expect(createPhotoUploadSignature().params.public_id).not.toBe(result.params.public_id);
  });
});
