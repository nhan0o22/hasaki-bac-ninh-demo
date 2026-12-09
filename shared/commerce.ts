import {
  categories,
  concerns,
  mockLocations,
  type Activity,
  type Concern,
  type Product,
  type Profile,
  type Sku,
} from './catalog';
import { rankProducts } from './recommend';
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
}
export interface Ticket {
  id: string;
  orderId: string;
  actor: string;
  topic: string;
  status: 'open' | 'closed';
}
export interface ShopData {
  products: Product[];
  skus: Sku[];
  profiles: Profile[];
  coupons: Coupon[];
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
export type Action =
  | { type: 'view' | 'favorite'; id: string }
  | { type: 'cart'; id: string; quantity: number }
  | { type: 'preferences'; values: Concern[] }
  | ({ type: 'checkout' } & Checkout)
  | { type: 'cancel'; id: string }
  | { type: 'status'; id: string; status: Status }
  | { type: 'return'; id: string; skuId: string; quantity: number; reason: string }
  | { type: 'returnStatus'; id: string; status: ReturnStatus }
  | { type: 'review'; id: string; productId: string; rating: number; text: string }
  | { type: 'ticket'; id: string; topic: string }
  | { type: 'ticketClose'; id: string }
  | { type: 'saveProduct'; product: Product; skus: Sku[]; create: boolean }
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
  return {
    products: structuredClone(seedProducts),
    skus: structuredClone(seedSkus),
    profiles: structuredClone([...seedProfiles, adminProfile, guestProfile]),
    coupons: [
      { code: 'BACNINH10', percent: 10, minimum: 250000, active: true, expiresAt: null },
      { code: 'DEAL12', percent: 12, minimum: 350000, active: true, expiresAt: null },
    ],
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

export function availableProducts(data: Pick<ShopData, 'products' | 'skus'>) {
  return data.products
    .filter((product) => product.active)
    .map((product) => {
      const variants = data.skus.filter((sku) => sku.productId === product.id && sku.active);
      const price = Math.min(...variants.map((sku) => sku.price));
      return {
        ...product,
        price: variants.length ? price : product.price,
        formerPrice: product.formerPrice && product.formerPrice > price ? product.formerPrice : undefined,
        stock: variants.reduce((sum, sku) => sum + sku.stock, 0),
      };
    });
}

export function viewShop(data: ShopData, actor: string, now: number) {
  const profile = data.profiles.find((entry) => entry.id === actor) ?? null;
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
  return {
    profile: profile?.id === guestProfile.id || !profile ? null : profile,
    products,
    skus: data.skus.filter((sku) => sku.active && visible.has(sku.productId)),
    coupons: data.coupons.filter(
      (coupon) => coupon.active && (coupon.expiresAt === null || coupon.expiresAt > now),
    ),
    orders,
    returns: data.returns.filter((entry) => orderIds.has(entry.orderId)),
    payments: data.payments.filter((entry) => orderIds.has(entry.orderId)),
    reviews: data.reviews.filter((entry) => visible.has(entry.productId)),
    cart: Object.hasOwn(data.carts, actor) ? data.carts[actor] : [],
    favorites: Object.hasOwn(data.favorites, actor) ? data.favorites[actor] : [],
    tickets: data.tickets.filter((ticket) => admin || ticket.actor === actor),
    suggestions: rankProducts(
      products,
      events,
      profile?.role === 'customer' && profile.id !== guestProfile.id ? profile : null,
      'hybrid',
      rankingTime,
      12,
    ),
    popularIds: rankProducts(products, events, null, 'popular', rankingTime, products.length).map(
      (entry) => entry.product.id,
    ),
    admin: admin ? { products: data.products, skus: data.skus, coupons: data.coupons } : null,
  };
}
export type ShopView = ReturnType<typeof viewShop>;

export function quote(
  data: Pick<ShopData, 'products' | 'skus' | 'coupons'>,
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
    };
  });
  const subtotal = items.reduce((sum, line) => sum + line.price * line.quantity, 0);
  const coupon = rawCoupon.trim().toUpperCase();
  const match = data.coupons.find(
    (entry) => entry.code === coupon && entry.active && (entry.expiresAt === null || entry.expiresAt > now),
  );
  ensure(!coupon || match, 'Mã ưu đãi không hợp lệ hoặc đã hết hiệu lực.');
  ensure(!match || subtotal >= match.minimum, 'Đơn hàng chưa đủ mức tối thiểu để áp mã.');
  const discount = match ? Math.round((subtotal * match.percent) / 100) : 0;
  const fee = method === 'standard' && subtotal >= 249000 ? 0 : shipping[method].fee;
  return { items, subtotal, discount, fee, total: subtotal - discount + fee, coupon };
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
): { orderId?: string } {
  const profile = data.profiles.find((entry) => entry.id === actor);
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
        data.products.some((product) => product.id === action.id && product.active),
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
            data.products.some((p) => p.id === sku.productId && p.active) &&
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
      const result = quote(data, lines, action.coupon, action.shipping, now);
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
        payment.refundAmount = full
          ? order.total
          : Math.round(returnedSubtotal * (1 - order.discount / order.subtotal));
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
      else data.reviews[index] = review;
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
    case 'saveProduct': {
      requireAdmin();
      const p = action.product;
      ensure(
        p &&
          slug(p.id) &&
          text(p.name, 2, 120) &&
          text(p.brand, 2, 70) &&
          text(p.size, 1, 50) &&
          text(p.description, 3, 1000) &&
          categories.some((entry) => entry.id === p.category) &&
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
          !data.skus.some((entry) => entry.id === s.id && entry.productId !== p.id),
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
      const product = {
        id: p.id,
        name: p.name,
        brand: p.brand,
        size: p.size,
        description: p.description,
        category: p.category,
        concerns: [...new Set(p.concerns)],
        active: p.active,
        formerPrice: p.formerPrice,
        price,
        stock: action.skus.reduce((sum, s) => sum + s.stock, 0),
        createdAt: data.products[index]?.createdAt ?? now,
      };
      if (index === -1) data.products.push(product);
      else data.products[index] = product;
      data.skus = [
        ...data.skus.filter((s) => s.productId !== p.id),
        ...action.skus.map((s) => ({
          id: s.id,
          productId: p.id,
          name: s.name,
          price: s.price,
          stock: s.stock,
          active: s.active,
        })),
      ];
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
