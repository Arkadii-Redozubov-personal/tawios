export const MAX_PRODUCT_IMAGES = 30;
export const MAX_PHOTO_BYTES = 10_000_000;
export const PHOTO_ACCEPT = 'image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif,.heic,.heif';
const MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/heic', 'image/heif']);

export function validatePhotoFile(file: { name: string; type: string; size: number }): 'format' | 'size' | null {
  const supportedExtension = /\.(jpe?g|png|webp|avif|heic|heif)$/i.test(file.name);
  if (!MIME_TYPES.has(file.type.toLowerCase()) && !(file.type === '' && supportedExtension)) return 'format';
  if (file.size < 1 || file.size > MAX_PHOTO_BYTES) return 'size';
  return null;
}
export function isCloudinaryProductPhoto(value: string, cloudName: string | undefined): boolean {
  if (!cloudName || !/^[a-zA-Z0-9_-]+$/.test(cloudName)) return false;
  try {
    const url = new URL(value);
    const path = new RegExp(`^/${cloudName}/image/upload/v[0-9]+/tawios/catalog/[a-f0-9-]{36}\\.webp$`);
    return url.protocol === 'https:' && url.hostname === 'res.cloudinary.com' && !url.port &&
      !url.username && !url.password && !url.search && !url.hash && path.test(url.pathname);
  } catch { return false; }
}
export function isProductMediaUrl(value: string, cloudName?: string): boolean {
  return /^\/images\/[A-Za-z0-9_/-]+\.(webp|png|jpe?g|avif)$/.test(value) || isCloudinaryProductPhoto(value, cloudName);
}
