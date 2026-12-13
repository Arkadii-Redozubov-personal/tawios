import { NextResponse } from 'next/server';
import { getPublishedProducts } from '@/server/services/catalog-service';
import { getServerStore } from '@/server/store-repository';
import { getStoreBackend } from '@/server/firebase/admin';
import { apiError } from '@/server/http';

export async function GET() {
  try {
  const products = getPublishedProducts((await getServerStore()).products);
  return NextResponse.json({
    demoMode: getStoreBackend() === 'demo',
    baseCurrency: 'PLN',
    count: products.length,
    products,
  });
  } catch (error) { return apiError(error); }
}

