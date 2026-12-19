'use client';
import { useCallback, useEffect, useState } from 'react';
import type { Dictionary } from '@/i18n';
import type { DemoOrder, Locale, StoreInquiry } from '@/lib/types';
import { SERVER_COPY } from '@/i18n/server-copy';
import { useFirebaseAuth } from './FirebaseAuthProvider';
import { BagPreview } from './BagPreview';
import { ConfigurationSummary } from './ConfigurationSummary';
import { ORDER_STATUSES, STATUS_NAMES } from '@/lib/order-status';

export function CloudSubmissions({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const { getToken } = useFirebaseAuth();
  const copy = SERVER_COPY[locale];
  const [data, setData] = useState<{ orders: DemoOrder[]; inquiries: StoreInquiry[] } | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const load = useCallback(async () => {
    setError(''); setPending(true);
    try {
      const token = await getToken();
      const response = await fetch('/api/v1/admin/submissions', { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
      if (!response.ok) throw new Error('LOAD_FAILED');
      setData(await response.json());
    } catch { setError(copy.error); } finally { setPending(false); }
  }, [getToken, copy.error]);
  useEffect(() => { void load(); }, [load]);
  async function update(order: DemoOrder, status: DemoOrder['fulfillmentStatus']) {
    setPending(true); setError('');
    try {
      const token = await getToken();
      const response = await fetch('/api/v1/admin/submissions', { method: 'PATCH',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ id: order.id, status }) });
      if (!response.ok) throw new Error('SAVE_FAILED');
      setData((prev) => prev ? { ...prev, orders: prev.orders.map((o) => o.id === order.id ? { ...o, fulfillmentStatus: status } : o) } : prev);
    } catch { setError(copy.error); } finally { setPending(false); }
  }
  return <section className="max-w-7xl mx-auto p-6 space-y-5">
    <div className="flex justify-between gap-4"><h2 className="font-display text-2xl">{dict.admin.tabs.orders} · {copy.inquiries}</h2>
      <button disabled={pending} onClick={() => void load()} className="border px-4 py-2">{pending ? copy.loading : copy.reload}</button></div>
    <p className="text-xs">{copy.latest100}</p>
    {error && <p role="alert">{error}</p>}
    {data && <>
      <div className="space-y-3">{data.orders.map((order) => <article key={order.id} className="border p-4 space-y-2">
        <p className="font-semibold">{order.orderNumber} · {order.baseTotalPln} PLN</p>
        <p>{order.customer.fullName} · {order.customer.email} · {order.customer.phone}</p>
        {order.customer.address && <p>{[order.customer.country, order.customer.postalCode, order.customer.city, order.customer.address].filter(Boolean).join(', ')}</p>}
        {order.paymentMethod && <p>{dict.checkout.paymentMethodLabel}: {order.paymentMethod === 'card' ? dict.checkout.paymentCard : order.paymentMethod === 'blik' ? dict.checkout.paymentBlik : dict.checkout.paymentWallet}</p>}
        <p>{new Date(order.createdAt).toLocaleString(locale)}</p>
        {order.items.map((item, index) => <div key={index} className="border-t pt-3 flex gap-4">
          {item.configuredBag && <BagPreview bag={item.configuredBag} label={item.productName} className="w-24 h-28 shrink-0 bg-stone-50 rounded-lg" />}
          <div className="flex-1 max-w-lg"><p>{item.sku} · {item.productName} · {item.colorName} × {item.quantity}</p>
          {item.configuredBag && <div className="mt-3"><ConfigurationSummary bag={item.configuredBag} locale={locale} /></div>}</div>
        </div>)}
        {order.customer.comment && <p className="whitespace-pre-wrap">{order.customer.comment}</p>}
        <label>{dict.admin.tabs.orders}<select value={order.fulfillmentStatus} disabled={pending}
          onChange={(event) => void update(order, event.target.value as DemoOrder['fulfillmentStatus'])} className="border p-2 mx-3">
          {ORDER_STATUSES.map((status, index) => <option key={status} value={status}>{STATUS_NAMES[locale][index]}</option>)}
        </select></label>
      </article>)}</div>
      <div className="space-y-3">{data.inquiries.map((inquiry) => <article key={inquiry.id} className="border p-4 space-y-2">
        <p className="font-semibold">{copy.inquiryKinds[inquiry.kind]} · {inquiry.locale.toUpperCase()}</p>
        <p>{new Date(inquiry.createdAt).toLocaleString(locale)}</p>
        <p>{[inquiry.name, inquiry.email, inquiry.contact].filter(Boolean).join(' · ')}</p>
        {inquiry.model && <p>{inquiry.model}</p>}{inquiry.preferredFormat && <p>{inquiry.preferredFormat}</p>}
        {inquiry.message && <p className="whitespace-pre-wrap">{inquiry.message}</p>}
      </article>)}</div>
      {!data.orders.length && !data.inquiries.length && <p>{copy.empty}</p>}
    </>}
  </section>;
}
