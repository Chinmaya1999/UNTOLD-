import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import sharp from 'sharp';
import { config } from '../config.ts';
import { HttpError } from './orders.ts';

export const UPLOAD_DIR = path.resolve(import.meta.dirname, '../../uploads');

async function put(name: string, body: Buffer, type: string): Promise<string> {
  const { bucket, region, endpoint, publicBase } = config.s3;
  if (bucket) {
    if (!publicBase) throw new Error('S3_PUBLIC_BASE_URL is required when S3_BUCKET is set');
    const s3 = new S3Client({ region, ...(endpoint ? { endpoint, forcePathStyle: true } : {}) });
    await s3.send(new PutObjectCommand({ Bucket: bucket, Key: `media/${name}`, Body: body, ContentType: type, CacheControl: 'public, max-age=31536000, immutable' }));
    return `${publicBase}/media/${name}`;
  }
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, name), body);
  return `/uploads/${name}`;
}

/** Images are re-encoded (which also proves they are images) into a full and a small WebP. */
export async function storeUpload(buffer: Buffer, mime: string) {
  const id = randomUUID();
  if (mime.startsWith('image/')) {
    const encode = (width: number) => sharp(buffer).rotate().resize({ width, height: width * 2, fit: 'inside', withoutEnlargement: true }).webp({ quality: 85 }).toBuffer();
    let full: Buffer, small: Buffer;
    try { [full, small] = await Promise.all([encode(2200), encode(640)]); }
    catch { throw new HttpError(400, 'That file is not a readable image.'); }
    await put(`${id}@sm.webp`, small, 'image/webp');
    return { url: await put(`${id}.webp`, full, 'image/webp'), type: 'image', bytes: full.length };
  }
  const isMp4 = mime === 'video/mp4' && buffer.subarray(4, 8).toString() === 'ftyp';
  const isWebm = mime === 'video/webm' && buffer.readUInt32BE(0) === 0x1a45dfa3;
  if (!isMp4 && !isWebm) throw new HttpError(400, 'Upload a JPG, PNG, WebP, AVIF, MP4 or WebM file.');
  return { url: await put(`${id}.${isMp4 ? 'mp4' : 'webm'}`, buffer, mime), type: 'video', bytes: buffer.length };
}
