import type { Spec } from './form.tsx';

const t = (key: string, label: string, hint?: string): Spec => ({ key, label, type: 'text', hint });
const a = (key: string, label: string, hint?: string): Spec => ({ key, label, type: 'area', hint });
const b = (key: string, label: string): Spec => ({ key, label, type: 'bool' });
const media = (key: string, label: string): Spec => ({ key, label, type: 'media' });
const money = (key: string, label: string, nullable = false): Spec => ({ key, label, type: 'money', nullable });
const num = (key: string, label: string, nullable = false): Spec => ({ key, label, type: 'number', nullable });
const status: Spec = { key: 'status', label: 'Status', type: 'select', options: ['draft', 'published'] };

export const productSpec: Spec[] = [
  t('name', 'Name'), t('slug', 'URL slug'), status, t('category', 'Category', 'e.g. Hoodies, Caps, Sets'),
  { key: 'collections', label: 'Collection slugs', type: 'tags' }, b('memberOnly', 'Society members only'), b('featured', 'Featured on homepage'), b('newArrival', 'New arrival'), num('sort', 'Sort order'),
  money('price', 'Price', true), money('compareAtPrice', 'Compare-at price', true),
  a('description', 'Description'), a('story', 'Design story'), t('composition', 'Fabric composition'), num('gsm', 'GSM', true), t('fit', 'Fit'), a('care', 'Care instructions'),
  { key: 'colours', label: 'Colours and images', type: 'list', title: (v) => String(v.name ?? ''), blank: () => ({ key: '', name: '', hex: '#000000', images: [] }), fields: [
    t('name', 'Colour name'), t('key', 'Colour key', 'lowercase-with-hyphens'), { key: 'hex', label: 'Swatch', type: 'color' },
    { key: 'images', label: 'Images', type: 'list', title: (v) => String(v.view ?? ''), blank: () => ({ view: 'Front', url: '', kind: 'photo' }), fields: [
      t('view', 'View', 'Front, Back, Side, Detail, Model, Fabric'), media('url', 'Image'), { key: 'kind', label: 'Image type', type: 'select', options: [['photo', 'Product photograph'], ['mockup', 'Design mockup'], ['campaign', 'Campaign / generated']] }] }] },
  { key: 'sizes', label: 'Sizes', type: 'tags', hint: 'one per line, e.g. S, M, L or One Size' },
  { key: 'variants', label: 'Variants and stock', type: 'list', title: (v) => `${v.sku || 'New'} · ${v.colour} / ${v.size} · stock ${v.stock}`, blank: () => ({ sku: '', colour: '', size: '', stock: 0 }), fields: [t('sku', 'SKU'), t('colour', 'Colour key'), t('size', 'Size'), num('stock', 'Stock')] },
  { key: 'hotspots', label: 'Image hotspots', type: 'list', title: (v) => String(v.title ?? ''), blank: () => ({ image: '', x: 50, y: 50, title: '', body: '' }), fields: [t('title', 'Title'), media('image', 'On image'), num('x', 'Across (%)'), num('y', 'Down (%)'), a('body', 'Text')] },
  { key: 'spinFrames', label: '360° frames', type: 'medialist', hint: 'ordered image URLs' }, media('video', 'Product film'),
  t('styleCode', 'Catalogue style code'), a('internalNotes', 'Internal notes', 'never shown to customers'),
];

export const productBlank = () => ({ slug: '', name: '', category: '', collections: [], status: 'draft', memberOnly: false, description: '', story: '', composition: '', gsm: null, fit: '', care: '', styleCode: '', cataloguePages: [], price: null, compareAtPrice: null, colours: [], sizes: [], variants: [], spinFrames: [], video: '', hotspots: [], featured: false, newArrival: false, sort: 100, internalNotes: '' });

export const collectionSpec: Spec[] = [
  t('name', 'Name'), t('slug', 'URL slug'), num('number', 'Number'), status, t('tagline', 'Tagline'), a('intro', 'Introduction'),
  { key: 'layout', label: 'Layout', type: 'select', options: ['minimal', 'elevated', 'typographic', 'gallery', 'duo', 'psychedelic', 'detail', 'carousel'] },
  { key: 'theme', label: 'Colours', type: 'group', fields: [{ key: 'bg', label: 'Background', type: 'color' }, { key: 'fg', label: 'Text', type: 'color' }, { key: 'accent', label: 'Accent', type: 'color' }] },
  media('hero', 'Banner image'), media('video', 'Collection film'), { key: 'productOrder', label: 'Product order', type: 'tags', hint: 'product slugs, first shown first' },
];
export const collectionBlank = () => ({ slug: '', number: 9, name: '', tagline: '', intro: '', layout: 'minimal', theme: { bg: '#0a0a0b', fg: '#f1eee8', accent: '#c9a24a' }, hero: '', video: '', status: 'draft', productOrder: [] });

export const couponSpec: Spec[] = [
  t('code', 'Code'), { key: 'type', label: 'Type', type: 'select', options: [['percent', 'Percentage'], ['fixed', 'Fixed amount']] }, num('value', 'Value (percent, or minor units for a fixed amount)', false),
  money('minSubtotal', 'Minimum subtotal'), num('maxUses', 'Maximum uses', true), { key: 'expiresAt', label: 'Expires', type: 'date' }, b('active', 'Active'), b('membersOnly', 'Members only'),
];
export const couponBlank = () => ({ code: '', type: 'percent', value: 10, minSubtotal: 0, maxUses: null, expiresAt: null, active: true, membersOnly: false });

export const settingsSpec: Spec[] = [
  { key: 'currency', label: 'Currency', type: 'select', options: ['AED', 'USD', 'EUR', 'GBP', 'INR', 'SAR', 'SGD', 'AUD', 'CAD', 'CHF'] },
  num('taxRate', 'Tax rate (%)', true), t('taxLabel', 'Tax name'), b('pricesIncludeTax', 'Prices include tax'),
  { key: 'shippingCountries', label: 'Delivery countries', type: 'tags', hint: 'two-letter codes; empty allows all listed' },
  { key: 'shippingMethods', label: 'Delivery options', type: 'list', title: (v) => String(v.name ?? ''), blank: () => ({ id: 'standard', name: 'Standard delivery', price: 0, freeOver: null, eta: '' }), fields: [t('name', 'Name'), t('id', 'ID'), money('price', 'Price'), money('freeOver', 'Free over', true), t('eta', 'Delivery estimate')] },
  a('shippingPolicy', 'Delivery policy'), a('returnPolicy', 'Returns policy'),
  { key: 'sizeGuide', label: 'Size guides', type: 'list', title: (v) => String(v.category ?? ''), blank: () => ({ category: '', unit: 'cm', columns: ['Size'], rows: [] }), fields: [t('category', 'Product category'), t('unit', 'Unit'), { key: 'columns', label: 'Column headings', type: 'tags' }, { key: 'rows', label: 'Rows', type: 'table', hint: 'separate cells with |' }] },
  num('lowStockThreshold', 'Low stock alert at'),
];

export const contentSpecs: Record<string, { label: string; spec: Spec[] }> = {
  home: { label: 'Homepage', spec: [t('announcement', 'Announcement bar'), t('heroEyebrow', 'Hero eyebrow'), t('heroTitle', 'Hero headline'), a('heroText', 'Hero text'), { key: 'heroImages', label: 'Hero images', type: 'medialist' }, media('heroVideo', 'Hero film (replaces images)'), t('featuredTitle', 'Featured heading'), t('editorialTitle', 'Editorial headline'), a('editorialBody', 'Editorial text'), { key: 'editorialImages', label: 'Editorial images', type: 'medialist' }, t('campaignTitle', 'Campaign headline'), a('campaignText', 'Campaign text'), media('campaignImage', 'Campaign image')] },
  stories: { label: 'Brand stories', spec: [{ key: 'items', label: 'Stories', type: 'list', title: (v) => String(v.title ?? ''), blank: () => ({ slug: '', title: '', quote: '', body: '', images: [], products: [] }), fields: [t('title', 'Title'), t('slug', 'Slug'), a('quote', 'Quote'), a('body', 'Story'), { key: 'images', label: 'Images', type: 'medialist' }, { key: 'products', label: 'Product slugs', type: 'tags' }] }] },
  navigation: { label: 'Navigation', spec: [media('menuImage', 'Menu image'), t('menuCaption', 'Menu caption')] },
  footer: { label: 'Footer & newsletter', spec: [t('statement', 'Statement'), t('contactEmail', 'Contact email'), t('instagram', 'Instagram URL'), t('newsletterTitle', 'Newsletter heading'), a('newsletterText', 'Newsletter text')] },
  society: { label: 'Society', spec: [t('title', 'Title'), a('intro', 'Introduction'), { key: 'benefits', label: 'Benefits', type: 'tags' }] },
};
