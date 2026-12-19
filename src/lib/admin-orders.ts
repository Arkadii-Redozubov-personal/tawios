import type { DemoOrder } from './types';
export type OrderStatus = DemoOrder['fulfillmentStatus'];
export interface OrderHistoryEntry { at: string; actorUid: string; from: OrderStatus; to: OrderStatus }
export interface OrderManagement {
  revision: number; internalNote: string; carrier: string; trackingNumber: string;
  updatedAt?: string; history: OrderHistoryEntry[];
}
export interface ManagedOrder { order: DemoOrder; management: OrderManagement }
export interface OrderStats { total: number; new: number; active: number; completed: number }
export const ACTIVE_ORDER_STATUSES = ['demo_in_review', 'demo_in_progress', 'demo_ready', 'demo_shipped'] as const;
export function isActiveOrder(status: OrderStatus) { return (ACTIVE_ORDER_STATUSES as readonly string[]).includes(status); }
export function orderMatches(order: DemoOrder, search: string, status = 'all') {
  if (status !== 'all' && order.fulfillmentStatus !== status) return false;
  const normalize = (text: string) => text.normalize('NFKC').toLocaleLowerCase().trim();
  const query = normalize(search);
  if (!query) return true;
  const text = normalize([order.orderNumber, order.customer.fullName, order.customer.email, order.customer.phone,
    ...order.items.flatMap((item) => [item.sku, item.productName, item.colorName])].join(' '));
  return text.includes(query) || (/^[+\d\s().-]+$/.test(query) && query.replace(/\D/g, '').length >= 4 &&
    order.customer.phone.replace(/\D/g, '').includes(query.replace(/\D/g, '')));
}
