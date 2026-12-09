export const categories = [
  { id: 'face', name: 'Chăm sóc da mặt', icon: 'droplets' },
  { id: 'makeup', name: 'Trang điểm', icon: 'palette' },
  { id: 'body', name: 'Chăm sóc cơ thể', icon: 'flower' },
  { id: 'hair', name: 'Chăm sóc tóc và da đầu', icon: 'wind' },
  { id: 'personal', name: 'Chăm sóc cá nhân', icon: 'heart' },
  { id: 'perfume', name: 'Nước hoa', icon: 'sparkles' },
  { id: 'supplement', name: 'Thực phẩm chức năng', icon: 'pill' },
  { id: 'accessory', name: 'Phụ kiện làm đẹp', icon: 'brush' },
] as const;

export type Category = string;
export type CatalogAsset = (typeof categories)[number]['id'];
export interface CatalogGroup {
  id: string;
  name: string;
  asset: CatalogAsset;
  active: boolean;
}
export interface Brand {
  id: string;
  name: string;
  legacyName?: string;
  active: boolean;
}
export const initialGroups: CatalogGroup[] = categories.map(({ id, name }) => ({
  id,
  name,
  asset: id,
  active: true,
}));
export const concerns = ['Cấp ẩm', 'Kiềm dầu', 'Làm dịu', 'Đều màu', 'Bảo vệ da', 'Phục hồi'] as const;
export type Concern = (typeof concerns)[number];

export interface Product {
  id: string;
  name: string;
  brand: string;
  brandId?: string;
  category: Category;
  imageKey?: CatalogAsset;
  cover?: string;
  concerns: Concern[];
  size: string;
  description: string;
  price: number;
  formerPrice?: number;
  stock: number;
  active: boolean;
  createdAt?: number;
}

export interface Profile {
  id: string;
  name: string;
  description: string;
  concerns: Concern[];
  role: 'customer' | 'admin';
  locked?: boolean;
}

export interface Sku {
  id: string;
  productId: string;
  name: string;
  price: number;
  stock: number;
  active: boolean;
}

export type EventType = 'view' | 'favorite' | 'cart' | 'purchase';
export interface Activity {
  userId: string;
  productId: string;
  type: EventType;
  at: number;
}

export const categoryName = (id: Category) => categories.find((category) => category.id === id)?.name ?? id;
export const money = (value: number) => `${new Intl.NumberFormat('vi-VN').format(value)} ₫`;
export const mockLocations = ['Khu vực trung tâm Bắc Ninh', 'Khu vực Từ Sơn', 'Khu vực Quế Võ'] as const;

export function normalizeSearch(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/g, 'd')
    .trim();
}

export const brandKey = (name: string) =>
  normalizeSearch(name)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'brand';

export function legacyBrands(products: Product[]): Brand[] {
  const names = [...new Set(products.map((product) => product.brand))];
  const used = new Set<string>();
  return names.map((name) => {
    const prefix = brandKey(name).slice(0, 60);
    let id = prefix;
    for (let suffix = 2; used.has(id); suffix += 1) id = `${prefix}-${suffix}`;
    used.add(id);
    return { id, name, legacyName: name, active: true };
  });
}
