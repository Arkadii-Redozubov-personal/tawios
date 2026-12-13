import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { requireAdmin } from '@/server/firebase/auth';
import { readFirebaseStore, saveFirebaseStore, STORE_CACHE_TAG } from '@/server/store-repository';
import { apiError, checkMutationOrigin, readJson } from '@/server/http';
import { StoreSnapshotSchema } from '@/lib/store-validation';

export async function GET(request: Request) {
  try { await requireAdmin(request); return NextResponse.json({ store: await readFirebaseStore() }); }
  catch (error) { return apiError(error); }
}
export async function PUT(request: Request) {
  try {
    checkMutationOrigin(request);
    await requireAdmin(request);
    const parsed = StoreSnapshotSchema.safeParse(await readJson(request, 512 * 1024));
    if (!parsed.success) return NextResponse.json({ ok: false, error: 'VALIDATION_ERROR',
      issues: parsed.error.issues.map((i) => i.message) }, { status: 400 });
    const store = await saveFirebaseStore(parsed.data);
    revalidateTag(STORE_CACHE_TAG);
    revalidatePath('/', 'layout');
    return NextResponse.json({ ok: true, store });
  } catch (error) { return apiError(error); }
}
