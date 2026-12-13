'use client';

import { isCloudinaryProductPhoto } from '@/lib/product-media';
import type { ProductMedia } from '@/lib/types';

export async function uploadPhoto(file: File, token: string, signal: AbortSignal,
  onProgress: (percentage: number) => void): Promise<ProductMedia> {
  const response = await fetch('/api/v1/admin/media/sign', {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: '{}', signal,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error === 'MEDIA_NOT_CONFIGURED' ? 'setup' : 'failed');
  const body = new FormData();
  body.append('file', file);
  body.append('api_key', data.apiKey);
  body.append('signature', data.signature);
  for (const [key, value] of Object.entries(data.params)) body.append(key, String(value));
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const abort = () => xhr.abort();
    const finish = (error?: Error, photo?: ProductMedia) => {
      signal.removeEventListener('abort', abort);
      if (error) reject(error); else resolve(photo!);
    };
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${encodeURIComponent(data.cloudName)}/image/upload`);
    xhr.timeout = 120_000;
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round(event.loaded / event.total * 100));
    };
    xhr.onerror = xhr.ontimeout = () => finish(new Error('failed'));
    xhr.onabort = () => finish(new DOMException('Aborted', 'AbortError'));
    xhr.onload = () => {
      try {
        const result = JSON.parse(xhr.responseText);
        if (xhr.status < 200 || xhr.status >= 300 || result.public_id !== data.params.public_id ||
          !isCloudinaryProductPhoto(result.secure_url, data.cloudName) ||
          !Number.isInteger(result.width) || result.width < 1 ||
          !Number.isInteger(result.height) || result.height < 1) throw new Error('failed');
        finish(undefined, { id: result.public_id.split('/').pop(), url: result.secure_url,
          alt: {}, width: result.width, height: result.height, role: 'studio' });
      } catch { finish(new Error('failed')); }
    };
    signal.addEventListener('abort', abort, { once: true });
    if (signal.aborted) { finish(new DOMException('Aborted', 'AbortError')); return; }
    xhr.send(body);
  });
}
