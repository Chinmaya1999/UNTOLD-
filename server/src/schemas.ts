import { z } from 'zod';

const text = (max = 4000) => z.string().trim().max(max);
const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase words separated by hyphens').max(80);
const money = z.number().int().min(0).max(100_000_000);
const url = z.string().max(600).regex(/^($|\/(?!\/)|https:\/\/)/, 'Use a site path or an https URL');

export const email = z.string().trim().toLowerCase().pipe(z.email()).pipe(z.string().max(200));
export const password = z.string().min(10, 'Use at least 10 characters').max(72);

export const cartLines = z.array(z.object({ slug, colour: text(60), size: text(30), qty: z.number().int().min(1).max(20) })).max(40);
export const quoteBody = z.object({ lines: cartLines, couponCode: text(40).nullish(), shippingId: text(40).nullish() });
export const address = z.object({
  name: text(120).min(2), line1: text(200).min(3), line2: text(200).optional(), city: text(100).min(2),
  region: text(100).optional(), postcode: text(30).optional(), country: z.string().length(2).toUpperCase(), phone: text(40).min(6),
});
export const checkoutBody = quoteBody.extend({ email, shippingAddress: address, billingAddress: address.nullish() });

export const productBody = z.object({
  slug, name: text(120).min(1), category: text(60), collections: z.array(slug).max(10),
  status: z.enum(['draft', 'published']), memberOnly: z.boolean(),
  description: text(), story: text(), composition: text(300), gsm: z.number().int().positive().nullable(), fit: text(300), care: text(),
  styleCode: text(200), cataloguePages: z.array(z.number().int()).max(20),
  price: money.nullable(), compareAtPrice: money.nullable(),
  colours: z.array(z.object({ key: slug, name: text(60).min(1), hex: z.string().regex(/^#[0-9a-fA-F]{6}$/), images: z.array(z.object({ url, view: text(40), kind: z.enum(['mockup', 'photo', 'campaign']) })).max(30) })).max(30),
  sizes: z.array(text(30).min(1)).max(20),
  variants: z.array(z.object({ sku: text(60).min(1), colour: slug, size: text(30).min(1), stock: z.number().int().min(0).max(1_000_000) })).max(400),
  spinFrames: z.array(url).max(120), video: url,
  hotspots: z.array(z.object({ image: url, x: z.number().min(0).max(100), y: z.number().min(0).max(100), title: text(80), body: text(400) })).max(30),
  featured: z.boolean(), newArrival: z.boolean(), sort: z.number().int(), internalNotes: text().optional(),
}).superRefine((p, ctx) => {
  const skus = new Set<string>(), combos = new Set<string>();
  p.variants.forEach((v, i) => {
    const combo = `${v.colour}|${v.size}`;
    if (skus.has(v.sku)) ctx.addIssue({ code: 'custom', path: ['variants', i, 'sku'], message: 'Duplicate SKU' });
    if (combos.has(combo)) ctx.addIssue({ code: 'custom', path: ['variants', i], message: 'Duplicate colour and size' });
    if (!p.colours.some((c) => c.key === v.colour)) ctx.addIssue({ code: 'custom', path: ['variants', i, 'colour'], message: 'Unknown colour' });
    if (!p.sizes.includes(v.size)) ctx.addIssue({ code: 'custom', path: ['variants', i, 'size'], message: 'Size is not in the size list' });
    skus.add(v.sku); combos.add(combo);
  });
});

export const collectionBody = z.object({
  slug, number: z.number().int(), name: text(120).min(1), tagline: text(200), intro: text(),
  layout: z.enum(['minimal', 'elevated', 'typographic', 'gallery', 'duo', 'psychedelic', 'detail', 'carousel']),
  theme: z.object({ bg: z.string().regex(/^#[0-9a-fA-F]{6}$/), fg: z.string().regex(/^#[0-9a-fA-F]{6}$/), accent: z.string().regex(/^#[0-9a-fA-F]{6}$/) }),
  hero: url, video: url, status: z.enum(['draft', 'published']), productOrder: z.array(slug).max(200),
});

export const couponBody = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,40}$/), type: z.enum(['percent', 'fixed']), value: money,
  minSubtotal: money, maxUses: z.number().int().positive().nullable(), expiresAt: z.coerce.date().nullable(), active: z.boolean(), membersOnly: z.boolean(),
}).refine((c) => c.type !== 'percent' || c.value <= 100, { message: 'Percentage cannot exceed 100', path: ['value'] });

export const settingsBody = z.object({
  currency: z.string().regex(/^(AED|USD|EUR|GBP|INR|SAR|SGD|AUD|CAD|CHF)$/, 'Unsupported currency'),
  taxRate: z.number().min(0).max(50).nullable(), taxLabel: text(40), pricesIncludeTax: z.boolean(),
  shippingCountries: z.array(z.string().length(2).toUpperCase()).max(250),
  shippingMethods: z.array(z.object({ id: slug, name: text(80).min(1), price: money, freeOver: money.nullable(), eta: text(80) })).max(10),
  shippingPolicy: text(10000), returnPolicy: text(10000),
  sizeGuide: z.array(z.object({ category: text(60), unit: text(20), columns: z.array(text(40)).max(10), rows: z.array(z.array(text(40)).max(10)).max(30) })).max(20),
  lowStockThreshold: z.number().int().min(0).max(1000),
});

export const contentBodies = {
  home: z.object({ heroEyebrow: text(120), heroTitle: text(120), heroText: text(400), heroImages: z.array(url).max(8), heroVideo: url, editorialTitle: text(200), editorialBody: text(), editorialImages: z.array(url).max(8), campaignTitle: text(200), campaignText: text(600), campaignImage: url, announcement: text(200), featuredTitle: text(120) }),
  navigation: z.object({ menuImage: url, menuCaption: text(200) }),
  footer: z.object({ statement: text(300), contactEmail: text(200), instagram: url, newsletterTitle: text(120), newsletterText: text(400) }),
  stories: z.object({ items: z.array(z.object({ slug, title: text(120), quote: text(600), body: text(8000), images: z.array(url).max(8), products: z.array(slug).max(20) })).max(60) }),
  society: z.object({ title: text(120), intro: text(2000), benefits: z.array(text(200)).max(12) }),
};
