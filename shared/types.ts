/** Types shared by the API and the web client. Money is always integer minor units. */
export type ImageKind = 'mockup' | 'photo' | 'campaign';
export interface ProductImage { url: string; view: string; kind: ImageKind }
export interface Colour { key: string; name: string; hex: string; images: ProductImage[] }
export interface Variant { sku: string; colour: string; size: string; stock: number }
export interface Hotspot { image: string; x: number; y: number; title: string; body: string }

export interface Product {
  slug: string; name: string; category: string; collections: string[];
  status: 'draft' | 'published'; memberOnly: boolean;
  description: string; story: string; composition: string; gsm: number | null; fit: string; care: string;
  styleCode: string; cataloguePages: number[];
  price: number | null; compareAtPrice: number | null;
  colours: Colour[]; sizes: string[]; variants: Variant[];
  spinFrames: string[]; video: string; hotspots: Hotspot[];
  featured: boolean; newArrival: boolean; sort: number;
  internalNotes?: string; updatedAt?: string;
}

export type CollectionLayout = 'minimal' | 'elevated' | 'typographic' | 'gallery' | 'duo' | 'psychedelic' | 'detail' | 'carousel';
export interface Collection {
  slug: string; number: number; name: string; tagline: string; intro: string; layout: CollectionLayout;
  theme: { bg: string; fg: string; accent: string };
  hero: string; video: string; status: 'draft' | 'published'; productOrder: string[];
}

export interface ShippingMethod { id: string; name: string; price: number; freeOver: number | null; eta: string }
export interface Settings {
  currency: string; taxRate: number | null; taxLabel: string; pricesIncludeTax: boolean;
  shippingCountries: string[]; shippingMethods: ShippingMethod[];
  shippingPolicy: string; returnPolicy: string;
  sizeGuide: { category: string; unit: string; columns: string[]; rows: string[][] }[];
  lowStockThreshold: number;
}

export interface CartLine { slug: string; colour: string; size: string; qty: number }
export interface QuoteLine extends CartLine {
  name: string; image: string; colourName: string; unitPrice: number | null; lineTotal: number | null;
  available: number; sku: string; issue: string | null;
}
export interface Quote {
  currency: string; lines: QuoteLine[]; subtotal: number; discount: number; couponCode: string | null; couponError: string | null;
  shipping: number | null; shippingId: string | null; tax: number | null; taxLabel: string; pricesIncludeTax: boolean;
  total: number | null; purchasable: boolean; blockers: string[];
}

export interface Address { name: string; line1: string; line2?: string; city: string; region?: string; postcode?: string; country: string; phone: string }
export type OrderStatus = 'pending_payment' | 'paid' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'return_requested' | 'returned' | 'refunded' | 'needs_review';

export const ROLES = ['customer', 'super_admin', 'store_manager', 'product_manager', 'order_manager', 'content_manager'] as const;
export type Role = (typeof ROLES)[number];
export type Permission = 'dashboard' | 'products' | 'collections' | 'orders' | 'customers' | 'content' | 'settings' | 'coupons' | 'media' | 'roles';
export const PERMISSIONS: Record<Role, Permission[]> = {
  customer: [],
  super_admin: ['dashboard', 'products', 'collections', 'orders', 'customers', 'content', 'settings', 'coupons', 'media', 'roles'],
  store_manager: ['dashboard', 'products', 'collections', 'orders', 'customers', 'content', 'settings', 'coupons', 'media'],
  product_manager: ['dashboard', 'products', 'collections', 'media'],
  order_manager: ['orders', 'customers'],
  content_manager: ['content', 'collections', 'media'],
};

export interface User { id: string; email: string; name: string; role: Role; member: boolean }

export interface SiteContent {
  home: {
    heroEyebrow: string; heroTitle: string; heroText: string; heroImages: string[]; heroVideo: string;
    editorialTitle: string; editorialBody: string; editorialImages: string[];
    campaignTitle: string; campaignText: string; campaignImage: string;
    announcement: string; featuredTitle: string;
  };
  navigation: { menuImage: string; menuCaption: string };
  footer: { statement: string; contactEmail: string; instagram: string; newsletterTitle: string; newsletterText: string };
  stories: { items: { slug: string; title: string; quote: string; body: string; images: string[]; products: string[] }[] };
  society: { title: string; intro: string; benefits: string[] };
}
