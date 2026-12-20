// Sample velocity AND course distance. A moving ocean alone is not motion.
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { server } from './server.js';
import { target } from './targets.js';
import systems from '../systems.json' with { type: 'json' };

// RAM region offsets differ even on machines with the same CPU.
const layouts = {
  nes: [160, 10, 15],
  c64: [160, 10, 15],
  atari7800: [160, 10, 15],
  pce: [160, 10, 15],
  gametank: [160, 10, 15],
  lynx: [192, 10, 15],
  atari5200: [160, 10, 15],
  sms: [16, 35, 43],
  gg: [16, 35, 43],
  msx: [49168, 35, 43],
  msx2: [16, 35, 43],
  gb: [0, 9, 25],
  gbc: [0, 9, 25],
  snes: [0, 6, 0x47],
  atari2600: [0, 14, 8],
};
const ids = process.argv.slice(2);
for (const id of ids.length ? ids : Object.keys(layouts)) {
  const [offset, distance, velocity] = layouts[id];
  const call = server('jetski-' + id);
  const machine = target(id);
  async function sample(frames, pad = {}) {
    await call('input', { op: 'sequence', steps: [{ frames, input: { ports: [pad] } }] });
    const result = await call('memory', {
      op: 'read', region: 'system_ram', offset, length: Math.max(distance, velocity) + 1, inline: true,
    });
    const data = Buffer.from(result.hex, 'hex');
    return [data[distance], data[velocity]];
  }
  try {
    await call('loadMedia', {
      platform: machine.platform, ...machine.load,
      path: resolve('downloads/JetSki-' + id + '.' + systems[id].format),
    });
    assert.deepEqual(await sample(machine.boot), [0, 0], id);
    const gas = { up: true, a: true };
    const start = await sample(4, gas);
    const full = await sample(28, gas);
    const glide = await sample(9);
    const rest = await sample(120);
    assert.ok(start[1] < full[1], id + ' must build speed');
    assert.ok(glide[0] > full[0] && glide[1] > 0, id + ' stopped on release');
    assert.equal(rest[1], 0, id + ' kept creeping');
    assert.deepEqual(await sample(30), rest, id + ' moved at rest');
    console.log(id, 'velocity', [start, full, glide, rest].map(s => s[1]).join(' -> '));
  } finally {
    await call('host', { op: 'shutdown' });
  }
}
