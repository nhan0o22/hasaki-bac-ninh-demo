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
import type { Product } from '../shared/catalog';
import { seedEnd, seedProducts, seedProfiles } from '../shared/seed';

export const isPages = import.meta.env.MODE === 'pages';
export const sampleProfiles = seedProfiles.slice(0, 2);
export const image = (key: string) => `${import.meta.env.BASE_URL}images/${key}.webp`;
const seeded = new Set(seedProducts.map((product) => product.id));
const previews = new Map<string, string>();
export function catalogPhoto(product: Pick<Product, 'id' | 'cover'>, fallback: string) {
  if (product.cover) {
    if (isPages) {
      const preview = previews.get(product.cover);
      if (preview) return preview;
    } else {
      return `/api/product-images/${encodeURIComponent(product.id)}/${encodeURIComponent(product.cover)}`;
    }
  }
  return seeded.has(product.id) ? image(`products/${product.id}`) : fallback;
}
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
export async function act(action: Action, cover?: Blob | null): Promise<{ orderId?: string; state: ShopView }> {
  if (!memory) {
    if (action.type === 'saveProduct' && cover !== undefined) {
      return api('product-images/save', { action, image: cover ? await base64(cover) : null });
    }
    return api('action', action);
  }
  const id = action.type === 'saveProduct' ? action.product.id
    : action.type === 'deleteCatalogItem' && action.kind === 'product' ? action.id : undefined;
  const previous = id ? memory.products.find((product) => product.id === id)?.cover : undefined;
  const revision = cover ? crypto.randomUUID() : cover;
  const result = perform(memory, actor, action, now(), () => crypto.randomUUID(), revision);
  if (cover && revision) previews.set(revision, URL.createObjectURL(cover));
  if (previous && memory.products.find((product) => product.id === id)?.cover !== previous) {
    const url = previews.get(previous);
    if (url) URL.revokeObjectURL(url);
    previews.delete(previous);
  }
  return { ...result, state: viewShop(memory, actor, now()) };
}

function base64(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(new ShopError('Không đọc được ảnh.'));
    reader.readAsDataURL(blob);
  });
}

export async function getLinkedImage(url: string, signal: AbortSignal) {
  const response = await fetch('/api/product-images/import', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
    signal,
  });
  if (!response.ok) {
    const result = await response.json();
    throw new ShopError(result.message ?? 'Không tải được ảnh từ link.', response.status);
  }
  return response.blob();
}
export async function lookup(id: string, key: string): Promise<ReturnType<typeof lookupOrder>> {
  return memory ? lookupOrder(memory, id, key) : api('lookup', { id, lookup: key });
}
