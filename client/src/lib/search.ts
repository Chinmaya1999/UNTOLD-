import type { Collection, Product } from '../../../shared/types.ts';

/** Every word of the query must appear somewhere in the piece's searchable text. */
export function matches(p: Product, query: string, collections: Collection[]) {
  const hay = [p.name, p.category, p.fit, p.composition, p.styleCode, ...p.colours.map((c) => c.name), ...p.sizes, ...collections.filter((c) => p.collections.includes(c.slug)).map((c) => c.name)]
    .join(' ').toLowerCase().replace(/-/g, ' ');
  return query.toLowerCase().replace(/-/g, ' ').split(/\s+/).filter(Boolean).every((w) => hay.includes(w));
}
export const orderIn = (c: Collection, products: Product[]) => {
  const rank = (s: string) => { const i = c.productOrder.indexOf(s); return i < 0 ? c.productOrder.length : i; };
  return products.filter((p) => p.collections.includes(c.slug)).sort((a, b) => rank(a.slug) - rank(b.slug) || a.sort - b.sort);
};
