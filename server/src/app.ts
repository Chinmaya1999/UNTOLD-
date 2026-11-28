import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import express, { type ErrorRequestHandler } from 'express';
import helmet from 'helmet';
import multer from 'multer';
import { ZodError } from 'zod';
import { loadUser } from './auth.ts';
import { config } from './config.ts';
import { adminRouter } from './routes/admin.ts';
import { seoRouter } from './routes/seo.ts';
import { storeRouter } from './routes/store.ts';
import { handlePaymentEvent, HttpError } from './services/orders.ts';
import { defaultGateway, type PaymentGateway } from './services/payments.ts';
import { UPLOAD_DIR } from './services/storage.ts';

export function createApp({ gateway = defaultGateway(), rateLimits = true }: { gateway?: PaymentGateway | null; rateLimits?: boolean } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);
  const media = config.s3.publicBase ? [new URL(config.s3.publicBase).origin] : [];
  app.use(helmet({
    contentSecurityPolicy: { directives: {
      'img-src': ["'self'", 'data:', 'blob:', ...media], 'media-src': ["'self'", ...media],
      'upgrade-insecure-requests': config.https ? [] : null,
    } },
    strictTransportSecurity: config.https,
    // Browsers ignore these two on plain HTTP and log a warning.
    crossOriginOpenerPolicy: config.https,
    originAgentCluster: config.https,
  }));
  app.use(compression());

  // The webhook needs the raw bytes for signature verification, so it comes before the JSON parser.
  app.post('/api/webhooks/stripe', express.raw({ type: '*/*', limit: '1mb' }), async (req, res) => {
    if (!gateway) { res.status(503).json({ error: 'Payments are not configured.' }); return; }
    let event;
    try { event = gateway.parseWebhook(req.body, String(req.headers['stripe-signature'] ?? '')); }
    catch { res.status(400).json({ error: 'Invalid signature.' }); return; }
    await handlePaymentEvent(event);
    res.json({ received: true });
  });

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  // Cross-site request forgery guard for cookie-authenticated writes.
  app.use('/api', (req, _res, next) => {
    const origin = req.headers.origin;
    const unsafe = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);
    if (unsafe && (req.headers['sec-fetch-site'] === 'cross-site' || (origin && config.prod && origin !== new URL(config.publicUrl).origin)))
      return next(new HttpError(403, 'Cross-site request blocked.'));
    next();
  });
  app.use('/api', loadUser);
  app.get('/api/health', (_req, res) => { res.json({ ok: true }); });
  app.use('/api/admin', adminRouter(gateway));
  app.use('/api', storeRouter(gateway, rateLimits));
  app.use('/api', (_req, _res, next) => next(new HttpError(404, 'Not found.')));

  app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '365d', immutable: true }));
  const dist = path.resolve(import.meta.dirname, '../../client/dist');
  const shell = existsSync(path.join(dist, 'index.html')) ? readFileSync(path.join(dist, 'index.html'), 'utf8') : null;
  app.use(seoRouter(shell));
  if (shell) app.use(express.static(dist, { index: false, setHeaders: (res, file) => { if (file.includes(`${path.sep}assets${path.sep}`)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable'); } }));

  const onError: ErrorRequestHandler = (err, req, res, _next) => {
    if (err instanceof ZodError) { res.status(400).json({ error: err.issues.map((i) => `${i.path.join('.') || 'input'}: ${i.message}`).join('; ') }); return; }
    if (err instanceof HttpError) { res.status(err.status).json({ error: err.message, details: err.details }); return; }
    if (err instanceof multer.MulterError) { res.status(400).json({ error: err.message }); return; }
    if (err?.code === 11000) { res.status(409).json({ error: 'That identifier is already in use.' }); return; }
    if (err?.type === 'entity.parse.failed') { res.status(400).json({ error: 'Invalid JSON.' }); return; }
    console.error(new Date().toISOString(), req.method, req.path, err);
    res.status(500).json({ error: 'Something went wrong on our side.' });
  };
  // Page routes: the client app handles anything not matched above.
  if (shell) app.use((req, res, next) => { if (req.method !== 'GET' || path.extname(req.path)) return next(); res.type('html').send(shell); });
  app.use(onError);
  return app;
}
