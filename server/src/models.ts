import mongoose, { Schema } from 'mongoose';
import { ROLES } from '../../shared/types.ts';

const opts = { timestamps: true, minimize: false } as const;
const str = { type: String, default: '' };

const image = new Schema({ url: String, view: String, kind: { type: String, enum: ['mockup', 'photo', 'campaign'], default: 'mockup' } }, { _id: false });
const colour = new Schema({ key: String, name: String, hex: String, images: [image] }, { _id: false });
const variant = new Schema({ sku: { type: String, required: true }, colour: String, size: String, stock: { type: Number, min: 0, default: 0 } }, { _id: false });
const hotspot = new Schema({ image: String, x: Number, y: Number, title: String, body: String }, { _id: false });

const productSchema = new Schema({
  slug: { type: String, required: true, unique: true }, name: { type: String, required: true },
  category: str, collections: [String],
  status: { type: String, enum: ['draft', 'published'], default: 'draft' }, memberOnly: { type: Boolean, default: false },
  description: str, story: str, composition: str, gsm: { type: Number, default: null }, fit: str, care: str,
  styleCode: str, cataloguePages: [Number],
  price: { type: Number, default: null, min: 0 }, compareAtPrice: { type: Number, default: null, min: 0 },
  colours: [colour], sizes: [String], variants: [variant],
  spinFrames: [String], video: str, hotspots: [hotspot],
  featured: { type: Boolean, default: false }, newArrival: { type: Boolean, default: false }, sort: { type: Number, default: 0 },
  internalNotes: str,
}, opts);

const collectionSchema = new Schema({
  slug: { type: String, required: true, unique: true }, number: Number, name: { type: String, required: true },
  tagline: str, intro: str, layout: str, theme: { bg: String, fg: String, accent: String },
  hero: str, video: str, status: { type: String, enum: ['draft', 'published'], default: 'draft' }, productOrder: [String],
}, opts);

const userSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  name: str, passwordHash: { type: String, required: true },
  role: { type: String, enum: ROLES, default: 'customer' }, member: { type: Boolean, default: false },
  tokenVersion: { type: Number, default: 0 }, wishlist: [String],
  looks: [new Schema({ name: String, items: [new Schema({ slug: String, colour: String }, { _id: false })] }, { timestamps: true })],
}, opts);

const orderSchema = new Schema({
  number: { type: String, required: true, unique: true }, accessToken: { type: String, required: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true }, email: { type: String, required: true },
  lines: [new Schema({ slug: String, name: String, sku: String, colour: String, colourName: String, size: String, qty: Number, unitPrice: Number, lineTotal: Number, image: String, collections: [String] }, { _id: false })],
  currency: String, subtotal: Number, discount: Number, couponCode: { type: String, default: null }, shipping: Number, tax: Number, taxLabel: String, pricesIncludeTax: Boolean, total: Number,
  shippingMethod: String, shippingAddress: Object, billingAddress: Object,
  status: { type: String, default: 'pending_payment', index: true },
  paymentStatus: { type: String, default: 'unpaid' }, paymentSessionId: { type: String, index: true }, paymentIntentId: String,
  stockReserved: { type: Boolean, default: false }, paidAt: Date,
  tracking: { carrier: String, number: String, url: String },
  history: [new Schema({ at: { type: Date, default: Date.now }, status: String, note: String, by: String }, { _id: false })],
}, opts);

const couponSchema = new Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  type: { type: String, enum: ['percent', 'fixed'], required: true }, value: { type: Number, required: true, min: 0 },
  minSubtotal: { type: Number, default: 0 }, maxUses: { type: Number, default: null }, used: { type: Number, default: 0 },
  expiresAt: { type: Date, default: null }, active: { type: Boolean, default: true }, membersOnly: { type: Boolean, default: false },
}, opts);

/** Key/value documents: store settings and CMS sections. */
const documentSchema = new Schema({ key: { type: String, required: true, unique: true }, data: { type: Object, required: true } }, opts);
const subscriberSchema = new Schema({ email: { type: String, required: true, unique: true, lowercase: true } }, opts);
const mediaSchema = new Schema({ url: String, type: String, kind: String, alt: String, bytes: Number }, opts);

export const Product = mongoose.model('Product', productSchema);
export const Collection = mongoose.model('Collection', collectionSchema);
export const User = mongoose.model('User', userSchema);
export const Order = mongoose.model('Order', orderSchema);
export const Coupon = mongoose.model('Coupon', couponSchema);
export const Doc = mongoose.model('Doc', documentSchema);
export const Subscriber = mongoose.model('Subscriber', subscriberSchema);
export const Media = mongoose.model('Media', mediaSchema);
