import mongoose from 'mongoose';
import { config } from '../config.ts';
import { Collection, Product } from '../models.ts';
import { collections, products } from './catalogue.ts';

/** Inserts catalogue records that do not exist yet. Existing records (and admin edits) are left alone. */
await mongoose.connect(config.mongoUri);
let c = 0, p = 0;
for (const doc of collections) c += (await Collection.updateOne({ slug: doc.slug }, { $setOnInsert: doc }, { upsert: true })).upsertedCount;
for (const doc of products) p += (await Product.updateOne({ slug: doc.slug }, { $setOnInsert: doc }, { upsert: true })).upsertedCount;
console.log(`Added ${c} collections and ${p} products (${collections.length} and ${products.length} in the catalogue).`);
await mongoose.disconnect();
