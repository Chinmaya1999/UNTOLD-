import { Router } from 'express';
import { config } from '../config.ts';
import { Collection, Product } from '../models.ts';
import { getSettings } from '../services/content.ts';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const abs = (u: string) => (u.startsWith('http') ? u : config.publicUrl + u);

/** Sitemap, robots, and per-page metadata written into the HTML shell for crawlers and link previews. */
export function seoRouter(shell: string | null) {
  const r = Router();
  r.get('/robots.txt', (_req, res) => { res.type('text').send(`User-agent: *\nDisallow: /admin\nDisallow: /account\nDisallow: /checkout\nDisallow: /order\nDisallow: /api\nSitemap: ${config.publicUrl}/sitemap.xml\n`); });
  r.get('/sitemap.xml', async (_req, res) => {
    const [p, c] = await Promise.all([Product.find({ status: 'published', memberOnly: false }).select('slug').lean(), Collection.find({ status: 'published' }).select('slug').lean()]);
    const paths = ['/', '/shop', '/collections', '/showroom', '/runway', '/stories', '/studio', '/society', ...c.map((x) => `/collections/${x.slug}`), ...p.map((x) => `/product/${x.slug}`)];
    res.type('xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((u) => `<url><loc>${esc(config.publicUrl + u)}</loc></url>`).join('')}</urlset>`);
  });
  r.get(['/product/:slug', '/collections/:slug'], async (req, res, next) => {
    if (!shell) return next();
    const isProduct = req.path.startsWith('/product/');
    const slug = String(req.params.slug);
    const p = isProduct ? await Product.findOne({ slug, status: 'published', memberOnly: false }).lean() : null;
    const c = isProduct ? null : await Collection.findOne({ slug, status: 'published' }).lean();
    const item = p ?? c;
    if (!item) return next();
    const title = `${item.name} — UNTOLD`;
    const desc = (p ? p.description || p.story : c!.intro) || 'UNTOLD. Not made to follow.';
    const image = p ? p.colours[0]?.images[0]?.url : c!.hero;
    let head = `<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><link rel="canonical" href="${esc(config.publicUrl + req.path)}">`;
    if (image) head += `<meta property="og:image" content="${esc(abs(image))}">`;
    if (p) {
      const { currency } = await getSettings();
      // An offer is only declared when a real price exists.
      const ld = { '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: desc, image: p.colours.flatMap((x) => x.images.map((i) => abs(i.url!))), brand: { '@type': 'Brand', name: 'UNTOLD' }, ...(p.composition ? { material: p.composition } : {}),
        ...(p.price !== null && p.price !== undefined ? { offers: { '@type': 'Offer', priceCurrency: currency, price: (p.price / 100).toFixed(2), availability: `https://schema.org/${p.variants.some((v) => v.stock! > 0) ? 'InStock' : 'OutOfStock'}` } } : {}) };
      head += `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`;
    }
    res.type('html').send(shell.replace(/<title>.*?<\/title>/s, '').replace(/<meta name="description"[^>]*>/, '').replace('</head>', () => `${head}</head>`));
  });
  return r;
}
