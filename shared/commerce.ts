import {
  categories,
  brandKey,
  initialGroups,
  legacyBrands,
  concerns,
  mockLocations,
  type Activity,
  type Brand,
  type CatalogGroup,
  type Concern,
  type Product,
  type Profile,
  type Sku,
} from './catalog';
import { rankProducts } from './recommend';
import { comboIds, defaultCombos, priceCombos, type AppliedCombo, type Combo } from './combos';
import { day, makeSeedActivities, seedEnd, seedProducts, seedProfiles, seedSkus } from './seed';

export const shipping = {
  standard: { label: 'Giao tiêu chuẩn', fee: 16000 },
  express: { label: 'Giao nhanh', fee: 29000 },
} as const;
export const statusLabels = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  shipping: 'Đang giao',
  delivered: 'Đã giao',
  cancelled: 'Đã hủy',
} as const;
export type Status = keyof typeof statusLabels;
export type Payment = 'cod' | 'online';
export type Shipping = keyof typeof shipping;
export const transitions: Record<Status, Status[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['shipping', 'cancelled'],
  shipping: ['delivered'],
  delivered: [],
  cancelled: [],
};
export const returnLabels = {
  requested: 'Chờ duyệt',
  approved: 'Đã duyệt',
  rejected: 'Đã từ chối',
  received: 'Đã nhận lại hàng',
} as const;
export type ReturnStatus = keyof typeof returnLabels;
export const returnTransitions: Record<ReturnStatus, ReturnStatus[]> = {
  requested: ['approved', 'rejected'],
  approved: ['received'],
  rejected: [],
  received: [],
};
export const returnReasons = ['Sản phẩm bị hư hỏng', 'Giao nhầm sản phẩm', 'Sản phẩm lỗi'] as const;
export const sampleRecipients = ['Khách mẫu Bắc Ninh', 'Khách mẫu Từ Sơn', 'Khách mẫu Quế Võ'] as const;
export const adminProfile: Profile = {
  id: 'admin-demo',
  name: 'Quản trị demo',
  description: 'Quản lý cửa hàng mô phỏng',
  concerns: [],
  role: 'admin',
};
export const guestProfile: Profile = {
  id: 'guest-demo',
  name: 'Khách vãng lai',
  description: 'Phiên mua hàng mẫu',
  concerns: [],
  role: 'customer',
};

export interface Coupon {
  code: string;
  percent: number;
  minimum: number;
  active: boolean;
  expiresAt: number | null;
}
export interface Line {
  skuId: string;
  quantity: number;
}
export interface OrderLine extends Line {
  productId: string;
  name: string;
  price: number;
  category: Product['category'];
  imageKey?: Product['imageKey'];
  discountAmount?: number;
}
export interface Checkout {
  key: string;
  coupon: string;
  destination: string;
  recipient: string;
  shipping: Shipping;
  payment: Payment;
  outcome: 'success' | 'fail';
}
export interface Quote {
  items: OrderLine[];
  subtotal: number;
  discount: number;
  comboDiscount?: number;
  couponDiscount?: number;
  appliedCombos?: AppliedCombo[];
  fee: number;
  total: number;
  coupon: string;
}
export interface Order extends Quote {
  id: string;
  actor: string;
  requestKey: string;
  lookup: string;
  destination: string;
  recipient: string;
  shipping: Shipping;
  payment: Payment;
  status: Status;
  history: { status: Status; at: number }[];
  createdAt: number;
}
export interface PaymentRecord {
  orderId: string;
  method: Payment;
  status: 'awaiting_cod' | 'paid' | 'void' | 'partial_refund' | 'refunded';
  refundAmount: number;
}
export interface ReturnRequest {
  id: string;
  orderId: string;
  skuId: string;
  quantity: number;
  reason: string;
  status: ReturnStatus;
  at: number;
}
export interface Review {
  orderId: string;
  productId: string;
  author: string;
  rating: number;
  text: string;
  hidden?: boolean;
}
export interface Ticket {
  id: string;
  orderId: string;
  actor: string;
  topic: string;
  status: 'open' | 'closed';
}
export interface ShopData {
  groups: CatalogGroup[];
  brands: Brand[];
  customerLogins: Record<string, string>;
  products: Product[];
  skus: Sku[];
  profiles: Profile[];
  coupons: Coupon[];
  combos: Combo[];
  activities: Activity[];
  favorites: Record<string, string[]>;
  carts: Record<string, Line[]>;
  orders: Order[];
  payments: PaymentRecord[];
  returns: ReturnRequest[];
  reviews: Review[];
  tickets: Ticket[];
}
export const supportTopics = ['Hỏi về giao hàng', 'Hỏi về ưu đãi', 'Hỏi về đổi trả'] as const;
export type ManagedItem = 'group' | 'brand' | 'product' | 'sku' | 'coupon';
export type Action =
  | { type: 'view' | 'favorite'; id: string }
  | { type: 'cart'; id: string; quantity: number }
  | { type: 'cartCombo'; id: Combo['id']; skuIds: string[] }
  | { type: 'saveCombo'; combo: Combo }
  | { type: 'preferences'; values: Concern[] }
  | ({ type: 'checkout' } & Checkout)
  | { type: 'cancel'; id: string }
  | { type: 'status'; id: string; status: Status }
  | { type: 'return'; id: string; skuId: string; quantity: number; reason: string }
  | { type: 'returnStatus'; id: string; status: ReturnStatus }
  | { type: 'review'; id: string; productId: string; rating: number; text: string }
  | { type: 'ticket'; id: string; topic: string }
  | { type: 'ticketClose'; id: string }
  | { type: 'saveGroup'; group: CatalogGroup; create: boolean }
  | { type: 'saveBrand'; brand: Brand; create: boolean }
  | { type: 'catalogVisibility'; kind: ManagedItem; id: string; active: boolean }
  | { type: 'deleteCatalogItem'; kind: ManagedItem; id: string }
  | { type: 'customerLock'; id: string; locked: boolean }
  | { type: 'reviewVisibility'; id: string; productId: string; hidden: boolean }
  | { type: 'saveProduct'; product: Product; skus: Sku[]; create: boolean; stockBefore?: Record<string, number> }
  | { type: 'setSkuStock'; id: string; stock: number; before: number }
  | { type: 'saveCoupon'; coupon: Coupon; create: boolean };

export class ShopError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}
function ensure(condition: unknown, message: string, status = 400): asserts condition {
  if (!condition) throw new ShopError(message, status);
}
const integer = (value: number, min: number, max: number) =>
  Number.isInteger(value) && value >= min && value <= max;
const text = (value: unknown, min: number, max: number) =>
  typeof value === 'string' && value.trim().length >= min && value.trim().length <= max;
const slug = (value: unknown) => typeof value === 'string' && /^[a-z0-9-]{2,70}$/.test(value);
const code = (value: unknown) => typeof value === 'string' && /^[A-Z0-9-]{2,24}$/.test(value);
const allowedConcerns = (value: unknown): value is Concern[] =>
  Array.isArray(value) && value.length <= concerns.length && value.every((entry) => concerns.includes(entry));

export function createSeed(): ShopData {
  const brands = legacyBrands(seedProducts);
  return {
    groups: structuredClone(initialGroups),
    brands,
    customerLogins: { 'demo-001': 'demo-001', 'demo-002': 'demo-002' },
    products: structuredClone(seedProducts).map((product) => ({
      ...product,
      brandId: brands.find((brand) => brand.name === product.brand)!.id,
    })),
    skus: structuredClone(seedSkus),
    profiles: structuredClone([...seedProfiles, adminProfile, guestProfile]),
    coupons: [
      { code: 'BACNINH10', percent: 10, minimum: 250000, active: true, expiresAt: null },
      { code: 'DEAL12', percent: 12, minimum: 350000, active: true, expiresAt: null },
    ],
    combos: defaultCombos(),
    activities: makeSeedActivities(),
    favorites: {},
    carts: {},
    orders: [],
    payments: [],
    returns: [],
    reviews: [],
    tickets: [],
  };
}

export function availableProducts(data: Pick<ShopData, 'products' | 'skus' | 'groups' | 'brands'>) {
  const groups = new Map(data.groups.filter((group) => group.active).map((group) => [group.id, group]));
  const brands = new Map(data.brands.filter((brand) => brand.active).map((brand) => [brand.id, brand]));
  return data.products
    .filter(
      (product) =>
        product.active &&
        groups.has(product.category) &&
        brands.has(product.brandId ?? brandKey(product.brand)),
    )
    .map((product) => {
      const variants = data.skus.filter((sku) => sku.productId === product.id && sku.active);
      const price = Math.min(...variants.map((sku) => sku.price));
      return {
        ...product,
        brand: brands.get(product.brandId ?? brandKey(product.brand))!.name,
        imageKey: groups.get(product.category)!.asset,
        price: variants.length ? price : product.price,
        formerPrice: product.formerPrice && product.formerPrice > price ? product.formerPrice : undefined,
        stock: variants.reduce((sum, sku) => sum + sku.stock, 0),
      };
    });
}

export function catalogReferences(data: ShopData) {
  const products = new Set(data.activities.map((event) => event.productId));
  for (const ids of Object.values(data.favorites)) for (const id of ids) products.add(id);
  const skus = new Set(
    Object.values(data.carts)
      .flat()
      .map((line) => line.skuId),
  );
  const coupons = new Set<string>();
  for (const order of data.orders) {
    if (order.coupon) coupons.add(order.coupon);
    for (const item of order.items) {
      products.add(item.productId);
      skus.add(item.skuId);
    }
  }
  for (const review of data.reviews) products.add(review.productId);
  for (const sku of data.skus) if (skus.has(sku.id)) products.add(sku.productId);
  return {
    group: new Set([
      ...data.products.map((product) => product.category),
      ...data.orders.flatMap((order) => order.items.map((item) => item.category)),
    ]),
    brand: new Set(data.products.map((product) => product.brandId ?? brandKey(product.brand))),
    product: products,
    sku: skus,
    coupon: coupons,
  };
}

function managedItems(data: ShopData, kind: ManagedItem) {
  switch (kind) {
    case 'group':
      return data.groups;
    case 'brand':
      return data.brands;
    case 'product':
      return data.products;
    case 'sku':
      return data.skus;
    case 'coupon':
      return data.coupons;
    default:
      throw new ShopError('Loại dữ liệu không hợp lệ.');
  }
}

function saveNamed<T extends Brand | CatalogGroup>(list: T[], item: T, create: boolean) {
  const index = list.findIndex((entry) => entry.id === item.id);
  ensure(
    typeof create === 'boolean' && create === (index === -1),
    create ? 'Mã đã tồn tại.' : 'Không tìm thấy mục.',
    409,
  );
  if (index === -1) list.push(item);
  else list[index] = item;
}

export function viewShop(data: ShopData, actor: string, now: number) {
  const profile = data.profiles.find((entry) => entry.id === actor && !entry.locked) ?? null;
  const admin = profile?.role === 'admin';
  const products = availableProducts(data);
  const visible = new Set(products.map((product) => product.id));
  const orders = data.orders.filter((order) => admin || order.actor === actor).reverse();
  const orderIds = new Set(orders.map((order) => order.id));
  const cancelled = new Set(
    data.orders
      .filter((order) => order.status === 'cancelled')
      .map((order) => `${order.actor}:${order.createdAt}`),
  );
  const events = data.activities
    .filter((event) => event.type !== 'purchase' || !cancelled.has(`${event.userId}:${event.at}`))
    .map((event) => (event.at < seedEnd ? { ...event, at: event.at + now - seedEnd } : event));
  const rankingTime = Math.max(now, data.orders.at(-1)?.createdAt ?? 0);
  const ranked = rankProducts(
    products, events, profile?.role === 'customer' && profile.id !== guestProfile.id ? profile : null,
    'hybrid', rankingTime, products.length,
  );
  return {
    profile: profile?.id === guestProfile.id || !profile ? null : profile,
    products,
    groups: data.groups.filter((group) => group.active),
    brands: data.brands.filter((brand) => brand.active),
    skus: data.skus.filter((sku) => sku.active && visible.has(sku.productId)),
    coupons: data.coupons.filter(
      (coupon) => coupon.active && (coupon.expiresAt === null || coupon.expiresAt > now),
    ),
    combos: data.combos.filter((combo) => combo.active),
    comboRankIds: ranked.map((entry) => entry.product.id),
    orders,
    returns: data.returns.filter((entry) => orderIds.has(entry.orderId)),
    payments: data.payments.filter((entry) => orderIds.has(entry.orderId)),
    reviews: data.reviews.filter((entry) => !entry.hidden && visible.has(entry.productId)),
    cart: Object.hasOwn(data.carts, actor) ? data.carts[actor] : [],
    favorites: Object.hasOwn(data.favorites, actor) ? data.favorites[actor] : [],
    tickets: data.tickets.filter((ticket) => admin || ticket.actor === actor),
    suggestions: ranked.slice(0, 12),
    popularIds: rankProducts(products, events, null, 'popular', rankingTime, products.length).map(
      (entry) => entry.product.id,
    ),
    admin: admin
      ? {
          products: data.products,
          skus: data.skus,
          coupons: data.coupons,
          combos: data.combos,
          groups: data.groups,
          brands: data.brands,
          reviews: data.reviews,
          customers: data.profiles
            .filter((entry) => entry.role === 'customer' && Object.hasOwn(data.customerLogins, entry.id))
            .map((entry) => ({
              id: entry.id,
              name: entry.name,
              login: data.customerLogins[entry.id],
              locked: Boolean(entry.locked),
            })),
          references: Object.fromEntries(
            Object.entries(catalogReferences(data)).map(([kind, ids]) => [kind, [...ids]]),
          ) as Record<ManagedItem, string[]>,
        }
      : null,
  };
}
export type ShopView = ReturnType<typeof viewShop>;

export function quote(
  data: Pick<ShopData, 'products' | 'skus' | 'coupons' | 'combos'>,
  lines: Line[],
  rawCoupon: string,
  method: Shipping,
  now: number,
): Quote {
  ensure(Object.hasOwn(shipping, method), 'Phương thức giao hàng không hợp lệ.');
  const items = lines.map((line) => {
    const sku = data.skus.find((entry) => entry.id === line.skuId);
    const product = data.products.find((entry) => entry.id === sku?.productId);
    ensure(
      sku?.active && product?.active && integer(line.quantity, 1, Math.min(99, sku.stock)),
      'Có biến thể đã hết hoặc thiếu hàng trong giỏ.',
      409,
    );
    return {
      ...line,
      productId: product.id,
      name: `${product.name} · ${sku.name}`,
      price: sku.price,
      category: product.category,
      imageKey: product.imageKey,
    };
  });
  const subtotal = items.reduce((sum, line) => sum + line.price * line.quantity, 0);
  const coupon = rawCoupon.trim().toUpperCase();
  const match = data.coupons.find(
    (entry) => entry.code === coupon && entry.active && (entry.expiresAt === null || entry.expiresAt > now),
  );
  ensure(!coupon || match, 'Mã ưu đãi không hợp lệ hoặc đã hết hiệu lực.');
  const { cart, applied } = priceCombos(items, data.combos);
  const eligible = cart.reduce((sum, line) => sum + line.remaining * line.price, 0);
  ensure(!match || eligible >= match.minimum, 'Hàng lẻ chưa đủ mức tối thiểu để áp mã ưu đãi.');
  const comboDiscount = applied.reduce((sum, combo) => sum + combo.discount, 0);
  let eligibleSoFar = 0;
  let couponDiscount = 0;
  const pricedItems = items.map((item, index) => {
    const line = cart[index];
    eligibleSoFar += line.remaining * line.price;
    const nextCouponDiscount = Math.round(eligibleSoFar * (match?.percent ?? 0) / 100);
    const discountAmount = line.discount + nextCouponDiscount - couponDiscount;
    couponDiscount = nextCouponDiscount;
    return { ...item, discountAmount };
  });
  const discount = comboDiscount + couponDiscount;
  const fee = method === 'standard' && subtotal >= 249000 ? 0 : shipping[method].fee;
  return { items: pricedItems, subtotal, discount, comboDiscount, couponDiscount, appliedCombos: applied,
    fee, total: subtotal - discount + fee, coupon };
}

export function lookupOrder(data: ShopData, rawId: string, rawLookup: string) {
  if (!text(rawId, 3, 40) || !text(rawLookup, 4, 30)) throw new ShopError('Nhập mã đơn và mã bảo mật.');
  const order = data.orders.find(
    (entry) => entry.id === rawId.trim().toUpperCase() && entry.lookup === rawLookup.trim().toUpperCase(),
  );
  ensure(order, 'Không tìm thấy đơn với hai mã đã nhập.', 404);
  const { actor, requestKey, lookup, ...summary } = order;
  return summary;
}

export function perform(
  data: ShopData,
  actor: string,
  action: Action,
  now: number,
  random: () => string,
  cover?: string | null,
): { orderId?: string } {
  const profile = data.profiles.find((entry) => entry.id === actor);
  ensure(!profile?.locked, 'Tài khoản đã bị khóa.', 403);
  const admin = profile?.role === 'admin';
  const getOrder = (id: string) => {
    const order = data.orders.find((entry) => entry.id === id && (admin || actor === entry.actor));
    ensure(order, 'Không tìm thấy đơn hàng.', 404);
    return order;
  };
  const getSku = (id: string) => {
    const sku = data.skus.find((entry) => entry.id === id);
    ensure(sku, 'Không tìm thấy biến thể.', 404);
    return sku;
  };
  const paymentOf = (id: string) => data.payments.find((entry) => entry.orderId === id)!;
  const record = (productId: string, type: Activity['type']) => {
    if (profile?.role === 'customer' && profile.id !== guestProfile.id)
      data.activities.push({ userId: actor, productId, type, at: now });
  };
  const requireAdmin = () => ensure(admin, 'Chức năng dành cho quản trị.', 403);
  const nextId = (prefix: string) => `${prefix}-${random().replaceAll('-', '').slice(0, 12).toUpperCase()}`;
  switch (action.type) {
    case 'view':
    case 'favorite': {
      ensure(
        availableProducts(data).some((product) => product.id === action.id),
        'Không tìm thấy sản phẩm.',
        404,
      );
      if (action.type === 'view') {
        record(action.id, 'view');
        return {};
      }
      const saved = (data.favorites[actor] ??= []);
      const index = saved.indexOf(action.id);
      if (index === -1) {
        saved.push(action.id);
        record(action.id, 'favorite');
      } else saved.splice(index, 1);
      return {};
    }
    case 'cart': {
      const sku = getSku(action.id);
      ensure(integer(action.quantity, 0, 99), 'Số lượng phải từ 0 đến 99.');
      ensure(
        action.quantity === 0 ||
          (sku.active &&
            availableProducts(data).some((p) => p.id === sku.productId) &&
            action.quantity <= sku.stock),
        'Số lượng vượt tồn kho của biến thể.',
        409,
      );
      const lines = (data.carts[actor] ??= []);
      const index = lines.findIndex((line) => line.skuId === sku.id);
      if (action.quantity > (lines[index]?.quantity ?? 0)) record(sku.productId, 'cart');
      if (action.quantity === 0 && index >= 0) lines.splice(index, 1);
      if (action.quantity > 0) {
        const line = { skuId: sku.id, quantity: action.quantity };
        if (index === -1) lines.push(line);
        else lines[index] = line;
      }
      return {};
    }
    case 'cartCombo': {
      const combo = data.combos.find((entry) => entry.active && entry.id === action.id);
      ensure(combo, 'Combo đã thay đổi hoặc ngừng áp dụng. Tải lại trang để xem gợi ý mới.', 409);
      ensure(Array.isArray(action.skuIds) && action.skuIds.length >= 1 && action.skuIds.length <= 3
        && action.skuIds.every(slug), 'Chọn từ 1 đến 3 món trong combo.');
      const available = new Map(availableProducts(data).map((product) => [product.id, product]));
      const lines = (Object.hasOwn(data.carts, actor) ? data.carts[actor] : []).map((line) => ({ ...line }));
      const steps = new Set<number>();
      const added: string[] = [];
      for (const id of action.skuIds) {
        const sku = getSku(id);
        const product = available.get(sku.productId);
        const step = combo.pools.findIndex((pool) => pool.includes(sku.productId));
        ensure(step !== -1 && !steps.has(step), 'Mỗi bước trong combo chỉ chọn một món.', 409);
        const line = lines.find((entry) => entry.skuId === sku.id);
        const quantity = (line?.quantity ?? 0) + 1;
        ensure(product && sku.active && quantity <= Math.min(99, sku.stock),
          `Không thể thêm ${product?.name ?? sku.name} (${sku.id}). Kiểm tra tồn kho và thử lại.`, 409);
        steps.add(step);
        added.push(sku.productId);
        if (line) line.quantity = quantity;
        else lines.push({ skuId: sku.id, quantity });
      }
      data.carts[actor] = lines;
      for (const id of added) record(id, 'cart');
      return {};
    }
    case 'preferences':
      ensure(
        profile?.role === 'customer' && profile.id !== guestProfile.id,
        'Chọn hồ sơ trước khi lưu sở thích.',
        401,
      );
      ensure(allowedConcerns(action.values), 'Nhu cầu không hợp lệ.');
      profile.concerns = [...new Set(action.values)];
      return {};
    case 'checkout': {
      ensure(text(action.key, 8, 70), 'Mã yêu cầu không hợp lệ.');
      const existing = data.orders.find((order) => order.actor === actor && order.requestKey === action.key);
      if (existing) return { orderId: existing.id };
      ensure(
        mockLocations.some((location) => location === action.destination) &&
          sampleRecipients.some((name) => name === action.recipient),
        'Chọn thông tin nhận hàng mẫu.',
      );
      ensure(action.payment === 'cod' || action.payment === 'online', 'Phương thức thanh toán không hợp lệ.');
      ensure(action.outcome === 'success' || action.outcome === 'fail', 'Kết quả thanh toán không hợp lệ.');
      ensure(text(action.coupon, 0, 24), 'Mã ưu đãi không hợp lệ.');
      const lines = data.carts[actor] ?? [];
      ensure(lines.length, 'Giỏ hàng đang trống.');
      const result = quote(
        { ...data, products: availableProducts(data) },
        lines,
        action.coupon,
        action.shipping,
        now,
      );
      ensure(
        action.payment !== 'online' || action.outcome === 'success',
        'Thanh toán mô phỏng thất bại. Giỏ hàng vẫn còn nguyên.',
        409,
      );
      const id = nextId('BN');
      const createdAt = Math.max(now, (data.orders.at(-1)?.createdAt ?? 0) + 1);
      data.orders.push({
        ...result,
        id,
        actor,
        requestKey: action.key,
        lookup: random().replaceAll('-', '').slice(0, 12).toUpperCase(),
        destination: action.destination,
        recipient: action.recipient,
        shipping: action.shipping,
        payment: action.payment,
        status: 'pending',
        history: [{ status: 'pending', at: createdAt }],
        createdAt,
      });
      data.payments.push({
        orderId: id,
        method: action.payment,
        status: action.payment === 'cod' ? 'awaiting_cod' : 'paid',
        refundAmount: 0,
      });
      for (const item of result.items) {
        getSku(item.skuId).stock -= item.quantity;
        if (profile?.role === 'customer' && profile.id !== guestProfile.id)
          data.activities.push({ userId: actor, productId: item.productId, type: 'purchase', at: createdAt });
      }
      data.carts[actor] = [];
      return { orderId: id };
    }
    case 'cancel':
    case 'status': {
      if (action.type === 'status') requireAdmin();
      const order = getOrder(action.id);
      const status = action.type === 'cancel' ? 'cancelled' : action.status;
      if (order.status === status) return {};
      ensure(
        transitions[order.status].includes(status) &&
          (action.type === 'status' || order.status === 'pending'),
        'Không thể chuyển trạng thái đơn.',
        409,
      );
      if (status === 'cancelled') {
        for (const item of order.items) getSku(item.skuId).stock += item.quantity;
        const payment = paymentOf(order.id);
        payment.refundAmount = payment.status === 'paid' ? order.total : 0;
        payment.status = payment.status === 'paid' ? 'refunded' : 'void';
      }
      if (status === 'delivered') paymentOf(order.id).status = 'paid';
      order.status = status;
      order.history.push({ status, at: now });
      return {};
    }
    case 'return': {
      const order = getOrder(action.id);
      ensure(order.actor === actor, 'Chỉ chủ đơn có thể gửi yêu cầu.', 403);
      const delivery = order.history.find((entry) => entry.status === 'delivered');
      ensure(
        order.status === 'delivered' && delivery && now - delivery.at <= 30 * day,
        'Đổi trả áp dụng trong 30 ngày sau khi giao.',
        409,
      );
      ensure(
        returnReasons.some((reason) => reason === action.reason),
        'Chọn lý do đổi trả.',
      );
      const item = order.items.find((entry) => entry.skuId === action.skuId);
      const reserved = data.returns
        .filter(
          (entry) =>
            entry.orderId === order.id && entry.skuId === action.skuId && entry.status !== 'rejected',
        )
        .reduce((total, entry) => total + entry.quantity, 0);
      ensure(
        item && integer(action.quantity, 1, item.quantity - reserved),
        'Số lượng yêu cầu vượt số lượng còn có thể trả.',
        409,
      );
      data.returns.push({
        id: nextId('RT'),
        orderId: order.id,
        skuId: item.skuId,
        quantity: action.quantity,
        reason: action.reason,
        status: 'requested',
        at: now,
      });
      return {};
    }
    case 'returnStatus': {
      requireAdmin();
      const entry = data.returns.find((entry) => entry.id === action.id);
      ensure(entry, 'Không tìm thấy yêu cầu đổi trả.', 404);
      if (entry.status === action.status) return {};
      ensure(
        returnTransitions[entry.status].includes(action.status),
        'Không thể chuyển trạng thái đổi trả.',
        409,
      );
      entry.status = action.status;
      if (entry.status === 'received') {
        getSku(entry.skuId).stock += entry.quantity;
        const order = getOrder(entry.orderId);
        const received = data.returns.filter((r) => r.orderId === order.id && r.status === 'received');
        const returnedSubtotal = received.reduce(
          (sum, returned) =>
            sum + returned.quantity * order.items.find((item) => item.skuId === returned.skuId)!.price,
          0,
        );
        const payment = paymentOf(order.id);
        const full = returnedSubtotal === order.subtotal;
        payment.status = full ? 'refunded' : 'partial_refund';
        const returnedDiscount = order.items.reduce((sum, item) => {
          const quantity = received.reduce((total, entry) => total + (entry.skuId === item.skuId ? entry.quantity : 0), 0);
          return sum + Math.round((item.discountAmount ?? 0) * quantity / item.quantity);
        }, 0);
        payment.refundAmount = full ? order.total : order.couponDiscount === undefined
          ? Math.round(returnedSubtotal * (1 - order.discount / order.subtotal))
          : returnedSubtotal - returnedDiscount;
      }
      return {};
    }
    case 'review': {
      const order = getOrder(action.id);
      ensure(
        order.actor === actor &&
          order.status === 'delivered' &&
          order.items.some((item) => item.productId === action.productId),
        'Chỉ chủ đơn đã giao có thể đánh giá.',
        403,
      );
      ensure(integer(action.rating, 1, 5) && text(action.text, 3, 500), 'Đánh giá không hợp lệ.');
      const review = {
        orderId: order.id,
        productId: action.productId,
        author: profile?.name ?? 'Khách mẫu',
        rating: action.rating,
        text: action.text.trim(),
      };
      const index = data.reviews.findIndex(
        (entry) => entry.orderId === review.orderId && entry.productId === review.productId,
      );
      if (index === -1) data.reviews.push(review);
      else data.reviews[index] = { ...review, hidden: data.reviews[index].hidden };
      return {};
    }
    case 'ticket': {
      const order = getOrder(action.id);
      ensure(order.actor === actor, 'Chỉ chủ đơn có thể gửi yêu cầu.', 403);
      ensure(
        supportTopics.some((topic) => topic === action.topic),
        'Chọn chủ đề hỗ trợ.',
      );
      data.tickets.push({ id: nextId('HT'), orderId: order.id, actor, topic: action.topic, status: 'open' });
      return {};
    }
    case 'ticketClose': {
      requireAdmin();
      const ticket = data.tickets.find((entry) => entry.id === action.id);
      ensure(ticket, 'Không tìm thấy yêu cầu hỗ trợ.', 404);
      ticket.status = 'closed';
      return {};
    }
    case 'saveGroup': {
      requireAdmin();
      const group = action.group;
      ensure(
        group &&
          slug(group.id) &&
          text(group.name, 2, 80) &&
          typeof group.active === 'boolean' &&
          categories.some((entry) => entry.id === group.asset),
        'Danh mục không hợp lệ.',
      );
      saveNamed(
        data.groups,
        { id: group.id, name: group.name.trim(), active: group.active, asset: group.asset },
        action.create,
      );
      return {};
    }
    case 'saveBrand': {
      requireAdmin();
      const brand = action.brand;
      ensure(
        brand && slug(brand.id) && text(brand.name, 2, 70) && typeof brand.active === 'boolean',
        'Thương hiệu không hợp lệ.',
      );
      const previous = data.brands.find((entry) => entry.id === brand.id);
      saveNamed(
        data.brands,
        { id: brand.id, name: brand.name.trim(), active: brand.active, legacyName: previous?.legacyName },
        action.create,
      );
      return {};
    }
    case 'catalogVisibility':
    case 'deleteCatalogItem': {
      requireAdmin();
      const list = managedItems(data, action.kind);
      const index = list.findIndex((entry) => ('code' in entry ? entry.code : entry.id) === action.id);
      ensure(index !== -1, 'Không tìm thấy mục.', 404);
      const item = list[index];
      if (action.type === 'catalogVisibility') {
        ensure(typeof action.active === 'boolean', 'Trạng thái không hợp lệ.');
        item.active = action.active;
        return {};
      }
      if (catalogReferences(data)[action.kind].has(action.id)) {
        item.active = false;
        return {};
      }
      if (
        action.kind === 'sku' &&
        'productId' in item &&
        data.skus.filter((entry) => entry.productId === item.productId).length === 1
      ) {
        item.active = false;
        return {};
      }
      if (action.kind === 'product') {
        data.skus = data.skus.filter((entry) => entry.productId !== action.id);
        for (const combo of data.combos) combo.pools = combo.pools.map((pool) => pool.filter((id) => id !== action.id));
      }
      list.splice(index, 1);
      return {};
    }
    case 'customerLock': {
      requireAdmin();
      const customer = data.profiles.find(
        (entry) =>
          entry.id === action.id && entry.role === 'customer' && Object.hasOwn(data.customerLogins, entry.id),
      );
      ensure(customer && typeof action.locked === 'boolean', 'Tài khoản khách không hợp lệ.', 404);
      customer.locked = action.locked;
      return {};
    }
    case 'reviewVisibility': {
      requireAdmin();
      const review = data.reviews.find(
        (entry) => entry.orderId === action.id && entry.productId === action.productId,
      );
      ensure(review && typeof action.hidden === 'boolean', 'Không tìm thấy đánh giá.', 404);
      review.hidden = action.hidden;
      return {};
    }
    case 'setSkuStock': {
      requireAdmin();
      const sku = getSku(action.id);
      ensure(integer(action.stock, 0, 100000) && Number.isInteger(action.before), 'Tồn kho không hợp lệ.');
      ensure(sku.stock === action.before, `Tồn kho hiện tại là ${sku.stock}. Mở lại để cập nhật.`, 409);
      const product = data.products.find((entry) => entry.id === sku.productId)!;
      sku.stock = action.stock;
      product.stock = data.skus.filter((entry) => entry.productId === product.id).reduce((sum, entry) => sum + entry.stock, 0);
      return {};
    }
    case 'saveProduct': {
      requireAdmin();
      const p = action.product;
      const brand =
        p &&
        data.brands.find(
          (entry) => entry.id === (p.brandId ?? (typeof p.brand === 'string' ? brandKey(p.brand) : '')),
        );
      ensure(
        p &&
          slug(p.id) &&
          text(p.name, 2, 120) &&
          brand &&
          text(p.size, 1, 50) &&
          text(p.description, 3, 1000) &&
          data.groups.some((entry) => entry.id === p.category) &&
          allowedConcerns(p.concerns) &&
          typeof p.active === 'boolean',
        'Thông tin sản phẩm không hợp lệ.',
      );
      const index = data.products.findIndex((entry) => entry.id === p.id);
      ensure(
        typeof action.create === 'boolean' && action.create === (index === -1),
        action.create ? 'Mã sản phẩm đã tồn tại.' : 'Không tìm thấy sản phẩm.',
        409,
      );
      ensure(
        Array.isArray(action.skus) && action.skus.length > 0 && action.skus.length <= 12,
        'Cần từ 1 đến 12 biến thể.',
      );
      const seen = new Set<string>();
      const currentSkus = new Map(data.skus.map((entry) => [entry.id, entry]));
      for (const s of action.skus) {
        ensure(
          s &&
            slug(s.id) &&
            s.productId === p.id &&
            !seen.has(s.id) &&
            text(s.name, 1, 60) &&
            integer(s.price, 1, 100000000) &&
            integer(s.stock, 0, 100000) &&
            typeof s.active === 'boolean',
          'Thông tin SKU không hợp lệ.',
        );
        ensure(
          !currentSkus.has(s.id) || currentSkus.get(s.id)!.productId === p.id,
          'Mã SKU đã thuộc sản phẩm khác.',
          409,
        );
        seen.add(s.id);
      }
      ensure(
        !data.skus.some((entry) => entry.productId === p.id && !seen.has(entry.id)),
        'Hãy ẩn biến thể để giữ lịch sử đơn.',
      );
      const price = Math.min(...action.skus.map((s) => s.price));
      ensure(
        p.formerPrice === undefined || integer(p.formerPrice, price + 1, 100000000),
        'Giá trước ưu đãi phải cao hơn giá bán.',
      );
      const nextSkus = action.skus.map((s) => {
        const current = currentSkus.get(s.id);
        let stock = s.stock;
        if (current && action.stockBefore) {
          const before = Object.hasOwn(action.stockBefore, s.id) ? action.stockBefore[s.id] : undefined;
          ensure(Number.isInteger(before), 'Biến thể đã thay đổi. Mở lại sản phẩm để cập nhật.', 409);
          if (stock === before) stock = current.stock;
          else ensure(current.stock === before, `Tồn SKU ${s.id} hiện là ${current.stock}. Mở lại để cập nhật.`, 409);
        }
        return { id: s.id, productId: p.id, name: s.name, price: s.price, stock, active: s.active };
      });
      const product = {
        id: p.id,
        name: p.name,
        brand: brand.name,
        brandId: brand.id,
        size: p.size,
        description: p.description,
        category: p.category,
        concerns: [...new Set(p.concerns)],
        active: p.active,
        formerPrice: p.formerPrice,
        price,
        stock: nextSkus.reduce((sum, s) => sum + s.stock, 0),
        createdAt: data.products[index]?.createdAt ?? now,
        cover: cover === null ? undefined : cover ?? data.products[index]?.cover,
      };
      if (index === -1) data.products.push(product);
      else data.products[index] = product;
      data.skus = [...data.skus.filter((s) => s.productId !== p.id), ...nextSkus];
      return {};
    }
    case 'saveCombo': {
      requireAdmin();
      const combo = action.combo;
      const index = combo && comboIds.includes(combo.id) ? data.combos.findIndex((entry) => entry.id === combo.id) : -1;
      const ids = new Set(data.products.map((product) => product.id));
      ensure(index >= 0 && text(combo.name, 2, 80) && integer(combo.percent, 1, 50) && typeof combo.active === 'boolean'
        && Array.isArray(combo.pools) && combo.pools.length === 3
        && combo.pools.every((pool) => Array.isArray(pool) && pool.length <= 40 && pool.every((id) => ids.has(id))),
        'Kiểm tra tên, mức giảm từ 1–50% và danh sách sản phẩm cho ba bước.');
      const assigned = combo.pools.flat();
      ensure(assigned.length === new Set(assigned).size, 'Mỗi sản phẩm chỉ được chọn cho một bước trong cùng combo.');
      data.combos[index] = { id: combo.id, name: combo.name.trim(), percent: combo.percent, active: combo.active, pools: combo.pools.map((pool) => [...pool]) };
      return {};
    }
    case 'saveCoupon': {
      requireAdmin();
      const c = action.coupon;
      ensure(
        c &&
          code(c.code) &&
          integer(c.percent, 1, 100) &&
          integer(c.minimum, 0, 100000000) &&
          typeof c.active === 'boolean' &&
          (c.expiresAt === null || integer(c.expiresAt, 0, 4102444800000)),
        'Thông tin mã giảm giá không hợp lệ.',
      );
      const index = data.coupons.findIndex((entry) => entry.code === c.code);
      ensure(
        typeof action.create === 'boolean' && action.create === (index === -1),
        action.create ? 'Mã ưu đãi đã tồn tại.' : 'Không tìm thấy mã.',
        409,
      );
      const coupon = {
        code: c.code,
        percent: c.percent,
        minimum: c.minimum,
        active: c.active,
        expiresAt: c.expiresAt,
      };
      if (index === -1) data.coupons.push(coupon);
      else data.coupons[index] = coupon;
      return {};
    }
    default:
      throw new ShopError('Thao tác không hợp lệ.');
  }
}
