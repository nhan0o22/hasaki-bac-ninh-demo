import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { openDatabase } from '../server/database';
import { mockLocations } from '../shared/catalog';
import { suggestCombo } from '../shared/combos';
import { createSeed, perform, quote, returnReasons, sampleRecipients, viewShop, type Action } from '../shared/commerce';
import { seedEnd } from '../shared/seed';

const now = seedEnd + 1;
const cleansing = { type: 'cartCombo', id: 'cleansing', skuIds: ['face-02-std', 'accessory-01-std', 'face-01-std'] } as const;
const checkout = {
  type: 'checkout', key: 'combo-order-01', coupon: 'BACNINH10', destination: mockLocations[0],
  recipient: sampleRecipients[0], shipping: 'standard', payment: 'online', outcome: 'success',
} as const;

test('gợi ý giữ SKU gốc, đổi theo hồ sơ và dùng ứng viên còn tồn', () => {
  const data = createSeed();
  const offer = (actor: string, skuId: string) => {
    const view = viewShop(data, actor, now);
    const anchor = view.skus.find((sku) => sku.id === skuId)!;
    return suggestCombo(view.combos, view.products, view.skus, view.comboRankIds, anchor, view.cart);
  };
  const lin = offer('demo-001', 'face-02-duo')!;
  const minh = offer('demo-002', 'face-02-duo')!;
  assert.equal(lin.combo.id, 'cleansing');
  assert.equal(lin.items[0].sku.id, 'face-02-duo');
  assert.notDeepEqual(lin.items.map((item) => item.product.id), minh.items.map((item) => item.product.id));
  for (const [skuId, id] of [['face-03-std', 'daytime'], ['face-05-std', 'evening']])
    assert.equal(offer('guest-demo', skuId)?.combo.id, id);
  const candidate = lin.items[1].product.id;
  for (const sku of data.skus) if (sku.productId === candidate) sku.stock = 0;
  assert.notEqual(offer('demo-001', 'face-02-duo')?.items[1].product.id, candidate);
  for (const sku of data.skus) if (sku.productId.startsWith('accessory-')) sku.stock = 0;
  assert.equal(offer('demo-001', 'face-01-duo')?.combo.id, 'daytime');
});

test('giỏ ghép bộ theo thứ tự, tránh cộng ưu đãi và giữ giỏ khi thao tác thất bại', () => {
  const data = createSeed();
  const actor = 'demo-001';
  const run = (action: Action) => perform(data, actor, action, now, () => '123456789012');
  const getQuote = (coupon = '') => quote(data, data.carts[actor], coupon, 'standard', now);
  const original = structuredClone(data.activities);
  const action = { ...cleansing, skuIds: [...cleansing.skuIds] };
  const anchor = data.skus.find((sku) => sku.id === action.skuIds[2])!;
  const stock = anchor.stock;
  anchor.stock = 0;
  assert.throws(() => run(action), /Sữa Rửa Mặt.*face-01-std/);
  assert.equal(data.carts[actor], undefined);
  assert.deepEqual(data.activities, original);
  anchor.stock = stock;
  for (const id of action.skuIds) run({ type: 'cart', id, quantity: 1 });
  const single = getQuote();
  assert.equal(single.appliedCombos?.[0].id, 'cleansing');
  assert.equal(single.comboDiscount, Math.round(single.subtotal * 0.1));
  assert.throws(() => getQuote('BACNINH10'), /Hàng lẻ chưa đủ/);
  run(action);
  for (const id of ['face-03-std', 'face-04-std']) run({ type: 'cart', id, quantity: 1 });
  const multiple = getQuote('BACNINH10');
  assert.deepEqual(multiple.appliedCombos?.map((combo) => [combo.id, combo.count]), [['cleansing', 2]]);
  assert.equal(multiple.couponDiscount, Math.round((multiple.subtotal - 2 * single.subtotal) * 0.1));
  assert.equal(multiple.items.reduce((sum, line) => sum + (line.discountAmount ?? 0), 0), multiple.discount);
  run({ type: 'cart', id: 'accessory-01-std', quantity: 1 });
  assert.deepEqual(getQuote().appliedCombos?.map((combo) => combo.id), ['cleansing', 'daytime']);
  assert.throws(() => run({ type: 'saveCombo', combo: data.combos[0] }), { status: 403 });
});

test('SQLite nâng cấp từ 1.2, giữ cấu hình, chụp giá đơn và hoàn đúng giá đã mua', () => {
  const folder = mkdtempSync(join(tmpdir(), 'hbn-combos-'));
  const path = join(folder, 'store.sqlite');
  const actor = 'demo-001';
  let db = openDatabase(path);
  try {
    db.apply(actor, { type: 'cart', id: 'face-01-duo', quantity: 2 });
    const oldOrder = db.apply(actor, checkout).orderId!;
    for (const id of ['comboDiscount', 'couponDiscount', 'appliedCombos']) {
      db.db.prepare('UPDATE orders SET data=json_remove(data, ?) WHERE id=?').run(`$.${id}`, oldOrder);
    }
    db.db.prepare("UPDATE orders SET data=json_remove(data, '$.items[0].discountAmount') WHERE id=?").run(oldOrder);
    db.db.exec("DROP TABLE combos; DELETE FROM metadata WHERE key='combos-v4';");
    db.close();
    db = openDatabase(path);
    assert.equal(db.read().combos.length, 3);
    assert.equal(db.read().orders[0].couponDiscount, undefined);
    const combo = db.read().combos[0];
    db.apply('admin-demo', { type: 'saveCombo', combo: { ...combo, name: 'Làm sạch thử', percent: 15 } });
    db.close();
    db = openDatabase(path);
    assert.equal(db.read().combos[0].percent, 15);
    const action = { ...cleansing, skuIds: [...cleansing.skuIds] };
    const before = db.read().skus.find((sku) => sku.id === action.skuIds[0])!.stock;
    const purchase = { ...checkout, key: 'combo-order-02', coupon: '' };
    db.apply(actor, action);
    const { orderId: cancelled } = db.apply(actor, purchase);
    assert.equal(db.apply(actor, purchase).orderId, cancelled);
    db.apply(actor, { type: 'cancel', id: cancelled! });
    db.apply(actor, { type: 'cancel', id: cancelled! });
    assert.equal(db.read().skus.find((sku) => sku.id === action.skuIds[0])!.stock, before);
    db.apply(actor, action);
    const { orderId } = db.apply(actor, { ...purchase, key: 'combo-order-03' });
    const order = db.read().orders.find((entry) => entry.id === orderId)!;
    assert.equal(order.appliedCombos?.[0].name, 'Làm sạch thử');
    db.apply('admin-demo', { type: 'saveCombo', combo: { ...combo, active: false } });
    for (const status of ['confirmed', 'shipping', 'delivered'] as const) db.apply('admin-demo', { type: 'status', id: order.id, status });
    const item = order.items[0];
    db.apply(actor, { type: 'return', id: order.id, skuId: item.skuId, quantity: 1, reason: returnReasons[0] });
    const returned = db.read().returns[0];
    for (const status of ['approved', 'received', 'received'] as const) db.apply('admin-demo', { type: 'returnStatus', id: returned.id, status });
    const payment = db.read().payments.find((entry) => entry.orderId === order.id)!;
    assert.equal(payment.refundAmount, item.price - item.discountAmount!);
    assert.equal(payment.status, 'partial_refund');
    assert.equal(db.read().skus.find((sku) => sku.id === action.skuIds[0])!.stock, before);
  } finally {
    db.close();
    rmSync(folder, { recursive: true, force: true });
  }
});
