import assert from 'node:assert/strict';
import { test } from 'node:test';
import { layoutTimeline } from '../src/utils/timeline';

const events = (...dates: string[]) => dates.map(year => ({ year }));

test('an empty timeline has no ticks and a single event is centered', () => {
  assert.deepEqual(layoutTimeline([]), { events: [], months: [] });
  assert.deepEqual(layoutTimeline(events('2024-02-29')), {
    events: [{ year: '2024-02-29', position: 50 }],
    months: [{ label: '2024-02', position: 50 }],
  });
});

test('same-day events have distinct positions and keep their original dates and order', () => {
  const input = events('2022-10', '2026-09-20', '2026-09-20', '2026-12-26', '2026-12-28');
  const result = layoutTimeline(input);
  assert.deepEqual(result.events.map(item => item.year), input.map(item => item.year));
  const positions = result.events.map(item => item.position);
  assert.equal(positions[0], 0);
  assert.equal(positions.at(-1), 100);
  assert.ok(positions.slice(1).every((position, index) => position > positions[index]));
  assert.ok(positions[1] - positions[0] > positions[4] - positions[3]);
  assert.deepEqual(result.months.map(tick => tick.label), ['2022-10', '2026-09', '2026-12']);
});

test('long gaps get more space without crowding out a cluster of recent milestones', () => {
  const { events: points } = layoutTimeline(events('2022-10', '2026-12-26', '2026-12-27', '2026-12-28'));
  const [first, second, third, last] = points.map(item => item.position);
  assert.ok(second - first > third - second);
  assert.ok(third - second >= 20);
  assert.ok(last - third >= 20);
});

test('a zero-duration timeline falls back to event order', () => {
  const { events: points, months } = layoutTimeline(events('2026-09-20', '2026-09-20', '2026-09-20'));
  assert.deepEqual(points.map(item => item.position), [0, 50, 100]);
  assert.equal(months.length, 1);
});

test('a dense timeline uses one axis with spaced month labels and the latest month at the end', () => {
  const dates = Array.from({ length: 38 }, (_, i) => new Date(Date.UTC(2023, i)).toISOString().slice(0, 7));
  const { events: points, months } = layoutTimeline(events(...dates));
  assert.equal(points.length, dates.length);
  assert.deepEqual(months[0], { label: dates[0], position: 0 });
  assert.deepEqual(months.at(-1), { label: dates.at(-1), position: 100 });
  assert.ok(months.slice(1).every((tick, i) => tick.position - months[i].position >= 8));
});
