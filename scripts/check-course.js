import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { shore } from '../src/coast.js';
import circuit from '../src/atoll.json' with { type: 'json' };
import { deck } from '../src/sprint.js';
import { ring } from '../src/slalom.js';
import { heading, track } from '../src/bay.js';

// Check every resolution used by Sprint, including the north crossing.
// A raw unsigned subtraction here would fling the ski across the screen.
for (const steps of [16, 24, 32, 48, 60]) {
  const { direction, force, lead } = track(steps);
  assert.equal(direction.length, 12 * steps);
  assert.equal(
    force.reduce((a, b) => a + b),
    128,
  );
  let x = 0,
    y = 0;
  for (const [i, bearing] of direction.entries()) {
    assert.equal((bearing + force[i]) & 127, direction[(i + 1) % direction.length]);
    assert.ok(Math.abs(force[i]) <= 3);
    assert.ok(Math.abs(lead[i]) <= 64);
    x += Math.sin(2 * Math.PI * heading(i / steps));
    y += Math.cos(2 * Math.PI * heading(i / steps));
  }
  assert.ok(Math.hypot(x, y) < 1e-8);
  for (let i = 0; i < 12; i++) {
    const delta = force.slice(i * steps, (i + 1) * steps).reduce((a, b) => a + b);
    assert.equal(delta, [0, -16, 30, -10, 28, 32][i % 6]);
  }
}
// A valid approach pose needs a continuous deck between the posts.
for (const [pixel, count] of [[deck, 60], [ring, 14]]) {
  for (let pose = 0; pose < count; pose++) {
    for (let x = 0; x < 5; x++) {
      assert.ok(pixel(x, 0, pose), `Missing ${pixel.name} deck at pose ${pose}, x=${x}`);
    }
  }
}
const source = readFileSync(new URL('../src/snes.asm', import.meta.url), 'utf8');
assert.match(source, /lda #\$01\s+sta \$2105/i);
assert.equal(source.match(/\$2105\b/g)?.length, 1);
console.log('Sprint geometry, all ramp poses and SNES Mode 1 passed.');

// The 1 MiB coast atlas sits between the wave frames and reciprocal table.
const { data, points } = shore();
assert.equal(points.length, 512);
assert.equal(data.length, 0xb00000 - 0xa00000);
assert.ok(0x20000 + 256 * 240 * 160 <= 0xa00000);
assert.ok(data.every((ink) => ink >= 240));
for (const [i, [x, z, height]] of points.entries()) {
  const [cx, cz, heading] = circuit.track[i & 255];
  const a = (heading * Math.PI) / 128;
  const offset = (z - cz) * Math.cos(a) - (x - cx) * Math.sin(a);
  assert.ok((i < 256 ? -offset : offset) > 150);
  assert.ok(height > 0 && height < 256);
}
console.log('GBA bank clearance and texture layout passed.');

// Each port changes data sources at a different raster line. A bank must
// reach down past the horizon without overwriting the independent waves.
import { channel } from '../src/channel.js';
for (const [w, h, rows, views] of [
  [40, 84, 30, 88],
  [128, 128, 53, 24],
  [160, 208, 88, 30],
  [160, 102, 51, 48],
  [160, 96, 38, 60],
  [160, 144, 48, 48],
  [160, 144, 72, 48],
  [160, 200, 72, 60],
  [256, 192, 96, 48],
  [256, 224, 112, 60],
  [256, 96, 96, 72],
  [320, 96, 96, 128],
]) {
  const pixels = new Uint8Array(w * h).fill(255);
  for (let n = 0; n < views; n++) {
    channel(pixels, w, h, n / views, rows);
    assert.ok(pixels.subarray(0, w * rows).every((c) => c < 16));
    assert.ok(pixels.subarray(Math.ceil(rows * 0.6) * w, w * rows).some((c) => c >= 10));
    assert.ok(pixels.subarray(w * rows).every((c) => c === 255));
  }
}
console.log('Sprint shorelines, palette indices and water split boundaries passed.');

// Each scene needs a completely filled water plane, including the lower
// edge at peak swell. Frames wrap as the boat advances past phase 255.
import { surface } from '../src/gba-sky.js';
const water = (phase) => surface(phase).subarray(45 * 240);
assert.deepEqual(water(256), water(0));
for (const phase of [0, 19, 56, 100, 135, 196, 230, 255]) {
  const frame = water(phase);
  assert.ok(frame.every((index) => index >= 48));
  assert.ok(frame.filter((index) => index >= 225).length < frame.length / 20);
}
console.log('GBA wave coverage, highlight bounds and phase wrap passed.');

// MARIA applies one palette per 20x8 object. The first six rows must
// share the sky palette even as palms and the lighthouse cross a seam.
import { makeProject as build7800 } from '../src/atari7800.js';
const views7800 = build7800().files['views.bin'];
for (let bank = 0; bank < 30; bank++) {
  const start = bank * 16384 + 0x2b00;
  const sky = views7800.subarray(start, start + 6 * 8);
  assert.equal(sky.length, 48);
  assert.ok(sky.every(value => (value >> 5) === 3), '7800 sky palette changed in bank ' + bank);
}
console.log('Atari 7800 horizon palettes passed across all 30 banks.');
