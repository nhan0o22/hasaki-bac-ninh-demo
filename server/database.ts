import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { categoryName, initialGroups, legacyBrands, type Profile } from '../shared/catalog';
import { defaultCombos } from '../shared/combos';
import {
  createSeed,
  lookupOrder,
  perform,
  ShopError,
  viewShop,
  type Action,
  type ShopData,
} from '../shared/commerce';
import { day, seedEnd, seedProducts } from '../shared/seed';

const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');
export const demoPassword = 'BacNinhDemo26';
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
const clock = () => Math.max(seedEnd + 1, Date.now());

function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
}
function verify(password: string, saved: string) {
  const [salt, hash] = saved.split(':');
  return timingSafeEqual(scryptSync(password, salt, 64), Buffer.from(hash, 'hex'));
}

export function openDatabase(path = resolve('data/hasaki-bac-ninh.sqlite')) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL;');
  db.exec(schema);

  function transaction<T>(fn: () => T): T {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  function rows<T>(table: string) {
    return db
      .prepare(`SELECT data FROM ${table} ORDER BY rowid`)
      .all()
      .map((row) => JSON.parse(String(row.data)) as T);
  }
  function documents<T>(table: string): Record<string, T> {
    return Object.fromEntries(
      db
        .prepare(`SELECT actor, data FROM ${table}`)
        .all()
        .map((row) => [row.actor, JSON.parse(String(row.data)) as T]),
    );
  }
  function read(): ShopData {
    return {
      groups: rows('catalog_groups'),
      brands: rows('brands'),
      customerLogins: Object.fromEntries(
        db
          .prepare('SELECT actor, login FROM credentials')
          .all()
          .map((row) => [row.actor, row.login]),
      ),
      profiles: rows('profiles'),
      products: rows('products'),
      skus: rows('skus'),
      coupons: rows('coupons'),
      combos: rows('combos'),
      activities: rows('activity'),
      favorites: documents('favorites'),
      carts: documents('carts'),
      orders: rows('orders'),
      payments: rows('payments'),
      returns: rows('returns'),
      reviews: rows('reviews'),
      tickets: rows('tickets'),
    };
  }

  function sync<T>(
    table: string,
    columns: string[],
    next: T[],
    previous: T[],
    keys: (item: T, i: number) => SQLInputValue[],
  ) {
    const prior = new Map(previous.map((item, index) => [keys(item, index)[0], JSON.stringify(item)]));
    const statement = db.prepare(
      `INSERT INTO ${table} (${columns.join(',')},data) VALUES (${columns.map(() => '?').join(',')},?) ON CONFLICT(${columns[0]}) DO UPDATE SET data=excluded.data`,
    );
    for (const [index, item] of next.entries()) {
      const values = keys(item, index);
      const payload = JSON.stringify(item);
      if (prior.get(values[0]) !== payload) statement.run(...values, payload);
    }
  }
  function save(data: ShopData, before?: ShopData) {
    sync('catalog_groups', ['id'], data.groups, before?.groups ?? [], (item) => [item.id]);
    sync('brands', ['id'], data.brands, before?.brands ?? [], (item) => [item.id]);
    sync('profiles', ['id'], data.profiles, before?.profiles ?? [], (item) => [item.id]);
    sync('products', ['id'], data.products, before?.products ?? [], (item) => [item.id]);
    sync('skus', ['id', 'product_id'], data.skus, before?.skus ?? [], (item) => [item.id, item.productId]);
    sync('coupons', ['code'], data.coupons, before?.coupons ?? [], (item) => [item.code]);
    sync('combos', ['id'], data.combos, before?.combos ?? [], (item) => [item.id]);
    const insert = db.prepare('INSERT INTO activity(product_id, actor, data) VALUES (?, ?, ?)');
    for (const event of data.activities.slice(before?.activities.length ?? 0))
      insert.run(event.productId, event.userId, JSON.stringify(event));
    for (const table of ['favorites', 'carts'] as const) {
      const put = db.prepare(
        `INSERT INTO ${table} VALUES (?, ?) ON CONFLICT(actor) DO UPDATE SET data=excluded.data`,
      );
      for (const [actor, list] of Object.entries(data[table])) {
        const payload = JSON.stringify(list);
        if (payload !== JSON.stringify(before?.[table][actor])) put.run(actor, payload);
      }
    }
    sync('orders', ['id', 'actor', 'request_key'], data.orders, before?.orders ?? [], (item) => [
      item.id,
      item.actor,
      item.requestKey,
    ]);
    sync('payments', ['order_id'], data.payments, before?.payments ?? [], (item) => [item.orderId]);
    sync('returns', ['id', 'order_id', 'sku_id'], data.returns, before?.returns ?? [], (item) => [
      item.id,
      item.orderId,
      item.skuId,
    ]);
    sync('reviews', ['id', 'order_id', 'product_id'], data.reviews, before?.reviews ?? [], (item) => [
      `${item.orderId}:${item.productId}`,
      item.orderId,
      item.productId,
    ]);
    sync('tickets', ['id', 'order_id'], data.tickets, before?.tickets ?? [], (item) => [
      item.id,
      item.orderId,
    ]);
    if (before) {
      removeDropped('skus', 'id', before.skus, data.skus, (item) => item.id);
      removeDropped('products', 'id', before.products, data.products, (item) => item.id);
      removeDropped('coupons', 'code', before.coupons, data.coupons, (item) => item.code);
      removeDropped('catalog_groups', 'id', before.groups, data.groups, (item) => item.id);
      removeDropped('brands', 'id', before.brands, data.brands, (item) => item.id);
    }
  }

  function removeDropped<T>(table: string, column: string, before: T[], next: T[], key: (item: T) => string) {
    const retained = new Set(next.map(key));
    const remove = db.prepare(`DELETE FROM ${table} WHERE ${column}=?`);
    for (const item of before) if (!retained.has(key(item))) remove.run(key(item));
  }

  transaction(() => {
    const exists = db.prepare("SELECT 1 FROM metadata WHERE key='seed-v1'").get();
    const metadata = db.prepare('INSERT INTO metadata VALUES (?)');
    if (!exists) {
      save(createSeed());
      const add = db.prepare('INSERT INTO credentials VALUES (?, ?, ?)');
      for (const user of ['demo-001', 'demo-002', 'admin-demo'])
        add.run(user, user, hashPassword(demoPassword));
      metadata.run('seed-v1');
      metadata.run('catalog-v2');
      metadata.run('content-v3');
    } else if (!db.prepare("SELECT 1 FROM metadata WHERE key='catalog-v2'").get()) {
      const before = read();
      const brands = legacyBrands(before.products);
      const byName = new Map(brands.map((brand) => [brand.name, brand.id]));
      save(
        {
          ...before,
          groups: initialGroups,
          brands,
          products: before.products.map((product) => ({ ...product, brandId: byName.get(product.brand) })),
        },
        before,
      );
      metadata.run('catalog-v2');
    }
    if (!db.prepare("SELECT 1 FROM metadata WHERE key='content-v3'").get()) {
      const update = db.prepare(
        `UPDATE products SET data=json_set(data, '$.description', ?) WHERE id=? AND json_extract(data, '$.description')=?`,
      );
      for (const seed of seedProducts) {
        const original = `${seed.name} ${seed.size} thuộc danh mục ${categoryName(seed.category).toLowerCase()}. Thông tin và hình ảnh minh họa dùng cho trải nghiệm mua sắm mô phỏng.`;
        update.run(seed.description, seed.id, original);
      }
      metadata.run('content-v3');
    }
    if (!db.prepare("SELECT 1 FROM metadata WHERE key='combos-v4'").get()) {
      const add = db.prepare('INSERT OR IGNORE INTO combos(id, data) VALUES (?, ?)');
      const present = new Set(db.prepare('SELECT id FROM products').all().map((row) => row.id));
      for (const combo of defaultCombos()) {
        combo.pools = combo.pools.map((pool) => pool.filter((id) => present.has(id)));
        add.run(combo.id, JSON.stringify(combo));
      }
      metadata.run('combos-v4');
    }
  });

  function issueSession(actor: string) {
    const token = randomBytes(32).toString('hex');
    db.prepare('DELETE FROM sessions WHERE expires_at<=?').run(Date.now());
    db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(hashToken(token), actor, Date.now() + day);
    return { token, actor };
  }
  function actorFor(token: string) {
    if (!/^[a-f0-9]{64}$/.test(token)) return null;
    const row = db
      .prepare('SELECT actor FROM sessions WHERE hash=? AND expires_at>?')
      .get(hashToken(token), Date.now());
    return row ? String(row.actor) : null;
  }
  function login(id: string, password: string) {
    const row = db
      .prepare(
        'SELECT actor, secret, profiles.data AS profile FROM credentials JOIN profiles ON profiles.id=credentials.actor WHERE login=?',
      )
      .get(id);
    if (!row || !verify(password, String(row.secret)))
      throw new ShopError('Sai tài khoản hoặc mật khẩu.', 401);
    if ((JSON.parse(String(row.profile)) as Profile).locked)
      throw new ShopError('Tài khoản đã bị khóa.', 403);
    return issueSession(String(row.actor));
  }
  function register(id: string, name: string, password: string) {
    return transaction(() => {
      if (db.prepare('SELECT 1 FROM credentials WHERE login=?').get(id))
        throw new ShopError('Tên tài khoản đã được dùng.', 409);
      const profile: Profile = {
        id: `customer-${randomUUID()}`,
        name,
        concerns: [],
        description: 'Tài khoản thử trên máy',
        role: 'customer',
      };
      db.prepare('INSERT INTO profiles VALUES (?, ?)').run(profile.id, JSON.stringify(profile));
      db.prepare('INSERT INTO credentials VALUES (?, ?, ?)').run(id, profile.id, hashPassword(password));
      return issueSession(profile.id);
    });
  }
  function isAdmin(actor: string | null) {
    return Boolean(actor && db.prepare(`SELECT 1 FROM profiles WHERE id=? AND data->>'role'='admin'
      AND coalesce(data->>'locked', 0)=0`).get(actor));
  }

  function productImage(id: string, revision: string, actor: string | null) {
    const row = db.prepare(`SELECT img.bytes, p.data->>'active' AND g.data->>'active' AND b.data->>'active' AS visible
      FROM product_images img JOIN products p ON img.product_id=p.id
      LEFT JOIN catalog_groups g ON g.id=p.data->>'category'
      LEFT JOIN brands b ON b.id=p.data->>'brandId'
      WHERE img.product_id=? AND img.revision=?`).get(id, revision);
    return row && (row.visible || isAdmin(actor)) ? (row.bytes as Uint8Array) : undefined;
  }

  return {
    db,
    read,
    login,
    register,
    actorFor,
    isAdmin,
    productImage,
    logout: (token: string) => db.prepare('DELETE FROM sessions WHERE hash=?').run(hashToken(token)),
    startGuest: () => issueSession(`guest-${randomUUID()}`),
    state: (actor: string) => viewShop(read(), actor, clock()),
    lookup: (id: string, lookup: string) => lookupOrder(read(), id, lookup),
    apply: (actor: string, action: Action, image?: Buffer | null) =>
      transaction(() => {
        const before = read();
        const state = structuredClone(before);
        const now = clock();
        const revision = image ? randomUUID() : image;
        const result = perform(state, actor, action, now, randomUUID, revision);
        save(state, before);
        if (action.type === 'saveProduct' && image !== undefined) {
          if (image) {
            db.prepare(`INSERT INTO product_images(product_id, revision, bytes) VALUES (?, ?, ?)
              ON CONFLICT(product_id) DO UPDATE SET revision=excluded.revision, bytes=excluded.bytes`)
              .run(action.product.id, revision!, image);
          } else {
            db.prepare('DELETE FROM product_images WHERE product_id=?').run(action.product.id);
          }
        }
        if (action.type === 'customerLock' && action.locked)
          db.prepare('DELETE FROM sessions WHERE actor=?').run(action.id);
        return { ...result, state: viewShop(state, actor, now) };
      }),
    close: () => db.close(),
  };
}
