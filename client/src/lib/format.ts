import type { Product } from '../../../shared/types.ts';

export const money = (minor: number, currency: string) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(minor / 100);
export const priceLabel = (p: Pick<Product, 'price'>, currency: string) => (p.price === null ? 'Price to be announced' : money(p.price, currency));
export const small = (url: string) => (url.endsWith('.webp') && !url.includes('@sm') ? url.replace(/\.webp$/, '@sm.webp') : url);
export const firstImage = (p: Product) => p.colours.find((c) => c.images.length)?.images[0]?.url ?? '';
export const isSoldOut = (p: Product) => p.price !== null && p.variants.length > 0 && p.variants.every((v) => v.stock === 0);
export const availability = (p: Product) => (p.price === null || !p.variants.length ? 'Coming soon' : isSoldOut(p) ? 'Sold out' : 'In stock');
export const kindLabel = { mockup: 'Design visualisation from the catalogue', photo: 'Product photograph', campaign: 'Campaign imagery' } as const;
