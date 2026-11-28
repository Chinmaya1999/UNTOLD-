/**
 * Records transcribed from "UNTOLD X Rapheal Merchandise FINAL" (66 pages).
 * Empty strings, null prices and empty size lists mean the catalogue does not say.
 * Product and colour names are descriptive working names where the catalogue gives only a style code.
 */
import type { Collection, Colour, Product } from '../../../shared/types.ts';

const m = (name: string) => `/media/catalogue/${name}.webp`;
const FT = { composition: '100% Cotton French Terry', gsm: 340 };
const BLEND = '82% Cotton, 13% Polyester, 5% Elastane';

const HEX: Record<string, [string, string]> = {
  grey: ['Grey', '#9a9891'], black: ['Black', '#0b0b0c'], white: ['White', '#f4f3ef'], cream: ['Cream', '#efe4d0'],
  camel: ['Camel', '#b06a2c'], olive: ['Olive', '#8f9660'], brick: ['Brick Red', '#992f31'], peach: ['Peach', '#fdc794'],
  mustard: ['Mustard', '#c5aa1c'], plum: ['Plum', '#4d2a5e'], orange: ['Orange', '#e9822b'], moss: ['Moss', '#4a5436'],
  silver: ['Silver Grey', '#a9a9a9'], brown: ['Brown', '#5d3320'], slate: ['Slate Blue', '#2f4150'], umber: ['Dark Olive', '#4d4a3b'],
  red: ['Red', '#d3121c'], maroon: ['Deep Plum', '#43202f'], navy: ['Navy', '#222e4f'], sage: ['Sage Ombré', '#8fae8f'],
  aqua: ['Aqua', '#6ec6c8'], blush: ['Blush', '#f5cacc'], lilac: ['Pale Lilac', '#e9e3e6'], mint: ['Pale Mint', '#e6eeea'],
  pistachio: ['Pistachio', '#c1d3ac'], offwhite: ['Pale Grey', '#eeeeee'], green: ['Green', '#006b32'], pink: ['Pink', '#ff7bb2'],
  amber: ['Mustard Gold', '#cf8a00'], 'orange-green': ['Orange / Green', '#f26a21'], 'red-yellow': ['Red / Yellow', '#ffc50a'],
  artwork: ['As shown', '#6a3fa0'], 'white-grey': ['White / Grey', '#e4e4e4'],
};
/** A colourway with the views the catalogue actually shows (none means "not yet photographed"). */
const col = (key: string, ...views: [string, string][]): Colour => ({
  key, name: HEX[key][0], hex: HEX[key][1], images: views.map(([view, file]) => ({ view, url: m(file), kind: 'mockup' as const })),
});
const fb = (key: string, base: string) => col(key, ['Front', `${base}-front`], ['Back', `${base}-back`]);

type Seed = Partial<Product> & Pick<Product, 'slug' | 'name' | 'category' | 'collections' | 'colours' | 'cataloguePages'>;
let order = 0;
const p = (s: Seed): Product => ({
  status: 'published', memberOnly: false, description: '', story: '', composition: '', gsm: null, fit: '', care: '', styleCode: '',
  price: null, compareAtPrice: null, sizes: [], variants: [], spinFrames: [], video: '', hotspots: [], featured: false, newArrival: false,
  internalNotes: '', ...s, sort: ++order,
});
const spot = (image: string, x: number, y: number, title: string, body: string) => ({ image: m(image), x, y, title, body });

const basics: Product[] = [
  p({ slug: 'essentials-zip-hoodie', name: 'Essentials Oversized Zip Hoodie', category: 'Hoodies', collections: ['basics'], cataloguePages: [3, 4], featured: true,
    description: 'Oversized hoodie with a metallic tone-on-tone embroidered logo above the cuff.', fit: 'Oversized',
    colours: [col('grey', ['Model', 'zip-hoodie-grey-front']), col('black', ['Model', 'zip-hoodie-black-front'])],
    hotspots: [spot('zip-hoodie-grey-front', 83, 69, 'Sleeve logo', '4 × 1 cm logo above the cuff, tone-on-tone metallic embroidery.'), spot('zip-hoodie-black-front', 83, 69, 'Sleeve logo', '4 × 1 cm logo above the cuff, tone-on-tone metallic embroidery.')] }),
  p({ slug: 'essentials-insignia-tee', name: 'Essentials Insignia T-Shirt', category: 'T-Shirts', collections: ['basics'], cataloguePages: [5, 6], featured: true,
    description: '3D embroidered insignia on the front. Grey metallic thread on white, gold metallic thread on black.',
    colours: [col('white', ['Front', 'embroidery-tee-white-front'], ['Back', 'embroidery-tee-white-back'], ['Embroidery', 'embroidery-tee-white-detail']), col('black', ['Front', 'embroidery-tee-black-front'], ['Back', 'embroidery-tee-black-back'], ['Embroidery', 'embroidery-tee-black-detail'])],
    hotspots: [spot('embroidery-tee-white-front', 50, 27, '3D embroidery', 'Grey metallic embroidery thread.'), spot('embroidery-tee-black-front', 50, 27, '3D embroidery', 'Gold metallic embroidery thread.')] }),
  p({ slug: 'essentials-pullover-hoodie', name: 'Essentials Pullover Hoodie', category: 'Hoodies', collections: ['basics'], cataloguePages: [7],
    description: '3D embroidered insignia on the front in gold metallic thread.',
    colours: [col('black', ['Front', 'pullover-hoodie-black-front'], ['Back', 'pullover-hoodie-black-back'], ['Embroidery', 'pullover-hoodie-black-detail'])],
    hotspots: [spot('pullover-hoodie-black-front', 50, 31, '3D embroidery', 'Gold metallic embroidery thread.')] }),
  p({ slug: 'essentials-insignia-cap', name: 'Essentials Tonal Insignia Cap', category: 'Caps', collections: ['basics', 'caps'], cataloguePages: [8],
    description: 'Tone-on-tone embroidery with logo and graphic element at the front and a graphic element on the sides.',
    colours: [col('black', ['Front', 'insignia-cap-black-front'], ['Side', 'insignia-cap-black-side'])] }),
];

const plus = (s: Omit<Seed, 'collections' | 'category'> & { category?: string }) => p({ category: 'Hoodies', collections: ['basic-plus'], ...s });
const basicPlus: Product[] = [
  plus({ slug: 'high-neck-sweatshirt', name: 'High-Neck Oversized Sweatshirt', category: 'Sweatshirts', cataloguePages: [10], featured: true, ...FT, fit: 'Relaxed, oversized',
    description: 'Soft cotton-blend high-neck sweatshirt with a relaxed, oversized fit. Brushed interior for comfort, matte finish for a sleek urban look. Ribbed cuffs and hem keep the shape, high neck adds modern edge. Lightweight warmth meets streetwear style. Minimalist design, maximum comfort.',
    colours: [fb('camel', 'highneck'), col('olive'), col('brick'), col('black'), col('peach')],
    internalNotes: 'Catalogue p10: text says "cotton-blend" but the fabric badge says 100% cotton. Confirm. Camel is the photographed colour and is not in the printed palette.' }),
  plus({ slug: 'sport-windcheater', name: 'Sporty Oversized Windcheater', category: 'Outerwear', cataloguePages: [11], composition: BLEND, fit: 'Oversized', description: 'Sporty oversized windcheater.',
    colours: [col('mustard', ['Front', 'windcheater-mustard-front'], ['Back', 'windcheater-back']), col('cream', ['Detail', 'windcheater-cream-front'], ['Back', 'windcheater-back']), col('plum'), col('orange')],
    internalNotes: 'Catalogue p11 marks composition "Sample TBC". Confirm before sale.' }),
  plus({ slug: 'double-breasted-hoodie', name: 'Double-Breasted Oversized Hoodie', cataloguePages: [12], composition: BLEND, fit: 'Oversized', featured: true,
    description: 'Double breasted oversized hoodie, detachable, visible double layer zip creates depth and modern yet streetwear feel. Heavyweight polyester fleece blend, smooth matte finish. The adjustable drawstring hood and layered silhouette add versatility, making it a standout casual-luxe piece.',
    colours: [fb('moss', 'double-hoodie'), col('cream'), col('silver'), col('plum')],
    internalNotes: 'Catalogue p12: description says "polyester fleece blend" but badge says 82% cotton. Confirm composition.' }),
  plus({ slug: 'athleisure-hoodie', name: 'Oversized Athleisure Hoodie', cataloguePages: [13], ...FT, fit: 'Oversized', description: 'Oversized athleisure hoodie range with pronounced interlock stitches.',
    colours: [fb('brown', 'athleisure-hoodie'), col('brick'), col('slate'), col('umber'), col('black')] }),
  plus({ slug: 'insignia-hoodie-cap', name: 'Insignia Hoodie with Cap', category: 'Sets', cataloguePages: [14], ...FT, featured: true, description: 'Insignia hoodie, paired with cap.',
    colours: [fb('black', 'insignia-hoodie'), col('maroon'), col('red'), col('navy')] }),
  plus({ slug: 'twin-shade-hoodie', name: 'Twin-Shade Hoodie', cataloguePages: [15], ...FT, description: 'Twin shade hoodie.',
    colours: [fb('sage', 'twinshade'), col('aqua'), col('blush'), col('lilac')] }),
  plus({ slug: 'rib-athleisure-hoodie', name: 'Relaxed Rib Athleisure Hoodie', cataloguePages: [16], ...FT, fit: 'Relaxed, unisex', description: 'Relaxed fit unisex athleisure hoodie rib range with logo and possible signature on sleeves.',
    colours: [fb('red', 'rib-hoodie'), col('black'), col('maroon'), col('navy')] }),
  plus({ slug: 'signature-sweatshirt', name: 'Signature Stripe Sweatshirt', category: 'Sweatshirts', cataloguePages: [17], ...FT, fit: 'Relaxed / oversized, unisex', description: 'Relaxed fit, oversized unisex signature collection with signature styles on sweatshirt.',
    colours: [fb('cream', 'signature-sweat'), col('mint'), col('aqua'), col('offwhite'), col('blush'), col('lilac'), col('pistachio')] }),
];

const tee = (slug: string, name: string, collection: string, base: string, page: number, styleCode: string, story = '') =>
  p({ slug, name, category: 'T-Shirts', collections: [collection], cataloguePages: [page], styleCode, story, colours: [fb('white', base)] });

const joy: Product[] = [
  { ...tee('resonance-tee', 'Resonance T-Shirt', 'joy', 'resonance-tee', 19, 'Tees with signature_Basic Style 3.1', 'Energy amplified, hearts synchronized, a resonance beyond the visible world.'), featured: true },
  { ...tee('the-universe-tee', 'The Universe T-Shirt', 'joy', 'universe-tee', 20, 'Tees with signature_Basic Style 3.2', 'Infinite energy, collective pulse, the universe lives within us.'), featured: true },
  tee('who-made-who-tee', 'Who Made Who T-Shirt', 'joy', 'whomadewho-tee', 21, 'Tees with signature_Basic Style 3.3', 'Between Gods & machines, WhoMadeWho rewrites the rhythm of existence.'),
  tee('real-music-tee', 'Real Music T-Shirt', 'joy', 'realmusic-tee', 22, 'Tees with signature_Basic Style 3.4'),
  p({ slug: 'resonance-twin-shade-hoodie', name: 'Resonance Twin-Shade Hoodie', category: 'Hoodies', collections: ['joy'], cataloguePages: [23], styleCode: 'Untold_Rapheal_Basic_Style 1.2', ...FT, featured: true, newArrival: true,
    description: 'Twin shade hoodie.', story: 'Energy amplified, hearts synchronized, a resonance beyond the visible world.', colours: [fb('sage', 'resonance-hoodie'), col('aqua'), col('blush'), col('lilac')] }),
  p({ slug: 'signature-colour-set', name: 'Signature Colour Set', category: 'Sets', collections: ['joy'], cataloguePages: [24], styleCode: 'Quadset_Untold_Rapheal_Basic Style 2.1', newArrival: true,
    description: 'Coordinated high-neck top, wide-leg trousers and cap, as shown.', colours: [col('amber', ['Outfit', 'quadset-mustard-front']), col('green', ['Outfit', 'quadset-green-front']), col('pink', ['Outfit', 'quadset-pink-front'])] }),
  p({ slug: 'i-care-athleisure-set', name: '"But I Care" Athleisure Set', category: 'Sets', collections: ['joy'], cataloguePages: [25], styleCode: 'Athleisure_Untold_Rapheal_Basic Style 4', newArrival: true,
    description: 'Colour-blocked hoodie and wide-leg trousers with side stripe. The Rapheal logo sits under the hood, printed in black.',
    colours: [col('navy', ['Front', 'icare-set-navy-front'], ['Back', 'icare-set-navy-back']), col('brown', ['Front', 'icare-set-brown-front'])],
    internalNotes: 'Catalogue also shows cream/white and peach swatches as the contrast panels.' }),
  p({ slug: 'who-made-who-sweatshirt', name: 'Who Made Who Stripe Sweatshirt', category: 'Sweatshirts', collections: ['joy', 'edgy'], cataloguePages: [46], styleCode: 'Untold_Rapheal_Basic_Style 8 / Edgy Style 7', ...FT, fit: 'Relaxed / oversized, unisex',
    description: 'Relaxed fit, oversized unisex signature collection with signature styles on sweatshirt.', story: 'Between Gods & machines, WhoMadeWho rewrites the rhythm of existence.',
    colours: [fb('cream', 'whomadewho-sweat'), col('mint'), col('aqua'), col('offwhite'), col('blush'), col('lilac'), col('pistachio')] }),
];

const edgyTees: [string, string, string][] = [
  ['shape-of-a-soul-tee', 'The Shape of a Soul T-Shirt', 'Every frequency carves light, every beat defines the soul’s silhouette.'],
  ['soul-tee', 'Soul T-Shirt', 'Beyond body, beyond time, the soul dances into shape.'],
  ['seeing-hands-tee', 'Seeing Hands T-Shirt', 'Hands that see, eyes that feel, awakening the unseen within.'],
  ['open-mind-portrait-tee', 'Open Mind Portrait T-Shirt', ''], ['red-collage-tee', 'Red Collage T-Shirt', ''],
  ['eye-bloom-tee', 'Eye Bloom T-Shirt', ''], ['dotted-portrait-tee', 'Dotted Portrait T-Shirt', ''], ['red-reach-tee', 'Red Reach T-Shirt', ''],
  ['chill-tee', 'चिल्ल (Chill) T-Shirt', ''], ['vinyl-tee', 'Vinyl T-Shirt', ''], ['cosmic-eye-tee', 'Cosmic Eye T-Shirt', ''], ['broadcast-tee', 'Broadcast Collage T-Shirt', ''],
];
const hoodie = (slug: string, name: string, base: string, page: number, code: string, desc: string, colours: Colour[], extra: Partial<Product> = {}) =>
  p({ slug, name, category: 'Hoodies', collections: ['edgy'], cataloguePages: [page], styleCode: code, ...FT, description: desc, colours: [fb(colours[0].key, base), ...colours.slice(1)], ...extra });
const edgy: Product[] = [
  ...edgyTees.map(([slug, name, story], i) => ({ ...tee(slug, name, 'edgy', `edgy-${i + 1}`, 27 + i, `Tees with signature_Edgy Style 3.${i + 1}`, story), featured: i === 0 || i === 6, newArrival: i > 7 })),
  hoodie('shape-of-a-soul-high-neck', 'Shape of a Soul High-Neck Sweatshirt', 'soul-highneck', 39, 'Untold_Rapheal_Basic Style 7 / Edgy Style 6',
    'Soft cotton-blend high-neck sweatshirt with a relaxed, oversized fit. Brushed interior for comfort, matte finish for a sleek urban look. Ribbed cuffs and hem keep the shape.',
    [col('camel'), col('olive'), col('brick'), col('black'), col('peach')], { category: 'Sweatshirts', fit: 'Relaxed, oversized', story: 'Every frequency carves light, every beat defines the soul’s silhouette.' }),
  p({ slug: 'seeing-hands-windcheater', name: 'Red Reach Windcheater', category: 'Outerwear', collections: ['edgy'], cataloguePages: [40], styleCode: 'Untold_Rapheal_Basic Style 6', composition: BLEND, fit: 'Oversized', description: 'Sporty oversized windcheater.',
    colours: [fb('mustard', 'hands-windcheater-mustard'), fb('cream', 'hands-windcheater-cream'), col('plum'), col('orange')], internalNotes: 'Catalogue p40 marks composition "Sample TBC".' }),
  hoodie('mandala-double-hoodie', 'Mandala Double-Breasted Hoodie', 'mandala-hoodie', 41, 'Untold_Rapheal_Edgy Style 1.5',
    'Double breasted oversized hoodie, detachable, visible double layer zip. Smooth matte finish, adjustable drawstring hood and layered silhouette.',
    [col('moss'), col('cream'), col('silver'), col('plum')], { composition: BLEND, gsm: null, fit: 'Oversized' }),
  hoodie('make-things-happen-hoodie', 'Make Things Happen Hoodie', 'things-hoodie', 42, 'Untold_Rapheal_Basic_Style 4 / Edgy Style 4',
    'Oversized athleisure hoodie with pronounced interlock stitches.', [col('brown'), col('brick'), col('slate'), col('umber'), col('black')], { fit: 'Oversized' }),
  hoodie('soul-hoodie-cap', 'Soul Hoodie with Cap', 'soul-hoodie', 43, 'Untold_Rapheal_Basic_Style 1.3 / Edgy Style 1.3', 'Insignia hoodie, paired with cap.',
    [col('black'), col('maroon'), col('red'), col('navy')], { category: 'Sets', featured: true, story: 'Beyond body, beyond time, the soul dances into shape.' }),
  hoodie('seeing-hands-hoodie', 'Seeing Hands Rib Hoodie', 'hands-hoodie', 44, 'Untold_Rapheal_Edgy_Style 1.2', 'Relaxed fit unisex athleisure hoodie rib range with logo and possible signature on sleeves.',
    [col('red'), col('black'), col('maroon'), col('navy')], { fit: 'Relaxed, unisex', story: 'Hands that see, eyes that feel, awakening the unseen within.' }),
  hoodie('cross-pattern-hoodie', 'Cross Pattern Rib Hoodie', 'cross-hoodie', 45, 'Untold_Rapheal_Edgy_Style 1.1', 'Relaxed fit unisex athleisure hoodie rib range with logo and possible signature on sleeves.',
    [col('green'), col('black'), col('maroon'), col('red'), col('navy')], { fit: 'Relaxed, unisex', internalNotes: 'Green is the photographed colour and is not in the printed palette.' }),
];

const set = (slug: string, name: string, key: string, file: string, page: number, code: string) =>
  p({ slug, name, category: 'Sets', collections: ['together'], cataloguePages: [page], styleCode: code, newArrival: true, featured: page === 48,
    description: 'Coordinated pair of looks as shown: contrast hoodie, trousers, cap and accessories.', colours: [col(key, ['Outfit', file])],
    internalNotes: 'Confirm which items are sold, individually or as a set, including bags and footwear shown.' });
const together: Product[] = [
  set('together-orange-green', 'Together Set — Orange & Green', 'orange-green', 'together-orange-green-front', 48, 'Quadset_Untold_Rapheal_Edgy Style 2.1'),
  set('together-red-yellow', 'Together Set — Red & Yellow', 'red-yellow', 'together-red-yellow-front', 49, 'Quadset_Untold_Rapheal_Edgy Style 2.2'),
];

const awakening: Product[] = (['Sunrise', 'Galaxy', 'Eruption'] as const).map((n, i) => p({
  slug: `awakening-${n.toLowerCase()}-hoodie`, name: `${n} Hoodie`, category: 'Hoodies', collections: ['awakening'], cataloguePages: [51 + i], styleCode: `Untold_Rapheal_Edgy Style 1.${6 + i}`,
  featured: true, newArrival: true, colours: [col('artwork', ['Model', `${n.toLowerCase()}-front`], ['Angle', `${n.toLowerCase()}-side`])],
}));

const cap = (slug: string, name: string, collection: string, page: number, base: string, key: string, views = ['front', 'side'], code = '') =>
  p({ slug, name, category: 'Caps', collections: [collection], cataloguePages: [page], styleCode: code,
    colours: [col(key, ...views.map((v) => [v[0].toUpperCase() + v.slice(1), `${base}-${v}`] as [string, string]))] });
const caps: Product[] = [
  cap('mesh-cap-white-logo', 'Black Mesh Cap — White Logo', 'caps', 55, 'mesh-cap-white-logo', 'black'),
  cap('white-grey-cap', 'White Cap — Grey Peak', 'caps', 56, 'white-cap', 'white-grey'),
  cap('black-logo-cap', 'Black Cap — White Logo', 'caps', 57, 'black-cap', 'black'),
  cap('gold-logo-cap', 'Black Cap — Gold Logo', 'caps', 58, 'gold-cap', 'black'),
  cap('mesh-cap-gold-logo', 'Black Mesh Cap — Gold Logo', 'caps', 59, 'mesh-cap-gold-logo', 'black'),
  { ...cap('psychedelic-mycelium-snapback', 'Mycelium Snapback', 'edgy-caps', 61, 'psy-51', 'artwork', ['front', 'side'], 'Psychedelic_Edgy Style 5.1'), featured: true },
  cap('painted-eyes-snapback', 'Painted Eyes Snapback', 'edgy-caps', 62, 'psy-52', 'artwork', ['front', 'side'], 'Psychedelic_Edgy Style 5.2'),
  cap('mushroom-bucket-hat', 'Mushroom Bucket Hat', 'edgy-caps', 63, 'bucket-mushroom', 'artwork', ['front'], 'Psychedelic_Edgy Style 8'),
  cap('sun-bucket-hat', 'Sun Bucket Hat', 'edgy-caps', 63, 'bucket-sun', 'artwork', ['front'], 'Psychedelic_Edgy Style 8'),
  cap('thermal-cat-cap', 'Thermal Cat Cap', 'edgy-caps', 64, 'psy-54', 'black', ['front', 'side', 'detail'], 'Psychedelic_Edgy Style 5.4'),
  cap('sunburst-eye-snapback', 'Sunburst Eye Snapback', 'edgy-caps', 65, 'psy-55', 'artwork', ['front'], 'Psychedelic_Edgy Style 5.5'),
  cap('pink-eye-snapback', 'Pink Eye Snapback', 'edgy-caps', 65, 'psy-56', 'artwork', ['front'], 'Psychedelic_Edgy Style 5.6'),
  cap('visionary-face-snapback', 'Visionary Face Snapback', 'edgy-caps', 66, 'psy-57', 'artwork', ['front', 'side'], 'Psychedelic_Edgy Style 5.7'),
];

export const products: Product[] = [...basics, ...basicPlus, ...joy, ...edgy, ...together, ...awakening, ...caps];

const c = (slug: string, number: number, name: string, layout: Collection['layout'], bg: string, fg: string, accent: string, hero: string, tagline: string, intro: string): Collection =>
  ({ slug, number, name, layout, theme: { bg, fg, accent }, hero: m(hero), video: '', status: 'published', productOrder: [], tagline, intro });

export const collections: Collection[] = [
  c('basics', 1, 'UNTOLD Basics', 'minimal', '#e9e7e2', '#111112', '#8a8780', 'zip-hoodie-grey-front', 'Quiet pieces. Precise details.', 'Grey, black and white essentials finished with metallic embroidery.'),
  c('basic-plus', 2, 'UNTOLD Basic Plus', 'elevated', '#211a13', '#f1ebe0', '#c79a45', 'double-hoodie-front-cut', 'The everyday, elevated.', 'French terry weight, oversized shapes and gold insignia across a wider palette.'),
  c('joy', 3, 'UNTOLD X Rapheal — Joy', 'typographic', '#f2efe6', '#0d0d0e', '#2f7d55', 'resonance-hoodie-front', 'Type that moves like sound.', 'Resonance, The Universe, Who Made Who and Real Music: graphic statements, front and back.'),
  c('edgy', 4, 'UNTOLD X Rapheal — Edgy', 'gallery', '#0c0c0d', '#f1eee8', '#e03127', 'edgy-7-back', 'Wear the artwork.', 'Surreal portraits, expressive hands, collage and eyes. Each piece is composed front and back.'),
  c('together', 5, 'UNTOLD X Rapheal — Together', 'duo', '#f4efe4', '#14110d', '#e8590c', 'together-orange-green-front-cut', 'Made to be seen in pairs.', 'Colour-swapped outfits: orange with green, red with yellow.'),
  c('awakening', 6, 'UNTOLD X Rapheal — Awakening', 'psychedelic', '#140c26', '#fbf3ff', '#ff9d2e', 'galaxy-front-cut', 'Colour without a quiet setting.', 'Sunrise, Galaxy and Eruption: three all-over artwork hoodies.'),
  c('caps', 7, 'UNTOLD Caps', 'detail', '#151516', '#efede8', '#e3ac00', 'mesh-cap-gold-logo-front', 'Finished at the top.', 'Mesh and cotton caps in white, gold and tonal logo treatments.'),
  c('edgy-caps', 8, 'UNTOLD Edgy Caps', 'carousel', '#0e0a14', '#ffffff', '#ff4fa0', 'psy-52-front', 'Headline pieces.', 'Snapbacks, bucket hats and a thermal cat.'),
];
