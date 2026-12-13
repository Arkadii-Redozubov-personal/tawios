import 'server-only';
import { randomUUID } from 'node:crypto';
import { v2 as cloudinary } from 'cloudinary';
import { HttpError } from '@/server/http';

export function createPhotoUploadSignature() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const secret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !/^[a-zA-Z0-9_-]+$/.test(cloudName) || !apiKey || !secret) {
    throw new HttpError(503, 'MEDIA_NOT_CONFIGURED');
  }
  // Fixed parameters: clients cannot sign arbitrary paths, transformations,
  // destructive requests or overwrites. Photos are sent directly to Cloudinary,
  // avoiding serverless request size limits for mobile camera files.
  const params = {
    timestamp: Math.floor(Date.now() / 1000),
    public_id: `tawios/catalog/${randomUUID()}`,
    overwrite: false,
    // Upload's format parameter controls the stored extension. Combining it
    // with allowed_formats preserves allowed originals instead of converting.
    // Always rasterize to WebP; the client restricts selectable photo formats.
    format: 'webp',
    transformation: 'c_limit,w_2000,h_2000,q_auto:good,fl_strip_profile',
  };
  return { cloudName, apiKey, params,
    signature: cloudinary.utils.api_sign_request(params, secret) };
}
