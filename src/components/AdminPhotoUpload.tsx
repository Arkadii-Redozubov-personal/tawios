'use client';

import { useEffect, useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { useFirebaseAuth } from '@/components/FirebaseAuthProvider';
import { MEDIA_COPY } from '@/i18n/media-copy';
import { MAX_PRODUCT_IMAGES, PHOTO_ACCEPT, validatePhotoFile } from '@/lib/product-media';
import { uploadPhoto } from '@/lib/upload-photo';
import type { Locale, ProductMedia } from '@/lib/types';

export function AdminPhotoUpload({ locale, count, disabled, cloud, onPhoto, onBusyChange }: {
  locale: Locale; count: number; disabled: boolean; cloud: boolean;
  onPhoto: (photo: ProductMedia) => void; onBusyChange: (busy: boolean) => void;
}) {
  const copy = MEDIA_COPY[locale];
  const { getToken, user } = useFirebaseAuth();
  const input = useRef<HTMLInputElement>(null);
  const abort = useRef<AbortController | null>(null);
  const mounted = useRef(true);
  const [drag, setDrag] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; abort.current?.abort(); };
  }, []);
  const blocked = disabled || !!progress || !cloud || count >= MAX_PRODUCT_IMAGES;
  async function upload(files: File[]) {
    if (blocked || !files.length || abort.current) return;
    setError(''); setDrag(false);
    if (count + files.length > MAX_PRODUCT_IMAGES) { setError(copy.limit); return; }
    for (const file of files) {
      const invalid = validatePhotoFile(file);
      if (invalid) { setError(`${file.name}: ${copy[invalid]}`); return; }
    }
    const controller = new AbortController();
    abort.current = controller;
    onBusyChange(true);
    let filename = '';
    try {
      for (let index = 0; index < files.length; index++) {
        const file = files[index]!;
        filename = file.name;
        setProgress(`${index + 1}/${files.length} · 0%`);
        const token = await getToken(user?.uid);
        if (!token) throw new Error('failed');
        const photo = await uploadPhoto(file, token, controller.signal, (percentage) => {
          if (mounted.current) setProgress(`${index + 1}/${files.length} · ${percentage}%`);
        });
        if (mounted.current && !controller.signal.aborted) onPhoto(photo);
      }
    } catch (reason) {
      if (mounted.current && !controller.signal.aborted) {
        setError(`${filename}: ${reason instanceof Error && reason.message === 'setup' ? copy.setup : copy.failed}`);
      }
    } finally {
      abort.current = null;
      onBusyChange(false);
      if (mounted.current) setProgress('');
    }
  }
  return <div className="space-y-2">
    <button type="button" disabled={blocked} onClick={() => input.current?.click()}
      onDragOver={(event) => { event.preventDefault(); if (!blocked) setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={(event) => { event.preventDefault(); void upload(Array.from(event.dataTransfer.files)); }}
      className={`w-full border-2 border-dashed p-5 text-center text-sm transition-colors disabled:opacity-50 ${drag ? 'border-black bg-stone-100' : 'border-stone-300 bg-stone-50'}`}>
      <ImagePlus className="mx-auto mb-2 h-6 w-6" />
      {progress ? `${copy.uploading} ${progress}` : copy.choose}
    </button>
    <input ref={input} type="file" accept={PHOTO_ACCEPT} multiple className="hidden" disabled={blocked}
      aria-label={copy.choose} onChange={(event) => {
        const files = Array.from(event.target.files ?? []);
        event.target.value = ''; void upload(files);
      }} />
    <p className="text-xs text-stone-500">{!cloud ? copy.demo : count >= MAX_PRODUCT_IMAGES ? copy.limit : copy.hint}</p>
    {progress && <p role="status" className="text-xs">{copy.uploading} {progress}</p>}
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
  </div>;
}
