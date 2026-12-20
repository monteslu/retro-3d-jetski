// Compare a clean landing with the same replay holding Down. The approach
// must be identical. Only the ski that braces should reach the bend early.
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { server } from './server.js';
import { target } from './targets.js';
import systems from '../systems.json' with { type: 'json' };

const timing = {
  atari5200: [112, 94],
  atari7800: [56, 47],
  pce: [56, 47],
  c64: [112, 94],
  gametank: [122, 102],
  lynx: [138, 112],
  gb: [84, 57],
  gbc: [56, 38],
  gg: [108, 76],
  sms: [108, 76],
  msx: [108, 76],
  msx2: [108, 76],
};
const ids = process.argv.slice(2);
for (const id of ids.length ? ids : Object.keys(timing)) {
  const [takeoff, landing] = timing[id];
  const call = server('jetski-' + id),
    machine = target(id);
  const drive = (frames, keys) =>
    call('input', { op: 'sequence', steps: [{ frames, input: { ports: [keys] } }] });
  const shot = async (label) => {
    const path = resolve('build', id + '-' + label + '.png');
    await call('frame', { op: 'screenshot', path });
    return readFile(path);
  };
  const replay = async (down) => {
    try {
      await call('loadMedia', {
        platform: machine.platform,
        ...machine.load,
        path: resolve('downloads/JetSki-' + id + '.' + systems[id].format),
      });
      await drive(machine.boot, {});
      await drive(takeoff, { a: true, up: true });
      const a = await shot('takeoff-' + down);
      await drive(landing, id === 'c64' ? { b: true, down } : { a: true, down });
      return [a, await shot('exit-' + down)];
    } finally {
      await call('host', { op: 'shutdown' });
    }
  };
  const [launch, normal] = await replay(false),
    [same, fast] = await replay(true);
  assert.ok(launch.equals(same), id + ' inconsistent starting frames');
  assert.ok(!normal.equals(fast), id + ' no visible change after landing');
  console.log(id, 'landing inputs produced distinct exit frames');
}
