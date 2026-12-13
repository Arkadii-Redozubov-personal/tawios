import { NextResponse } from 'next/server';
import { CheckoutOrderSchema } from '@/lib/validation';
import { createDemoOrderSnapshot } from '@/server/services/order-service';
import { requireUser } from '@/server/firebase/auth';
import { getStoreBackend } from '@/server/firebase/admin';
import { apiError, checkMutationOrigin, HttpError, readJson } from '@/server/http';
import { limitSubmission, saveOrderRequest } from '@/server/submissions';

export async function POST(request: Request) {
  try {
    checkMutationOrigin(request);
    const parsed = CheckoutOrderSchema.safeParse(await readJson(request));
    if (!parsed.success) return NextResponse.json({ ok: false, error: 'VALIDATION_ERROR',
      issues: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })) }, { status: 400 });
    if (getStoreBackend() === 'firebase') {
      const key = request.headers.get('idempotency-key');
      if (!key || !/^[a-f0-9-]{36}$/i.test(key)) throw new HttpError(400, 'IDEMPOTENCY_KEY_REQUIRED');
      await limitSubmission(request, 'orders');
      const user = request.headers.has('authorization') ? await requireUser(request) : null;
      const order = await saveOrderRequest(parsed.data, key, user?.uid ?? null);
      return NextResponse.json({ ok: true, demoMode: false, order }, { status: 201 });
    }
    const result = createDemoOrderSnapshot(parsed.data);
    if (!result.ok) throw new HttpError(400, result.code);
    return NextResponse.json({ ok: true, demoMode: true, order: result.order,
      notice: 'Demo only. No payment or delivery.' }, { status: 201 });
  } catch (error) { return apiError(error); }
}
