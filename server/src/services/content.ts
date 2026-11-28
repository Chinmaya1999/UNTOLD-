import type { Settings, SiteContent } from '../../../shared/types.ts';
import { Doc } from '../models.ts';
import { defaultContent, defaultSettings } from '../seed/defaults.ts';

export async function getSettings(): Promise<Settings> {
  const d = await Doc.findOne({ key: 'settings' }).lean();
  return { ...defaultSettings, ...(d?.data as Partial<Settings> | undefined) };
}
export async function getContent(): Promise<SiteContent> {
  const docs = await Doc.find({ key: /^content:/ }).lean();
  const out = structuredClone(defaultContent) as unknown as Record<string, object>;
  for (const d of docs) { const k = d.key.slice(8); if (k in out) out[k] = { ...out[k], ...(d.data as object) }; }
  return out as unknown as SiteContent;
}
export const saveDoc = (key: string, data: object) => Doc.updateOne({ key }, { data }, { upsert: true });
