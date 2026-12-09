import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { mockLocations } from '../shared/catalog';
import {
  createSeed,
  lookupOrder,
  perform,
  quote,
  returnReasons,
  sampleRecipients,
  supportTopics,
  viewShop,
  type Checkout,
} from '../shared/commerce';
import { evaluate } from '../shared/recommend';
import {
  cutoff,
  day,
  makeSeedActivities,
  seedEnd,
  seedProducts,
  seedProfiles,
  seedSkus,
} from '../shared/seed';
import { demoPassword, openDatabase } from '../server/database';

const now = seedEnd + 1;
const cart = { type: 'cart', id: 'face-01-duo', quantity: 2 } as const;
const purchase: Checkout & { type: 'checkout' } = {
  type: 'checkout',
  key: 'request-01',
  destination: mockLocations[0],
  recipient: sampleRecipients[0],
  shipping: 'standard',
  payment: 'online',
  outcome: 'success',
  coupon: 'BACNINH10',
};
const stock = (data = createSeed()) => data.skus.find((sku) => sku.id === cart.id)!.stock;

test('tạo dữ liệu tám nhóm và xếp hạng khác nhau cho Linh và Minh', () => {
  const data = createSeed();
  assert.equal(data.products.length, 160);
  const photos = seedProducts.map(({ id }) => readFileSync(`public/images/products/${id}.webp`));
  assert.equal(new Set(photos.map((photo) => createHash('sha256').update(photo).digest('hex'))).size, 160);
  assert.equal(data.skus.length, 320);
  assert.equal(data.activities.length, 5000);
  const lin = viewShop(data, 'demo-001', now);
  const minh = viewShop(data, 'demo-002', now);
  const guest = viewShop(data, 'guest-demo', now);
  assert.notDeepEqual(
    lin.suggestions.map((item) => item.product.id),
    minh.suggestions.map((item) => item.product.id),
  );
  assert.deepEqual(
    guest.suggestions.map((item) => item.product.id),
    guest.popularIds.slice(0, 12),
  );
  assert.ok(lin.suggestions.every((entry) => entry.product.stock > 0 && entry.reason.length));
  const results = evaluate(seedProducts, seedProfiles, makeSeedActivities(), cutoff);
  assert.equal(results.profiles, 200);
  assert.equal(results.trainingCount, 4000);
  assert.equal(results.testCount, 1000);
  assert.equal(results.rows.length, 3);
});

test('ảnh lưu cùng sản phẩm và cập nhật tồn chống ghi đè đơn vừa đặt', () => {
  const folder = mkdtempSync(join(tmpdir(), 'hbn-images-'));
  const file = join(folder, 'store.sqlite');
  let db = openDatabase(file);
  try {
    const initial = db.read();
    const product = initial.products.find((entry) => entry.id === 'face-01')!;
    const skus = initial.skus.filter((entry) => entry.productId === product.id);
    const stockBefore = Object.fromEntries(skus.map((entry) => [entry.id, entry.stock]));
    const save = { type: 'saveProduct', product, skus, create: false, stockBefore } as const;
    const bytes = readFileSync('public/images/face.webp');
    assert.throws(() => db.apply('demo-001', save, bytes), { status: 403 });
    db.apply('demo-001', cart);
    db.apply('demo-001', purchase);
    const current = stock(initial) - cart.quantity;
    assert.throws(() => db.apply('admin-demo', { type: 'setSkuStock', id: cart.id, before: stock(initial), stock: 8 }), { status: 409 });
    assert.throws(() => db.apply('admin-demo', { ...save, skus: skus.map((sku) => sku.id === cart.id ? { ...sku, stock: 8 } : sku) }, bytes), { status: 409 });
    assert.equal(db.db.prepare('SELECT count(*) AS count FROM product_images').get()?.count, 0);
    const saved = db.apply('admin-demo', save, bytes).state.products.find((entry) => entry.id === product.id)!;
    assert.equal(stock(db.read()), current);
    const revision = saved.cover!;
    assert.ok(revision);
    db.close();
    db = openDatabase(file);
    assert.deepEqual(Buffer.from(db.productImage(product.id, revision, null)!), bytes);
    db.apply('admin-demo', { type: 'setSkuStock', id: cart.id, before: current, stock: 8 });
    assert.equal(stock(db.read()), 8);
    db.apply('admin-demo', { type: 'catalogVisibility', kind: 'product', id: product.id, active: false });
    assert.equal(db.productImage(product.id, revision, null), undefined);
    assert.ok(db.productImage(product.id, revision, 'admin-demo'));
    db.apply('admin-demo', save, null);
    assert.equal(db.productImage(product.id, revision, 'admin-demo'), undefined);
  } finally {
    db.close();
    rmSync(folder, { recursive: true, force: true });
  }
});

test('migration giữ đơn cũ, mô tả đã chỉnh sửa và tham chiếu quản trị', () => {
  const folder = mkdtempSync(join(tmpdir(), 'hbn-v2-'));
  const file = join(folder, 'legacy.sqlite');
  let db = openDatabase(file);
  try {
    db.apply('demo-001', cart);
    const { orderId } = db.apply('demo-001', purchase);
    const historical = structuredClone(db.read().orders[0]);
    db.db
      .exec(`DELETE FROM metadata WHERE key IN ('catalog-v2', 'content-v3'); DROP TABLE catalog_groups; DROP TABLE brands; DROP TABLE product_images;
      UPDATE products SET data=json_remove(data, '$.brandId');`);
    const description = db.db.prepare(
      `UPDATE products SET data=json_set(data, '$.description', ?) WHERE id=?`,
    );
    description.run(
      'Sữa Rửa Mặt Dịu Nhẹ Rau Má 80 ml thuộc danh mục chăm sóc da mặt. Thông tin và hình ảnh minh họa dùng cho trải nghiệm mua sắm mô phỏng.',
      'face-01',
    );
    description.run('Nội dung đã được người quản trị cập nhật.', 'face-02');
    db.close();
    db = openDatabase(file);
    assert.equal(db.read().groups.length, 8);
    assert.equal(db.db.prepare('SELECT count(*) AS count FROM product_images').get()?.count, 0);
    assert.ok(db.read().products.every((item) => item.brandId));
    assert.equal(
      db.read().products.find((item) => item.id === 'face-01')?.description,
      'Chăm sóc da mặt · Quy cách 80 ml.',
    );
    assert.equal(
      db.read().products.find((item) => item.id === 'face-02')?.description,
      'Nội dung đã được người quản trị cập nhật.',
    );
    assert.deepEqual(db.read().orders[0], historical);
    assert.throws(
      () => db.apply('demo-001', { type: 'catalogVisibility', kind: 'group', id: 'face', active: false }),
      /quản trị/,
    );
    db.apply('admin-demo', { type: 'deleteCatalogItem', kind: 'sku', id: cart.id });
    assert.equal(db.read().skus.find((sku) => sku.id === cart.id)?.active, false);
    db.apply('admin-demo', { type: 'deleteCatalogItem', kind: 'product', id: 'face-01' });
    assert.equal(db.read().products.find((item) => item.id === 'face-01')?.active, false);
    db.apply('admin-demo', { type: 'deleteCatalogItem', kind: 'coupon', id: 'BACNINH10' });
    assert.equal(db.read().coupons.find((item) => item.code === 'BACNINH10')?.active, false);
    db.apply('admin-demo', { type: 'catalogVisibility', kind: 'product', id: 'face-01', active: true });
    assert.ok(db.state('demo-001').products.some((product) => product.id === 'face-01'));
    assert.deepEqual(db.state('demo-001').orders[0], historical);

    const group = { id: 'bo-thu', name: 'Bộ thử', asset: 'face', active: true } as const;
    const brand = { id: 'brand-thu', name: 'Nhãn thử', active: true };
    db.apply('admin-demo', { type: 'saveGroup', group, create: true });
    db.apply('admin-demo', { type: 'saveBrand', brand, create: true });
    const product = {
      ...db.read().products[0],
      id: 'san-pham-thu',
      category: group.id,
      brandId: brand.id,
      name: 'Hộp thử',
      formerPrice: undefined,
    };
    const sku = { id: 'sku-thu', productId: product.id, name: 'Hộp', price: 120000, stock: 5, active: true };
    db.apply('admin-demo', { type: 'saveProduct', product, skus: [sku], create: true });
    db.apply('admin-demo', { type: 'saveBrand', brand: { ...brand, name: 'Nhãn đã sửa' }, create: false });
    assert.equal(db.state('demo-001').products.find((item) => item.id === product.id)?.brand, 'Nhãn đã sửa');
    db.apply('admin-demo', { type: 'deleteCatalogItem', kind: 'group', id: group.id });
    assert.ok(!db.state('demo-001').products.some((item) => item.id === product.id));
    db.apply('admin-demo', { type: 'deleteCatalogItem', kind: 'product', id: product.id });
    assert.ok(!db.read().skus.some((item) => item.id === sku.id));
    db.apply('admin-demo', { type: 'deleteCatalogItem', kind: 'group', id: group.id });
    db.apply('admin-demo', { type: 'deleteCatalogItem', kind: 'brand', id: brand.id });
    assert.ok(!db.read().groups.some((item) => item.id === group.id));
    assert.ok(!db.read().brands.some((item) => item.id === brand.id));
    assert.deepEqual(db.db.prepare('PRAGMA foreign_key_check').all(), []);
    assert.equal(db.read().orders[0].id, orderId);
  } finally {
    db.close();
    rmSync(folder, { recursive: true, force: true });
  }
});

test('khóa khách thu hồi phiên và khách sửa đánh giá không gỡ ẩn', () => {
  const db = openDatabase(':memory:');
  try {
    const { token } = db.login('demo-001', demoPassword);
    db.apply('demo-001', cart);
    const { orderId } = db.apply('demo-001', purchase);
    for (const status of ['confirmed', 'shipping', 'delivered'] as const) {
      db.apply('admin-demo', { type: 'status', id: orderId!, status });
    }
    const review = {
      type: 'review',
      id: orderId!,
      productId: 'face-01',
      rating: 5,
      text: 'Đánh giá thử',
    } as const;
    db.apply('demo-001', review);
    db.apply('admin-demo', { type: 'reviewVisibility', id: orderId!, productId: 'face-01', hidden: true });
    db.apply('demo-001', { ...review, text: 'Đánh giá đã sửa' });
    assert.equal(db.state('demo-002').reviews.length, 0);
    assert.equal(db.state('admin-demo').admin?.reviews[0].hidden, true);
    db.apply('admin-demo', { type: 'reviewVisibility', id: orderId!, productId: 'face-01', hidden: false });
    assert.equal(db.state('demo-002').reviews[0].text, 'Đánh giá đã sửa');
    db.apply('admin-demo', { type: 'customerLock', id: 'demo-001', locked: true });
    assert.equal(db.actorFor(token), null);
    assert.throws(() => db.login('demo-001', demoPassword), /bị khóa/);
    assert.throws(() => db.apply('demo-001', cart), /bị khóa/);
    db.apply('admin-demo', { type: 'customerLock', id: 'demo-001', locked: false });
    assert.equal(db.login('demo-001', demoPassword).actor, 'demo-001');
    assert.equal(db.actorFor(token), null);
  } finally {
    db.close();
  }
});

test('kiểm SKU, mã hết hạn, thanh toán lỗi, retry, tra cứu và hủy hoàn kho', () => {
  const data = createSeed();
  let sequence = 0;
  const exec = (actor: string, action: Parameters<typeof perform>[2], at = now) =>
    perform(data, actor, action, at, () => String(++sequence).padStart(12, '0'));
  assert.throws(
    () => exec('demo-001', { type: 'cart', id: seedSkus.find((sku) => !sku.stock)!.id, quantity: 1 }),
    /vượt tồn kho/,
  );
  data.coupons[1].expiresAt = now - 1;
  assert.throws(
    () => quote(data, [{ skuId: cart.id, quantity: 2 }], 'DEAL12', 'standard', now),
    /hết hiệu lực/,
  );
  exec('demo-001', cart);
  assert.throws(() => exec('demo-001', { ...purchase, outcome: 'fail' }), /thất bại/);
  assert.equal(data.orders.length, 0);
  assert.equal(data.carts['demo-001'].length, 1);
  assert.equal(stock(data), stock());
  const first = exec('demo-001', purchase);
  const retry = exec('demo-001', purchase);
  assert.equal(first.orderId, retry.orderId);
  assert.equal(stock(data), stock() - 2);
  assert.equal(data.orders.length, 1);
  assert.equal(data.payments[0].status, 'paid');
  const order = data.orders[0];
  assert.ok(order.discount > 0 && order.fee === 0);
  assert.throws(() => lookupOrder(data, order.id, 'WRONG'), /Không tìm thấy/);
  assert.equal(lookupOrder(data, order.id, order.lookup).id, order.id);
  assert.equal(viewShop(data, 'demo-002', now).orders.length, 0);
  assert.throws(() => exec('demo-002', { type: 'cancel', id: order.id }), /Không tìm thấy/);
  exec('demo-001', { type: 'cancel', id: order.id });
  exec('demo-001', { type: 'cancel', id: order.id });
  assert.equal(stock(data), stock());
  assert.equal(data.payments[0].status, 'refunded');
});

test('đã giao mới được đánh giá, hỗ trợ và trả hàng được lưu, hoàn từng SKU đúng một lần', () => {
  const data = createSeed();
  let sequence = 0;
  const exec = (actor: string, action: Parameters<typeof perform>[2], at = now) =>
    perform(data, actor, action, at, () => String(++sequence).padStart(12, '0'));
  exec('guest-demo', cart);
  const { orderId: id } = exec('guest-demo', { ...purchase, payment: 'cod' });
  assert.equal(data.payments[0].status, 'awaiting_cod');
  const review = {
    type: 'review',
    id: id!,
    productId: 'face-01',
    text: 'Hàng giống mô tả.',
    rating: 5,
  } as const;
  assert.throws(() => exec('guest-demo', review), /đơn đã giao/);
  assert.throws(() => exec('demo-001', { type: 'status', id: id!, status: 'delivered' }), /quản trị/);
  for (const status of ['confirmed', 'shipping', 'delivered'] as const)
    exec('admin-demo', { type: 'status', id: id!, status });
  assert.equal(data.payments[0].status, 'paid');
  exec('guest-demo', review);
  assert.equal(data.reviews[0].rating, 5);
  const request = { type: 'return', id: id!, skuId: cart.id, quantity: 2, reason: returnReasons[0] } as const;
  assert.throws(() => exec('guest-demo', request, now + 31 * day), /30 ngày/);
  exec('guest-demo', request);
  assert.throws(() => exec('guest-demo', request), /vượt số lượng/);
  const returnId = data.returns[0].id;
  for (const status of ['approved', 'received', 'received'] as const)
    exec('admin-demo', { type: 'returnStatus', id: returnId, status });
  assert.equal(stock(data), stock());
  assert.equal(data.payments[0].status, 'refunded');
  exec('guest-demo', { type: 'ticket', id: id!, topic: supportTopics[0] });
  exec('admin-demo', { type: 'ticketClose', id: data.tickets[0].id });
  assert.equal(data.tickets[0].status, 'closed');
});

test('SQLite giữ tài khoản, phiên, SKU và đơn sau khi mở lại, kiểm quyền và giao dịch', () => {
  const dir = mkdtempSync(join(tmpdir(), 'hbn-sqlite-'));
  const file = join(dir, 'demo.sqlite');
  let store = openDatabase(file);
  try {
    const registered = store.register('demo-khach', 'Khách thử', 'Mat-khau-gia26');
    assert.equal(store.actorFor(registered.token), registered.actor);
    assert.equal(store.actorFor(store.login('admin-demo', demoPassword).token), 'admin-demo');
    const guest = store.startGuest();
    assert.notEqual(guest.actor, store.startGuest().actor);
    store.apply(guest.actor, cart);
    assert.throws(() => store.apply(guest.actor, { ...purchase, outcome: 'fail' }), /thất bại/);
    const orderId = store.apply(guest.actor, purchase).orderId;
    assert.equal(store.apply(guest.actor, purchase).orderId, orderId);
    store.close();
    store = openDatabase(file);
    assert.equal(store.actorFor(guest.token), guest.actor);
    assert.equal(store.state(guest.actor).orders[0].id, orderId);
    assert.equal(stock(store.read()), stock() - 2);
    assert.equal(store.state(registered.actor).orders.length, 0);
    assert.deepEqual(store.db.prepare('PRAGMA foreign_key_check').all(), []);
    const item = store.read().products[0];
    const variants = store.read().skus.filter((sku) => sku.productId === item.id);
    variants[0].stock = 23;
    assert.throws(
      () =>
        store.apply(registered.actor, { type: 'saveProduct', product: item, skus: variants, create: false }),
      /quản trị/,
    );
    store.apply('admin-demo', { type: 'saveProduct', product: item, skus: variants, create: false });
    assert.equal(store.read().skus.find((sku) => sku.id === variants[0].id)?.stock, 23);
  } finally {
    store.close();
    rmSync(dir, { recursive: true });
  }
});

test('API local tạo phiên khách riêng và chặn đọc, hủy đơn của phiên khác', async () => {
  process.env.HBN_TEST = '1';
  const { createServer } = await import('../server/index');
  const db = openDatabase(':memory:');
  const server = createServer(db).listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const origin = `http://127.0.0.1:${address.port}`;
  const request = (path: string, cookie = '', data?: object) =>
    fetch(
      `${origin}/api/${path}`,
      data
        ? {
            method: 'POST',
            body: JSON.stringify(data),
            headers: { 'Content-Type': 'application/json', cookie, Origin: origin },
          }
        : { headers: { cookie } },
    );
  try {
    const g1 = (await request('state')).headers.get('set-cookie')!.split(';')[0];
    const g2 = (await request('state')).headers.get('set-cookie')!.split(';')[0];
    assert.notEqual(g1, g2);
    assert.equal((await request('action', g1, cart)).status, 200);
    const result = await (await request('action', g1, purchase)).json();
    assert.ok(result.orderId);
    assert.equal((await (await request('state', g2)).json()).orders.length, 0);
    assert.equal((await request('action', g2, { type: 'cancel', id: result.orderId })).status, 404);
    assert.equal(
      (await request('action', g2, { type: 'status', id: result.orderId, status: 'confirmed' })).status,
      403,
    );
    assert.equal(
      (await request('lookup', g2, { id: result.orderId, lookup: result.state.orders[0].lookup })).status,
      200,
    );
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    db.close();
  }
});
