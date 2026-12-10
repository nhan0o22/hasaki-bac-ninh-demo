import type { Product, Sku } from './catalog';

const recipes = {
  cleansing: { name: 'Làm sạch kép', steps: ['Tẩy trang', 'Bông tẩy trang', 'Rửa mặt'], pools: ['face-02', 'accessory-01', 'face-01'] },
  daytime: { name: 'Dưỡng da ban ngày', steps: ['Rửa mặt', 'Dưỡng ẩm', 'Chống nắng'], pools: ['face-01', 'face-04', 'face-03'] },
  evening: { name: 'Chăm sóc buổi tối', steps: ['Tẩy trang', 'Tinh chất', 'Dưỡng ẩm'], pools: ['face-02', 'face-05', 'face-04'] },
};
export type ComboId = keyof typeof recipes;
export const comboIds = Object.keys(recipes) as ComboId[];
export const comboSteps = (id: ComboId) => recipes[id].steps;

export interface Combo {
  id: ComboId;
  name: string;
  percent: number;
  active: boolean;
  pools: string[][];
}

export function defaultCombos(): Combo[] {
  return comboIds.map((id) => ({
    id, name: recipes[id].name, percent: 10, active: true,
    pools: recipes[id].pools.map((first) => {
      const [group, number] = first.split('-');
      return [0, 5, 10, 15].map((offset) => `${group}-${String(Number(number) + offset).padStart(2, '0')}`);
    }),
  }));
}

export interface AppliedCombo {
  id: ComboId;
  name: string;
  count: number;
  discount: number;
}

type PriceLine = { skuId: string; productId: string; price: number; quantity: number };

export function priceCombos(lines: PriceLine[], combos: Combo[]) {
  const cart = lines.map((line) => ({ ...line, remaining: line.quantity, discount: 0 }));
  const sorted = [...cart].sort((a, b) => a.price - b.price || a.skuId.localeCompare(b.skuId));
  const applied: AppliedCombo[] = [];
  for (const id of comboIds) {
    const combo = combos.find((entry) => entry.id === id && entry.active);
    if (!combo) continue;
    const pools = combo.pools.map((pool) => sorted.filter((line) => pool.includes(line.productId)));
    const summary: AppliedCombo = { id, name: combo.name, count: 0, discount: 0 };
    while (true) {
      const set = pools.map((pool) => pool.find((line) => line.remaining > 0));
      if (!set.every((line) => line !== undefined)) break;
      let partial = 0;
      let allocated = 0;
      for (const line of set) {
        line.remaining -= 1;
        partial += line.price;
        const netDiscount = Math.round(partial * combo.percent / 100);
        line.discount += netDiscount - allocated;
        allocated = netDiscount;
      }
      summary.count += 1;
      summary.discount += allocated;
    }
    if (summary.count) applied.push(summary);
  }
  return { cart, applied };
}

export function suggestCombo(combos: Combo[], products: Product[], skus: Sku[], rankedIds: string[], anchor: Sku, cart: { skuId: string; quantity: number }[]) {
  const quantities = new Map(cart.map((line) => [line.skuId, line.quantity]));
  const canAdd = (sku: Sku) => sku.active && (quantities.get(sku.id) ?? 0) < Math.min(99, sku.stock);
  if (!canAdd(anchor)) return undefined;
  const productsById = new Map(products.map((product) => [product.id, product]));
  const cheapest = new Map<string, Sku>();
  for (const sku of skus) {
    const current = cheapest.get(sku.productId);
    if (canAdd(sku) && (!current || sku.price < current.price || (sku.price === current.price && sku.id < current.id))) {
      cheapest.set(sku.productId, sku);
    }
  }
  for (const id of comboIds) {
    const combo = combos.find((entry) => entry.id === id && entry.active && entry.pools.some((pool) => pool.includes(anchor.productId)));
    if (!combo) continue;
    const items = combo.pools.map((pool, index) => {
      const suggested = rankedIds.find((productId) => pool.includes(productId) && cheapest.has(productId));
      const sku = pool.includes(anchor.productId) ? anchor : suggested ? cheapest.get(suggested) : undefined;
      const product = sku ? productsById.get(sku.productId) : undefined;
      return sku && product ? { sku, product, step: comboSteps(id)[index] } : undefined;
    });
    if (items.every((item) => item !== undefined)) return { combo, items };
  }
}
