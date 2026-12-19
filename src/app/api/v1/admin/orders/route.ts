import { NextResponse } from 'next/server';
import { requireAdmin } from '@/server/firebase/auth';
import { apiError, HttpError } from '@/server/http';
import { listManagedOrders, OrderListSchema } from '@/server/admin-orders';
export async function GET(request: Request) {
  try {
    await requireAdmin(request);
    const parsed = OrderListSchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
    if (!parsed.success) throw new HttpError(400, 'VALIDATION_ERROR');
    return NextResponse.json(await listManagedOrders(parsed.data));
  } catch (error) { return apiError(error); }
}
