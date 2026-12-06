export type CuratedStatus = 'untested' | 'verified' | 'mixed' | 'debunked';

export type CuratedCategory = 'electronics' | 'living' | 'food' | 'style' | 'books';

interface CuratedPickBase {
  id: string;
  name: string;
  category: CuratedCategory;
  image?: string;
  source_platform: string;
  source_url?: string;
  collected_date: string;
  community_summary: string;
  keywords: string[];
  used_duration?: string;
  my_cons?: string;
  product_url?: string;
  updated_date?: string;
}

// 状态与实测标记保持一致，已体验条目必须附带个人评价。
export type CuratedPick = CuratedPickBase & (
  | { status: 'untested'; tested: false; my_review?: never }
  | { status: Exclude<CuratedStatus, 'untested'>; tested: true; my_review: string }
);
