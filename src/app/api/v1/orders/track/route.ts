import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getStoreBackend, getStoreDb } from '@/server/firebase/admin';
import { apiError, checkMutationOrigin, HttpError, readJson } from '@/server/http';
import { limitSubmission } from '@/server/submissions';
import type { DemoOrder } from '@/lib/types';

const LookupSchema = z.object({ number: z.string().trim().toUpperCase().regex(/^TW-[A-F0-9]{16}$/),
  contact: z.string().trim().min(4).max(180) }).strict();
const normalizePhone = (value: string) => value.replace(/[\s()+.-]/g, '');
export async function POST(request: Request) {
  try {
    checkMutationOrigin(request);
    if (getStoreBackend() !== 'firebase') throw new HttpError(503, 'FIREBASE_NOT_ENABLED');
    const parsed = LookupSchema.safeParse(await readJson(request, 2048));
    if (!parsed.success) throw new HttpError(404, 'ORDER_NOT_FOUND');
    await limitSubmission(request, 'tracking');
    const result = await getStoreDb().collection('orders').where('order.orderNumber', '==', parsed.data.number).limit(1).get();
    const order = result.docs[0]?.data().order as DemoOrder | undefined;
    const contact = parsed.data.contact.toLowerCase();
    if (!order || (order.customer.email.toLowerCase() !== contact &&
      normalizePhone(order.customer.phone) !== normalizePhone(contact))) throw new HttpError(404, 'ORDER_NOT_FOUND');
    // Return only request status, dates and totals; no name, address, email or phone.
    return NextResponse.json({ number: order.orderNumber, createdAt: order.createdAt,
      status: order.fulfillmentStatus, total: order.baseTotalPln,
      ...(order.shipment ? { shipment: order.shipment } : {}) });
  } catch (error) { return apiError(error); }
}
