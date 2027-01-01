import assert from 'node:assert/strict';
import { test } from 'node:test';
import { changeView, maxScale } from '../src/utils/imageZoom';

const image = { width: 2000, height: 1200 };
const frame = { width: 800, height: 600 };
const center = { x: 0, y: 0, scale: 1 };

test('fit centers the whole image for both wide and tall viewports', () => {
  const panned = { x: 200, y: -90, scale: 1 };
  assert.deepEqual(changeView(image, frame, panned, 0), { x: 0, y: 0, scale: 0.4, minimum: 0.4 });
  const wide = { width: 1200, height: 300 };
  assert.deepEqual(changeView(image, wide, panned, 0), { x: 0, y: 0, scale: 0.25, minimum: 0.25 });
  assert.deepEqual(changeView(frame, image, panned, 0), { ...center, minimum: 1 });
});

test('wheel and pinch zoom preserve the image point under the anchor', () => {
  const anchor = { x: -150, y: 20 };
  const view = { x: 30, y: -40, scale: 1 };
  const zoomed = changeView(image, frame, view, 2, anchor);
  assert.deepEqual(zoomed, { x: 210, y: -100, scale: 2, minimum: 0.4 });
  assert.deepEqual(changeView(image, frame, zoomed, 1, anchor), { ...view, minimum: 0.4 });
  assert.equal(changeView(image, frame, view, 100).scale, maxScale);
});

test('drag follows pointer movement without exposing space past an edge', () => {
  const moved = changeView(image, frame, center, 1, { x: 12, y: 6 }, { x: -8, y: 50 });
  assert.deepEqual(moved, { x: -20, y: 44, scale: 1, minimum: 0.4 });
  const edge = changeView(image, frame, moved, 1, undefined, { x: -900, y: 900 });
  assert.deepEqual(edge, { x: -600, y: 300, scale: 1, minimum: 0.4 });
  assert.deepEqual(changeView(image, frame, edge, 0.5), { x: -100, y: 0, scale: 0.5, minimum: 0.4 });
});
