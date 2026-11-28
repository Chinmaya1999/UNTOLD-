import type { CartLine, Product, Quote, QuoteLine, Settings } from '../../../shared/types.ts';

export interface CouponRule {
  code: string; type: 'percent' | 'fixed'; value: number; minSubtotal: number; maxUses: number | null; used: number;
  expiresAt: Date | null; active: boolean; membersOnly: boolean;
}
export interface QuoteInput {
  lines: CartLine[]; products: Product[]; settings: Settings; coupon?: CouponRule | null; couponCode?: string | null;
  shippingId?: string | null; member?: boolean; now?: Date;
}

export function couponProblem(c: CouponRule, subtotal: number, member: boolean, now: Date): string | null {
  if (!c.active) return 'This code is no longer active.';
  if (c.expiresAt && c.expiresAt < now) return 'This code has expired.';
  if (c.maxUses !== null && c.used >= c.maxUses) return 'This code has been fully redeemed.';
  if (c.membersOnly && !member) return 'This code is for UNTOLD Society members.';
  if (subtotal < c.minSubtotal) return 'Your bag does not meet the minimum for this code.';
  return null;
}

/** The single source of truth for cart arithmetic. The client never computes totals. */
export function buildQuote({ lines, products, settings, coupon, couponCode, shippingId, member = false, now = new Date() }: QuoteInput): Quote {
  // Merge duplicate lines first so stock is checked against the combined quantity.
  const merged = new Map<string, CartLine>();
  for (const l of lines) {
    const k = JSON.stringify([l.slug, l.colour, l.size]);
    const prev = merged.get(k);
    merged.set(k, prev ? { ...prev, qty: prev.qty + l.qty } : { ...l });
  }

  const quoted: QuoteLine[] = [...merged.values()].map((l) => {
    const p = products.find((x) => x.slug === l.slug && x.status === 'published' && (!x.memberOnly || member));
    const colour = p?.colours.find((c) => c.key === l.colour);
    const variant = p?.variants.find((v) => v.colour === l.colour && v.size === l.size);
    const available = variant?.stock ?? 0;
    let issue: string | null = null;
    if (!p) issue = 'This piece is no longer available.';
    else if (p.price === null) issue = 'Price not yet announced.';
    else if (!l.size) issue = p.sizes.length ? 'Choose a size.' : 'Sizes not yet announced.';
    else if (!variant) issue = 'This colour and size is not offered.';
    else if (available === 0) issue = 'Sold out.';
    else if (available < l.qty) issue = `Only ${available} left.`;
    const unitPrice = p?.price ?? null;
    return {
      ...l, name: p?.name ?? l.slug, colourName: colour?.name ?? l.colour, image: colour?.images[0]?.url ?? p?.colours[0]?.images[0]?.url ?? '',
      unitPrice, lineTotal: unitPrice === null ? null : unitPrice * l.qty, available, sku: variant?.sku ?? '', issue,
    };
  });

  const subtotal = quoted.reduce((s, l) => s + (l.issue ? 0 : l.lineTotal ?? 0), 0);

  let discount = 0, applied: string | null = null, couponError: string | null = null;
  if (couponCode) {
    couponError = coupon ? couponProblem(coupon, subtotal, member, now) : 'We do not recognise that code.';
    if (coupon && !couponError) {
      discount = coupon.type === 'percent' ? Math.round(subtotal * Math.min(coupon.value, 100) / 100) : Math.min(coupon.value, subtotal);
      applied = coupon.code;
    }
  }

  const method = settings.shippingMethods.find((m) => m.id === shippingId) ?? settings.shippingMethods[0];
  const goods = subtotal - discount;
  const shipping = method ? (method.freeOver !== null && goods >= method.freeOver ? 0 : method.price) : null;

  const rate = settings.taxRate;
  const gross = goods + (shipping ?? 0);
  const tax = rate === null ? null : Math.round(settings.pricesIncludeTax ? (gross * rate) / (100 + rate) : (gross * rate) / 100);
  const total = tax === null || shipping === null ? null : gross + (settings.pricesIncludeTax ? 0 : tax);

  const blockers: string[] = [];
  if (!quoted.length) blockers.push('Your bag is empty.');
  if (quoted.some((l) => l.issue)) blockers.push('Some pieces in your bag cannot be purchased yet.');
  if (shipping === null) blockers.push('Delivery options have not been configured.');
  if (tax === null) blockers.push('Tax has not been configured.');
  if (couponError) blockers.push('Remove or correct the discount code.');
  if (total !== null && total <= 0 && !blockers.length) blockers.push('Orders with a zero total cannot be paid online.');

  return {
    currency: settings.currency, lines: quoted, subtotal, discount, couponCode: applied, couponError,
    shipping, shippingId: method?.id ?? null, tax, taxLabel: settings.taxLabel, pricesIncludeTax: settings.pricesIncludeTax,
    total, purchasable: blockers.length === 0, blockers,
  };
}
