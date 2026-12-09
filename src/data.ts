import {
  adminProfile,
  createSeed,
  guestProfile,
  lookupOrder,
  perform,
  ShopError,
  viewShop,
  type Action,
  type ShopView,
} from '../shared/commerce';
import { seedEnd, seedProfiles } from '../shared/seed';

export const isPages = import.meta.env.MODE === 'pages';
export const sampleProfiles = seedProfiles.slice(0, 2);
export const image = (key: string) => `${import.meta.env.BASE_URL}images/${key}.webp`;
const memory = isPages ? createSeed() : null;
let actor = guestProfile.id;

async function api<T>(path: string, data?: unknown): Promise<T> {
  const response = await fetch(
    `/api/${path}`,
    data === undefined
      ? undefined
      : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) },
  );
  const result = await response.json();
  if (!response.ok) throw new ShopError(result.message ?? 'Thao tác thất bại.', response.status);
  return result;
}
const now = () => Math.max(seedEnd + 1, Date.now());
export async function getState() {
  return memory ? viewShop(memory, actor, now()) : api<ShopView>('state');
}
export async function login(id: string, password: string) {
  return api<ShopView>('login', { id, password });
}
export async function register(id: string, name: string, password: string) {
  return api<ShopView>('register', { id, name, password });
}
export async function choose(id: string | null) {
  if (memory) {
    const selected = memory.profiles.find(
      (profile) =>
        profile.id === id &&
        (profile.id === adminProfile.id || Object.hasOwn(memory.customerLogins, profile.id)),
    );
    if (selected?.locked) throw new ShopError('Tài khoản đã bị khóa.', 403);
    actor = selected?.id ?? guestProfile.id;
    return getState();
  }
  return id ? login(id, 'BacNinhDemo26') : api<ShopView>('logout', {});
}
export async function act(action: Action): Promise<{ orderId?: string; state: ShopView }> {
  if (!memory) return api('action', action);
  const result = perform(memory, actor, action, now(), () => crypto.randomUUID());
  return { ...result, state: viewShop(memory, actor, now()) };
}
export async function lookup(id: string, key: string): Promise<ReturnType<typeof lookupOrder>> {
  return memory ? lookupOrder(memory, id, key) : api('lookup', { id, lookup: key });
}
