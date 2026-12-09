import { mkdirSync, writeFileSync } from 'node:fs';
import { categories } from '../shared/catalog';
import { cutoff, makeSeedActivities, seedProducts, seedProfiles, seedSkus } from '../shared/seed';

mkdirSync('data', { recursive: true });
writeFileSync(
  'data/dataset.json',
  JSON.stringify(
    {
      synthetic: true,
      cutoff,
      categories,
      products: seedProducts,
      skus: seedSkus,
      profiles: seedProfiles,
      activities: makeSeedActivities(),
    },
    null,
    2,
  ),
);
console.log('Đã xuất dữ liệu mô phỏng ra data/dataset.json.');
