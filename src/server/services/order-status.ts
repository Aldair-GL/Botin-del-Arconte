export type OrderStatus = "pending" | "preparing" | "shipped" | "delivered" | "cancelled";

// Qué cambios de estado tienen sentido. El panel de admin usa la misma tabla.
const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["preparing", "cancelled"],
  preparing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function nextStatuses(from: OrderStatus): OrderStatus[] {
  return TRANSITIONS[from];
}

// El cliente puede cancelar mientras el paquete no haya salido.
export function customerCanCancel(status: OrderStatus): boolean {
  return canTransition(status, "cancelled");
}

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Recibido",
  preparing: "Preparando",
  shipped: "Enviado",
  delivered: "Entregado",
  cancelled: "Cancelado",
};
