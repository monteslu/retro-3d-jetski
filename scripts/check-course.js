import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { guides, heading, track } from '../src/bay.js';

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
for (const width of [256, 320]) {
  for (const [x, y, span] of guides(width).flat()) {
    assert.ok(Math.abs(x) + span + 4 <= width / 2);
    assert.ok(y >= 64 && y < 128);
  }
}
const source = readFileSync(new URL('../src/snes.asm', import.meta.url), 'utf8');
assert.match(source, /lda #\$01\s+sta \$2105/i);
assert.equal(source.match(/\$2105\b/g)?.length, 1);
console.log('Sprint geometry, float bounds and SNES Mode 1 passed.');
