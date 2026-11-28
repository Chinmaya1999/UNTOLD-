import type { Settings, SiteContent } from '../../../shared/types.ts';

const m = (name: string) => `/media/catalogue/${name}.webp`;

/** Commercial values are deliberately unset: checkout stays closed until the merchant supplies them. */
export const defaultSettings: Settings = {
  currency: 'AED', taxRate: null, taxLabel: 'VAT', pricesIncludeTax: true, shippingCountries: [], shippingMethods: [],
  shippingPolicy: '', returnPolicy: '', sizeGuide: [], lowStockThreshold: 3,
};

export const defaultContent: SiteContent = {
  home: {
    heroEyebrow: 'UNTOLD X Rapheal', heroTitle: 'Not made to follow.',
    heroText: 'An expression beyond the ordinary. Discover a different perspective on streetwear.',
    heroImages: [m('galaxy-front-cut'), m('double-hoodie-front-cut'), m('soul-hoodie-back-cut'), m('sunrise-front-cut')], heroVideo: '',
    editorialTitle: 'Fashion is not just what you wear. It is what you express.',
    editorialBody: 'Every piece has a story. Embroidered insignia, hand-built typography and artwork carried from front to back.',
    editorialImages: [m('soul-hoodie-back'), m('edgy-7-back'), m('resonance-hoodie-back')],
    campaignTitle: 'Made to be expressed.', campaignText: 'Three artworks. Three states of colour. The Awakening hoodies.', campaignImage: m('sunrise-side-cut'),
    announcement: 'Preview collection — pricing and availability to be announced', featuredTitle: 'Pieces to begin with',
  },
  navigation: { menuImage: m('mandala-hoodie-front'), menuCaption: 'Every piece has a story. Every story is untold.' },
  footer: { statement: 'Not made to follow. Made to be expressed.', contactEmail: '', instagram: '', newsletterTitle: 'Hear it first', newsletterText: 'Leave your email for news of upcoming releases.' },
  stories: { items: [
    { slug: 'resonance', title: 'Resonance', quote: 'Energy amplified, hearts synchronized, a resonance beyond the visible world.', body: 'A mirrored field of liquid forms sits above the Resonance lettering on the back, while the wordmark alone holds the front.', images: [m('resonance-tee-back'), m('resonance-hoodie-front')], products: ['resonance-tee', 'resonance-twin-shade-hoodie'] },
    { slug: 'the-universe', title: 'The Universe', quote: 'Infinite energy, collective pulse, the universe lives within us.', body: 'One word set four times around a vanishing point, drawing the eye to a small “The” at the centre.', images: [m('universe-tee-back'), m('universe-tee-front')], products: ['the-universe-tee'] },
    { slug: 'who-made-who', title: 'Who Made Who', quote: 'Between Gods & machines, WhoMadeWho rewrites the rhythm of existence.', body: 'Condensed capitals bend and fold into one another down the back.', images: [m('whomadewho-tee-back'), m('whomadewho-sweat-back')], products: ['who-made-who-tee', 'who-made-who-sweatshirt'] },
    { slug: 'the-shape-of-a-soul', title: 'The Shape of a Soul', quote: 'Every frequency carves light, every beat defines the soul’s silhouette.', body: 'A floating figure breaks down into waveform on the front; the title cuts through a solid disc on the back.', images: [m('edgy-1-front'), m('edgy-1-back')], products: ['shape-of-a-soul-tee', 'shape-of-a-soul-high-neck'] },
    { slug: 'soul', title: 'Soul', quote: 'Beyond body, beyond time, the soul dances into shape.', body: 'Four walking figures blur into motion, answered by brush-torn lettering.', images: [m('soul-hoodie-back'), m('edgy-2-front')], products: ['soul-tee', 'soul-hoodie-cap'] },
    { slug: 'seeing-hands', title: 'Seeing Hands', quote: 'Hands that see, eyes that feel, awakening the unseen within.', body: 'Solid black hands, with eyes held in the negative space.', images: [m('hands-hoodie-front'), m('hands-hoodie-back')], products: ['seeing-hands-tee', 'seeing-hands-hoodie'] },
    { slug: 'sunrise', title: 'Sunrise', quote: '', body: 'Rays of colour break outward from a single centre across the whole garment.', images: [m('sunrise-front'), m('sunrise-side')], products: ['awakening-sunrise-hoodie'] },
    { slug: 'galaxy', title: 'Galaxy', quote: '', body: 'Dense, dotted swirls of blue, violet and gold cover body, sleeves and hood.', images: [m('galaxy-front'), m('galaxy-side')], products: ['awakening-galaxy-hoodie'] },
    { slug: 'eruption', title: 'Eruption', quote: '', body: 'Marbled orange spills from the hood into cooler grey-violet flows.', images: [m('eruption-front'), m('eruption-side')], products: ['awakening-eruption-hoodie'] },
  ] },
  society: { title: 'UNTOLD Society', intro: 'A free membership for people who want to be closer to what comes next.', benefits: ['Save looks you build in the Studio', 'See member-only pieces when they are released', 'Use member discount codes when they are offered'] },
};
