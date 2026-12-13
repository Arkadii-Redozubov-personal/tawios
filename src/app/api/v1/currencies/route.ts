import { NextResponse } from 'next/server';
import { getServerStore } from '@/server/store-repository';
import { getStoreBackend } from '@/server/firebase/admin';
import { apiError } from '@/server/http';

export async function GET() {
  try {
  return NextResponse.json({
    demoMode: getStoreBackend() === 'demo',
    baseCurrency: 'PLN',
    settlementCurrency: 'PLN',
    currencies: (await getServerStore()).currencies,
  });
  } catch (error) { return apiError(error); }
}

