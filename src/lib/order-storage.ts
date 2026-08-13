import type { MerchLineItem, TicketOrder } from "@/types";

const ORDER_KEY = "sera-myu-ticket-order";

export function loadTicketOrder(): TicketOrder | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(ORDER_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as TicketOrder;
  } catch {
    return null;
  }
}

export function saveTicketOrder(order: TicketOrder): void {
  localStorage.setItem(ORDER_KEY, JSON.stringify(order));
}

export function updateMerchInOrder(merch: MerchLineItem[]): TicketOrder | null {
  const order = loadTicketOrder();
  if (!order) return null;
  const next = { ...order, merch };
  saveTicketOrder(next);
  return next;
}

export function clearMerchFromOrder(): TicketOrder | null {
  return updateMerchInOrder([]);
}

export function clearTicketOrder(): void {
  localStorage.removeItem(ORDER_KEY);
}

export const SESSION_KEY = "sera-myu-session-id";

export function getOrCreateSessionId(): string {
  const existing = localStorage.getItem(SESSION_KEY);
  if (existing) return existing;
  const next = `sess_${Math.random().toString(16).slice(2)}_${Date.now()}`;
  localStorage.setItem(SESSION_KEY, next);
  return next;
}
