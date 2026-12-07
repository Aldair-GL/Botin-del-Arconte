// De dónde sale cada unidad de un pedido.
// Primero el mostrador de la tienda (sale antes), luego el almacén; dentro de cada tipo,
// del sitio que más tenga, para no dejar huecos de una unidad repartidos por ahí.

export type StockSlot = { locationId: number; kind: "store" | "warehouse"; quantity: number };
export type Allocation = { locationId: number; take: number }[];

const KIND_ORDER = { store: 0, warehouse: 1 } as const;

export function allocateStock(slots: StockSlot[], wanted: number): Allocation | null {
  if (!Number.isInteger(wanted) || wanted <= 0) throw new Error(`Cantidad no válida: ${wanted}`);

  const total = slots.reduce((s, x) => s + Math.max(x.quantity, 0), 0);
  if (total < wanted) return null;

  const ordered = [...slots]
    .filter((s) => s.quantity > 0)
    .sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || b.quantity - a.quantity || a.locationId - b.locationId);

  const result: Allocation = [];
  let left = wanted;
  for (const slot of ordered) {
    if (left === 0) break;
    const take = Math.min(slot.quantity, left);
    result.push({ locationId: slot.locationId, take });
    left -= take;
  }
  return result;
}
