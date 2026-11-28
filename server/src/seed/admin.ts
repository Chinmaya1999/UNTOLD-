import mongoose from 'mongoose';
import { hashPassword } from '../auth.ts';
import { config } from '../config.ts';
import { User } from '../models.ts';
import { email, password } from '../schemas.ts';

const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error('Usage: ADMIN_EMAIL=you@example.com ADMIN_PASSWORD="at least 10 characters" npm run admin:create');
  process.exit(1);
}
const address = email.parse(ADMIN_EMAIL), secret = password.parse(ADMIN_PASSWORD);
await mongoose.connect(config.mongoUri);
await User.findOneAndUpdate({ email: address },
  { $set: { passwordHash: await hashPassword(secret), role: 'super_admin' }, $setOnInsert: { name: 'Administrator' }, $inc: { tokenVersion: 1 } },
  { upsert: true });
console.log(`Super admin ready: ${address}`);
await mongoose.disconnect();
