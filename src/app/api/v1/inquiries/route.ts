import { NextResponse } from 'next/server';
import { InquirySchema } from '@/lib/store-validation';
import { getStoreBackend } from '@/server/firebase/admin';
import { apiError, checkMutationOrigin, HttpError, readJson } from '@/server/http';
import { limitSubmission, saveInquiry } from '@/server/submissions';

export async function POST(request: Request) {
  try {
    checkMutationOrigin(request);
    const input = InquirySchema.safeParse(await readJson(request, 8 * 1024));
    if (!input.success) throw new HttpError(400, 'VALIDATION_ERROR');
    if (getStoreBackend() === 'demo') return NextResponse.json({ ok: true, demoMode: true });
    await limitSubmission(request, 'inquiries');
    const id = await saveInquiry(input.data);
    return NextResponse.json({ ok: true, demoMode: false, id }, { status: 201 });
  } catch (error) { return apiError(error); }
}
