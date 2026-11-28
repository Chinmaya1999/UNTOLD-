import { randomBytes } from 'node:crypto';

const prod = process.env.NODE_ENV === 'production';
const required = (name: string, fallback: string) => {
  const v = process.env[name];
  if (v) return v;
  if (prod) throw new Error(`${name} must be set in production`);
  return fallback;
};

export const config = {
  prod,
  port: Number(process.env.PORT ?? 4000),
  mongoUri: required('MONGODB_URI', 'mongodb://127.0.0.1:27017/untold'),
  jwtSecret: required('JWT_SECRET', randomBytes(32).toString('hex')),
  publicUrl: required('PUBLIC_URL', 'http://localhost:5180').replace(/\/$/, ''),
  stripeSecret: process.env.STRIPE_SECRET_KEY ?? '',
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? '',
  s3: {
    bucket: process.env.S3_BUCKET ?? '', region: process.env.S3_REGION ?? 'auto',
    endpoint: process.env.S3_ENDPOINT ?? '', publicBase: (process.env.S3_PUBLIC_BASE_URL ?? '').replace(/\/$/, ''),
  },
  /** Browser protections that only work over HTTPS follow the public address, not NODE_ENV. */
  https: (process.env.PUBLIC_URL ?? '').startsWith('https://'),
  trustProxy: Number(process.env.TRUST_PROXY ?? 0),
};
if (prod && config.jwtSecret.length < 32) throw new Error('JWT_SECRET must be at least 32 characters');
