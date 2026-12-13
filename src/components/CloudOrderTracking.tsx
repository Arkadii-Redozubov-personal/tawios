'use client';
import { useState } from 'react';
import type { Dictionary } from '@/i18n';
import type { Locale } from '@/lib/types';
import { SERVER_COPY } from '@/i18n/server-copy';

import { ORDER_STATUSES, STATUS_NAMES } from '@/lib/order-status';

export function CloudOrderTracking({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const copy = SERVER_COPY[locale];
  const [number, setNumber] = useState('');
  const [contact, setContact] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ number: string; createdAt: string; status: typeof ORDER_STATUSES[number]; total: number } | null>(null);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (pending) return;
    setPending(true); setError(''); setResult(null);
    try {
      const response = await fetch('/api/v1/orders/track', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ number, contact }) });
      if (!response.ok) { setError(response.status === 404 ? dict.trackOrder.notFoundBody : copy.error); return; }
      setResult(await response.json());
    } catch { setError(copy.error); } finally { setPending(false); }
  }
  return <section className="max-w-xl mx-auto px-4 py-12 space-y-6">
    <h1 className="font-display text-3xl">{dict.trackOrder.title}</h1>
    <p>{copy.trackingNote}</p>
    <form onSubmit={submit} className="space-y-4">
      <label className="block">{dict.trackOrder.orderNumberLabel}<input required maxLength={40} value={number}
        onChange={(e) => setNumber(e.target.value)} className="block w-full border p-3 mt-2" /></label>
      <label className="block">{dict.trackOrder.contactLabel}<input required minLength={4} maxLength={180} value={contact}
        onChange={(e) => setContact(e.target.value)} className="block w-full border p-3 mt-2" /></label>
      <button disabled={pending} className="rounded-full px-6 py-3 bg-black text-white disabled:opacity-50">{pending ? copy.loading : dict.trackOrder.submitBtn}</button>
    </form>
    {error && <p role="alert">{error}</p>}
    {result && <div role="status" className="border p-6 space-y-3">
      <p className="font-semibold">{result.number}</p><p>{new Date(result.createdAt).toLocaleDateString(locale)}</p>
      <p>{STATUS_NAMES[locale][ORDER_STATUSES.indexOf(result.status)]}</p>
      <p>{new Intl.NumberFormat(locale, { style: 'currency', currency: 'PLN' }).format(result.total)}</p>
    </div>}
  </section>;
}
