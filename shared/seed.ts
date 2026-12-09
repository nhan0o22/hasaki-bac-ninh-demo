import { categories, concerns, type Activity, type Product, type Profile, type Sku } from './catalog';

const descriptions = [
  [
    'Sữa Rửa Mặt Dịu Nhẹ Rau Má',
    'Nước Tẩy Trang Dịu Nhẹ',
    'Kem Chống Nắng Daily UV SPF50',
    'Kem Dưỡng Ẩm Ceramide',
    'Tinh Chất Hyaluronic B5',
  ],
  [
    'Son Kem Mịn Lì Velvet',
    'Son Dưỡng Có Màu Tint',
    'Phấn Phủ Kiềm Dầu',
    'Kem Nền Mỏng Nhẹ',
    'Má Hồng Dạng Kem',
  ],
  [
    'Sữa Dưỡng Thể Bơ Hạt Mỡ',
    'Sữa Tắm Gạo Non',
    'Sữa Dưỡng Thể Lô Hội',
    'Sữa Tắm Hoa Cúc',
    'Kem Dưỡng Thể Yến Mạch',
  ],
  ['Dầu gội Bưởi Non', 'Dầu gội Bồ Kết', 'Dầu xả Yến Mạch', 'Dầu gội Hương Thảo', 'Dầu xả Trà Xanh'],
  [
    'Bàn Chải Lông Mềm',
    'Kem Đánh Răng Bạc Hà',
    'Nước Súc Miệng Dịu Nhẹ',
    'Chỉ Nha Khoa',
    'Lăn Khử Mùi Tươi Mát',
  ],
  [
    'Nước Hoa Mùi Hoa Trắng',
    'Nước Hoa Hương Trà',
    'Nước Hoa Hương Gỗ',
    'Nước Hoa Hương Quýt',
    'Xịt Thơm Hương Cam',
  ],
  ['Combo Vitamin Mẫu', 'Viên Bổ Sung Mẫu', 'Bột Hoa Quả Mẫu', 'Combo Dinh Dưỡng Mẫu', 'Gói Bổ Sung Mẫu'],
  ['Bông Tẩy Trang Mềm', 'Mút Trang Điểm', 'Cọ Tán Phấn', 'Gương Gập Bỏ Túi', 'Túi Đựng Mỹ Phẩm'],
];
const sizes = [
  ['80 ml', '120 ml', '150 ml', '200 ml'],
  ['3 g', '5 g', '8 g', '12 g'],
  ['120 ml', '180 ml', '250 ml', '350 ml'],
  ['100 ml', '180 ml', '250 ml', '350 ml'],
  ['1 hộp', '2 hộp', '3 hộp', '4 hộp'],
  ['10 ml', '25 ml', '50 ml', '100 ml'],
  ['Gói A', 'Gói B', 'Gói C', 'Gói D'],
  ['Cỡ S', 'Cỡ M', 'Cỡ L', 'Bộ'],
];
const brands = [
  'Aurelia Lab',
  'Velora',
  'Minori Care',
  'Dermavie',
  'Hana Daily',
  'Lumière Botanics',
  'Meraki',
  'Essentia',
];

export const seedProducts: Product[] = categories.flatMap((category, group) =>
  Array.from({ length: 20 }, (_, i) => {
    const size = sizes[group][Math.floor(i / 5)];
    const price = (119 + group * 25 + Math.floor(i / 5) * 34 + (i % 5) * 8) * 1000;
    const name = descriptions[group][i % 5];
    return {
      id: `${category.id}-${String(i + 1).padStart(2, '0')}`,
      name,
      size,
      price,
      brand: brands[(group + i) % brands.length],
      category: category.id,
      formerPrice: i % 2 === 0 ? price + 72000 + group * 5000 : undefined,
      concerns: [
        ...new Set([
          concerns[(group * 2 + i) % concerns.length],
          concerns[(i * 3 + group + 2) % concerns.length],
        ]),
      ],
      description: `${name} ${size} thuộc danh mục ${category.name.toLowerCase()}. Thông tin và hình ảnh minh họa dùng cho trải nghiệm mua sắm mô phỏng.`,
      stock: i === 19 ? 0 : 10 + ((i * 7 + group * 11) % 63),
      active: true,
      createdAt: Date.UTC(2026, 0, 1 + i + group),
    };
  }),
);

export const seedSkus: Sku[] = seedProducts.flatMap((product) => [
  {
    id: `${product.id}-std`,
    productId: product.id,
    name: product.size,
    price: product.price,
    stock: product.stock,
    active: true,
  },
  {
    id: `${product.id}-duo`,
    productId: product.id,
    name: `Bộ đôi · ${product.size}`,
    price: Math.round((product.price * 1.72) / 1000) * 1000,
    stock: product.stock > 0 ? Math.floor(product.stock / 3) : 0,
    active: true,
  },
]);

export const seedProfiles: Profile[] = Array.from({ length: 200 }, (_, i) => {
  if (i === 0)
    return {
      id: 'demo-001',
      name: 'Linh',
      description: 'Da dầu · Ưu tiên kiềm dầu và làm dịu',
      concerns: ['Kiềm dầu', 'Làm dịu'],
      role: 'customer',
    };
  if (i === 1)
    return {
      id: 'demo-002',
      name: 'Minh',
      description: 'Da khô · Ưu tiên cấp ẩm và phục hồi',
      concerns: ['Cấp ẩm', 'Phục hồi'],
      role: 'customer',
    };
  return {
    id: `demo-${String(i + 1).padStart(3, '0')}`,
    name: `Hồ sơ ${i + 1}`,
    description: 'Hồ sơ mô phỏng',
    concerns: [concerns[i % 6], concerns[(i + 2) % 6]],
    role: 'customer',
  };
});

export const day = 86_400_000;
export const seedStart = Date.UTC(2026, 0, 1);
export const cutoff = seedStart + 80 * day;
export const seedEnd = seedStart + 100 * day;

function seededRandom(initial: number) {
  let state = initial;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function makeSeedActivities(): Activity[] {
  const random = seededRandom(3052026);
  const available = seedProducts.filter((product) => product.stock > 0);
  return seedProfiles.flatMap((profile, index) => {
    const matches = available.filter((product) =>
      product.concerns.some((concern) => profile.concerns.includes(concern)),
    );
    return Array.from({ length: 25 }, (_, step) => {
      const pool = random() < 0.74 ? matches : available;
      const product = pool[Math.floor(random() * pool.length)];
      const type =
        step % 4 === 0 ? 'purchase' : step % 5 === 0 ? 'cart' : step % 3 === 0 ? 'favorite' : 'view';
      const at = seedStart + (step * 4 + Math.floor(random() * 4)) * day + index * 60_000;
      return { userId: profile.id, productId: product.id, type, at };
    });
  });
}
