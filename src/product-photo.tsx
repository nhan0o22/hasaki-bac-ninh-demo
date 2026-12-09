import type { ComponentProps } from 'react';
import { categories, type Product } from '../shared/catalog';
import { catalogPhoto, image } from './data';

type PhotoProduct = Pick<Product, 'id' | 'category' | 'imageKey' | 'cover'>;

export function ProductPhoto({ product, ...props }: { product: PhotoProduct } & Omit<ComponentProps<'img'>, 'src' | 'onError'>) {
  const fallback = image(product.imageKey ?? (categories.some(({ id }) => id === product.category) ? product.category : 'face'));
  return <img {...props} src={catalogPhoto(product, fallback)} onError={(event) => {
    if (event.currentTarget.getAttribute('src') !== fallback) event.currentTarget.src = fallback;
  }} />;
}
