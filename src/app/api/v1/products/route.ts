import { NextResponse } from 'next/server';
import { getPublicStore } from '@/server/store-repository';
import { getStoreBackend } from '@/server/firebase/admin';
import { apiError } from '@/server/http';

export async function GET() {
  try {
  const { products } = await getPublicStore();
  return NextResponse.json({
    demoMode: getStoreBackend() === 'demo',
    baseCurrency: 'PLN',
    count: products.length,
    products,
  });
  } catch (error) { return apiError(error); }
}

