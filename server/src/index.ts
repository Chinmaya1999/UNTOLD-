import mongoose from 'mongoose';
import { createApp } from './app.ts';
import { config } from './config.ts';

await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 5000 }).catch((e) => {
  console.error(`Cannot reach MongoDB. Start it with "npm run db" or set MONGODB_URI.\n${e.message}`);
  process.exit(1);
});
const server = createApp().listen(config.port, () => {
  console.log(`UNTOLD API on http://localhost:${config.port} (payments ${config.stripeSecret && config.stripeWebhookSecret ? 'enabled' : 'not configured'})`);
});
for (const signal of ['SIGINT', 'SIGTERM'] as const)
  process.once(signal, () => { server.close(async () => { await mongoose.disconnect(); process.exit(0); }); setTimeout(() => process.exit(0), 3000).unref(); });
