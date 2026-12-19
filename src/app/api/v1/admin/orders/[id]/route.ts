import { NextResponse } from 'next/server';
import { requireAdmin } from '@/server/firebase/auth';
import { apiError, checkMutationOrigin, HttpError, readJson } from '@/server/http';
import { editManagedOrder, readManagedOrder, OrderEditSchema, OrderIdSchema } from '@/server/admin-orders';
type Context = { params: Promise<{ id: string }> };
async function orderId(context: Context) {
  const parsed = OrderIdSchema.safeParse((await context.params).id);
  if (!parsed.success) throw new HttpError(404, 'ORDER_NOT_FOUND');
  return parsed.data;
}
export async function GET(request: Request, context: Context) {
  try { await requireAdmin(request); return NextResponse.json(await readManagedOrder(await orderId(context))); }
  catch (error) { return apiError(error); }
}
export async function PATCH(request: Request, context: Context) {
  try {
    checkMutationOrigin(request);
    const owner = await requireAdmin(request);
    const id = await orderId(context);
    const parsed = OrderEditSchema.safeParse(await readJson(request, 24 * 1024));
    if (!parsed.success) throw new HttpError(400, 'VALIDATION_ERROR');
    return NextResponse.json(await editManagedOrder(id, parsed.data, owner.uid));
  } catch (error) { return apiError(error); }
}
