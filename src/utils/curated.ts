import rawPicks from '../data/curated.json';
import type { CuratedPick, CuratedStatus, CuratedCategory } from '../types/curated';

export const curatedCategories: Record<CuratedCategory, string> = {
  electronics: '电子设备', living: '生活好物', food: '好吃好喝', style: '穿衣穿鞋', books: '纸质书籍',
};

export const curatedStatuses: Record<CuratedStatus, { label: string; short: string; description: string }> = {
  untested: { label: '待体验', short: '先收藏', description: '来自社区推荐，我还没有亲自体验。' },
  verified: { label: '亲测推荐', short: '值得留', description: '亲自使用后，确认值得推荐。' },
  mixed: { label: '因人而异', short: '看需求', description: '有可取之处，也有需要留意的使用门槛。' },
  debunked: { label: '亲测避坑', short: '不适合', description: '实际使用未达预期，留下原因供参考。' },
};

function isHttpsUrl(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  try { return new URL(value).protocol === 'https:'; } catch { return false; }
}

// 入口校验让状态与体验保持一致，避免把社区收藏误标为亲测。
export function validateCuratedPicks(data: unknown): CuratedPick[] {
  if (!Array.isArray(data)) throw new Error('Curated picks must be an array');
  const ids = new Set<string>();
  for (const item of data) {
    if (!item || typeof item !== 'object') throw new Error('Invalid curated item');
    const required = ['id', 'name', 'source_platform', 'community_summary'];
    if (required.some(key => typeof item[key] !== 'string' || !item[key].trim())) throw new Error('Missing curated item field');
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.id) || ids.has(item.id)) throw new Error('Invalid or duplicate curated item ID');
    ids.add(item.id);
    if (!Object.hasOwn(curatedCategories, item.category) || !Object.hasOwn(curatedStatuses, item.status)) throw new Error('Unknown curated category or status');
    for (const key of ['collected_date', 'updated_date']) {
      if (key === 'updated_date' && item[key] === undefined) continue;
      if (typeof item[key] !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(item[key]) || Number.isNaN(Date.parse(item[key])) || new Date(item[key]).toISOString().slice(0, 10) !== item[key]) throw new Error('Invalid curated date');
    }
    if (item.status === 'untested' ? item.tested !== false || item.my_review !== undefined : item.tested !== true || typeof item.my_review !== 'string' || !item.my_review.trim()) throw new Error('Curated status and review do not match');
    for (const key of ['source_url', 'product_url', 'image']) {
      if (item[key] !== undefined && !isHttpsUrl(item[key])) throw new Error('Curated links must use HTTPS');
    }
    for (const key of ['used_duration', 'my_review', 'my_cons']) {
      if (item[key] !== undefined && typeof item[key] !== 'string') throw new Error('Invalid curated review field');
    }
    if (item.keywords !== undefined && (!Array.isArray(item.keywords) || item.keywords.some((word: unknown) => typeof word !== 'string'))) throw new Error('Invalid curated keywords');
  }
  return data as CuratedPick[];
}

export const curatedPicks = validateCuratedPicks(rawPicks);

export interface CuratedFilters {
  query: string;
  category: string;
  status: string;
  source: string;
}

export function filterCuratedPicks(picks: CuratedPick[], filters: CuratedFilters): CuratedPick[] {
  const terms = filters.query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return picks.filter(item => {
    if (filters.category !== 'all' && item.category !== filters.category) return false;
    if (filters.status !== 'all' && item.status !== filters.status) return false;
    if (filters.source !== 'all' && item.source_platform !== filters.source) return false;
    const text = [item.name, item.community_summary, item.my_review, item.my_cons, ...(item.keywords ?? []), curatedCategories[item.category]].join(' ').toLocaleLowerCase();
    return terms.every(term => text.includes(term));
  });
}
