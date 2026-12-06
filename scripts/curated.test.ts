import assert from 'node:assert/strict';
import { test } from 'node:test';
import { curatedPicks, filterCuratedPicks, validateCuratedPicks } from '../src/utils/curated';
import type { CuratedPick } from '../src/types/curated';

const defaults = { category: 'all', status: 'all', source: 'all', query: '' };
const reviewed: CuratedPick = { ...curatedPicks[0], id: 'tested-device', status: 'verified', tested: true, source_platform: 'V2EX', used_duration: '4 months', my_review: 'Reliable keyboard', my_cons: 'Heavy for travel', product_url: 'https://example.com/product', updated_date: '2026-12-07' };

test('seed preserves all 36 collected items with the recorded personal review', () => {
  assert.equal(curatedPicks.length, 36);
  assert.deepEqual(curatedPicks.reduce<Record<string, number>>((counts, item) => { counts[item.category] = (counts[item.category] ?? 0) + 1; return counts; }, {}), { electronics: 8, living: 10, food: 6, style: 8, books: 4 });
  const personallyTested = curatedPicks.filter(item => item.tested);
  assert.equal(personallyTested.length, 1);
  assert.equal(personallyTested[0].id, 'zeiss-cleaning-wipes');
  assert.equal(personallyTested[0].status, 'verified');
  assert.equal(personallyTested[0].my_review, '我用过，感觉非常不错。');
  assert.ok(curatedPicks.filter(item => !item.tested).every(item => item.status === 'untested' && item.my_review === undefined));
  assert.ok(curatedPicks.every(item => item.product_url === undefined));
  assert.ok(curatedPicks.every(item => item.source_url === 'https://x.com/hitw93/status/2128776228471767417?a=iUgYz6OHnrZx0mf_ON0&s=46'));
});

test('filters compose category, status, source and case-insensitive search terms', () => {
  assert.equal(filterCuratedPicks(curatedPicks, defaults).length, 36);
  assert.equal(filterCuratedPicks(curatedPicks, { ...defaults, category: 'books' }).length, 4);
  assert.equal(filterCuratedPicks(curatedPicks, { ...defaults, category: 'electronics', query: ' apple  手机 ' })[0].id, 'iphone-air');
  assert.deepEqual(filterCuratedPicks(curatedPicks, { ...defaults, status: 'verified' }).map(item => item.id), ['zeiss-cleaning-wipes']);
  assert.equal(filterCuratedPicks(curatedPicks, { ...defaults, source: 'V2EX' }).length, 0);
  assert.equal(filterCuratedPicks(curatedPicks, { ...defaults, query: 'no-such-product' }).length, 0);
  assert.equal(filterCuratedPicks([reviewed], { ...defaults, category: 'electronics', status: 'verified', source: 'V2EX', query: 'keyboard heavy' }).length, 1);
  assert.equal(filterCuratedPicks([{ ...reviewed, keywords: undefined } as unknown as CuratedPick], { ...defaults, query: 'keyboard' }).length, 1);
});

test('all reviewed states require consistent flags and an actual review', () => {
  for (const status of ['verified', 'mixed', 'debunked'] as const) {
    assert.equal(validateCuratedPicks([{ ...reviewed, status }])[0].status, status);
    assert.throws(() => validateCuratedPicks([{ ...reviewed, status, tested: false }]), /do not match/);
    assert.throws(() => validateCuratedPicks([{ ...reviewed, status, my_review: '' }]), /do not match/);
  }
  assert.throws(() => validateCuratedPicks([{ ...curatedPicks[0], tested: true }]), /do not match/);
  assert.throws(() => validateCuratedPicks([{ ...curatedPicks[0], my_review: 'Not tested' }]), /do not match/);
});

test('data boundary rejects broken IDs, missing fields, dates and unsafe links', () => {
  assert.throws(() => validateCuratedPicks({}), /array/);
  assert.throws(() => validateCuratedPicks([null]), /Invalid/);
  assert.throws(() => validateCuratedPicks([{ ...reviewed, name: '' }]), /Missing/);
  assert.throws(() => validateCuratedPicks([{ ...reviewed, id: 'Bad ID' }]), /ID/);
  assert.throws(() => validateCuratedPicks([reviewed, reviewed]), /duplicate/);
  assert.throws(() => validateCuratedPicks([{ ...reviewed, category: 'unknown' }]), /Unknown/);
  assert.throws(() => validateCuratedPicks([{ ...reviewed, status: 'unknown' }]), /Unknown/);
  for (const date of ['yesterday', '2026-02-31', '', 42]) assert.throws(() => validateCuratedPicks([{ ...reviewed, collected_date: date }]), /date/);
  for (const url of ['javascript:alert(1)', 'http://example.com', 'not a URL', 42]) assert.throws(() => validateCuratedPicks([{ ...reviewed, source_url: url }]), /HTTPS/);
  for (const field of ['used_duration', 'my_review', 'my_cons']) assert.throws(() => validateCuratedPicks([{ ...reviewed, [field]: 42 }]), /field|match/);
  for (const keywords of ['keyword', [42]]) assert.throws(() => validateCuratedPicks([{ ...reviewed, keywords }]), /keywords/);
  assert.equal(validateCuratedPicks([{ ...reviewed, image: 'https://example.com/photo.jpg' }]).length, 1);
});
