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

export type Category = (typeof categories)[number]['id'];
export const concerns = ['Cấp ẩm', 'Kiềm dầu', 'Làm dịu', 'Đều màu', 'Bảo vệ da', 'Phục hồi'] as const;
export type Concern = (typeof concerns)[number];

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: Category;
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

export const categoryName = (id: Category) => categories.find((category) => category.id === id)!.name;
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
