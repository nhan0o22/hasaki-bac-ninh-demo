import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type { Profile } from '../shared/catalog';
import {
  createSeed,
  lookupOrder,
  perform,
  ShopError,
  viewShop,
  type Action,
  type ShopData,
} from '../shared/commerce';
import { day, seedEnd } from '../shared/seed';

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
      profiles: rows('profiles'),
      products: rows('products'),
      skus: rows('skus'),
      coupons: rows('coupons'),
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
    sync('profiles', ['id'], data.profiles, before?.profiles ?? [], (item) => [item.id]);
    sync('products', ['id'], data.products, before?.products ?? [], (item) => [item.id]);
    sync('skus', ['id', 'product_id'], data.skus, before?.skus ?? [], (item) => [item.id, item.productId]);
    sync('coupons', ['code'], data.coupons, before?.coupons ?? [], (item) => [item.code]);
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
  }

  transaction(() => {
    if (db.prepare("SELECT 1 FROM metadata WHERE key='seed-v1'").get()) return;
    save(createSeed());
    const add = db.prepare('INSERT INTO credentials VALUES (?, ?, ?)');
    for (const user of ['demo-001', 'demo-002', 'admin-demo'])
      add.run(user, user, hashPassword(demoPassword));
    db.prepare('INSERT INTO metadata VALUES (?)').run('seed-v1');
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
    const row = db.prepare('SELECT actor, secret FROM credentials WHERE login=?').get(id);
    if (!row || !verify(password, String(row.secret)))
      throw new ShopError('Sai tài khoản hoặc mật khẩu.', 401);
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
  return {
    db,
    read,
    login,
    register,
    actorFor,
    logout: (token: string) => db.prepare('DELETE FROM sessions WHERE hash=?').run(hashToken(token)),
    startGuest: () => issueSession(`guest-${randomUUID()}`),
    state: (actor: string) => viewShop(read(), actor, clock()),
    lookup: (id: string, lookup: string) => lookupOrder(read(), id, lookup),
    apply: (actor: string, action: Action) =>
      transaction(() => {
        const before = read();
        const state = structuredClone(before);
        const now = clock();
        const result = perform(state, actor, action, now, randomUUID);
        save(state, before);
        return { ...result, state: viewShop(state, actor, now) };
      }),
    close: () => db.close(),
  };
}
