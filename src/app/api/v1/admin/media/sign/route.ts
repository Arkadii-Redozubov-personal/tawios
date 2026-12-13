import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/server/firebase/auth';
import { apiError, checkMutationOrigin, HttpError, readJson } from '@/server/http';
import { createPhotoUploadSignature } from '@/server/media/cloudinary';

export async function POST(request: Request) {
  try {
    checkMutationOrigin(request);
    await requireAdmin(request);
    if (!z.object({}).strict().safeParse(await readJson(request, 512)).success) {
      throw new HttpError(400, 'VALIDATION_ERROR');
    }
    return NextResponse.json(createPhotoUploadSignature());
  } catch (error) { return apiError(error); }
}
