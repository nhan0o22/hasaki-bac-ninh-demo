import type { Activity, Product, Profile } from './catalog';
import { day } from './seed';

export type Strategy = 'popular' | 'content' | 'hybrid';
export interface Suggestion {
  product: Product;
  score: number;
  reason: string;
}
const weights = { view: 1, favorite: 3, cart: 4, purchase: 6 };

export function rankProducts(
  products: Product[],
  events: Activity[],
  profile: Profile | null,
  strategy: Strategy,
  now: number,
  limit = 10,
  excludeId?: string,
): Suggestion[] {
  const eligible = products.filter(
    (product) => product.active && product.stock > 0 && product.id !== excludeId,
  );
  const productsById = new Map(products.map((product) => [product.id, product]));
  const popularity = new Map<string, number>();
  const affinity = new Map<string, number>();
  for (const event of events) {
    const age = (now - event.at) / day;
    if (age < 0 || age > 60) continue;
    if (event.type === 'purchase')
      popularity.set(event.productId, (popularity.get(event.productId) ?? 0) + 1);
    if (!profile || event.userId !== profile.id) continue;
    const product = productsById.get(event.productId);
    if (!product) continue;
    const strength = weights[event.type] * (1 - age / 61);
    for (const key of [product.category, ...product.concerns])
      affinity.set(key, (affinity.get(key) ?? 0) + strength);
  }

  const maxPopular = Math.max(1, ...eligible.map((product) => popularity.get(product.id) ?? 0));
  const maxAffinity = Math.max(1, ...affinity.values());
  return eligible
    .map((product) => {
      const purchased = popularity.get(product.id) ?? 0;
      const pop = purchased / maxPopular;
      const interest = profile?.concerns.filter((concern) => product.concerns.includes(concern)) ?? [];
      const content = interest.length / Math.max(1, profile?.concerns.length ?? 0);
      const identity = [product.category, ...product.concerns];
      const behavior =
        identity.reduce((sum, key) => sum + (affinity.get(key) ?? 0) / maxAffinity, 0) / identity.length;
      if (!profile || strategy === 'popular' || (profile.concerns.length === 0 && affinity.size === 0)) {
        return {
          product,
          score: pop,
          reason: purchased ? 'Phổ biến trong lịch sử mua mô phỏng' : 'Sản phẩm còn hàng tại kho mô phỏng',
        };
      }
      if (strategy === 'content')
        return {
          product,
          score: content,
          reason: interest.length
            ? `Phù hợp nhu cầu ${interest.join(', ').toLowerCase()}`
            : 'Sản phẩm còn hàng để khám phá',
        };
      const score = 0.5 * content + 0.3 * behavior + 0.2 * pop;
      const reason = interest.length
        ? `Phù hợp nhu cầu ${interest.join(', ').toLowerCase()}`
        : behavior > 0
          ? 'Liên quan đến sản phẩm bạn đã tương tác'
          : purchased
            ? 'Phổ biến trong lịch sử mua mô phỏng'
            : 'Sản phẩm còn hàng để khám phá';
      return { product, score, reason };
    })
    .sort((a, b) => b.score - a.score || a.product.id.localeCompare(b.product.id))
    .slice(0, limit);
}

export function evaluate(products: Product[], profiles: Profile[], events: Activity[], cutoff: number) {
  const available = new Set(products.filter((p) => p.active && p.stock > 0).map((p) => p.id));
  const training = events.filter((event) => event.at < cutoff);
  const relevantByUser = new Map<string, Set<string>>();
  for (const event of events) {
    if (event.at < cutoff || event.type !== 'purchase' || !available.has(event.productId)) continue;
    const relevant = relevantByUser.get(event.userId) ?? new Set<string>();
    relevant.add(event.productId);
    relevantByUser.set(event.userId, relevant);
  }
  const eligible = profiles.filter((profile) => relevantByUser.has(profile.id));
  const strategies: Strategy[] = ['popular', 'content', 'hybrid'];
  return {
    cutoff,
    trainingCount: training.length,
    testCount: events.length - training.length,
    profiles: eligible.length,
    rows: strategies.map((strategy) => {
      let recall = 0;
      let ndcg = 0;
      for (const profile of eligible) {
        const relevant = relevantByUser.get(profile.id)!;
        const result = rankProducts(products, training, profile, strategy, cutoff, 10);
        const gains = result.map(({ product }, index) =>
          relevant.has(product.id) ? 1 / Math.log2(index + 2) : 0,
        );
        const ideal = Array.from(
          { length: Math.min(10, relevant.size) },
          (_, index) => 1 / Math.log2(index + 2),
        );
        recall += gains.filter(Boolean).length / relevant.size;
        ndcg += gains.reduce((sum, gain) => sum + gain, 0) / ideal.reduce((sum, gain) => sum + gain, 0);
      }
      return {
        strategy,
        recall: recall / Math.max(1, eligible.length),
        ndcg: ndcg / Math.max(1, eligible.length),
      };
    }),
  };
}
