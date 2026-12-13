import type { StoreInquiry } from '@/lib/types';

export async function submitInquiry(input: Omit<StoreInquiry, 'id' | 'createdAt'>) {
  const response = await fetch('/api/v1/inquiries', { method: 'POST',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
  if (!response.ok) throw new Error('SUBMISSION_FAILED');
  return response.json() as Promise<{ ok: boolean; demoMode: boolean }>;
}
