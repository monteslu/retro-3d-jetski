// Exercise the second ramp. A gate counted as passed even when it had
// no deck in 0.1.10, so check airborne state too and save frames for review.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { mkdir } from 'node:fs/promises';

export async function checkRamps(id, call, route) {
  // Second crossing, flight length, RAM base, gate index, air timer.
  const course = {
    snes: [316, 56, 0, 0x40, 0x43],
    genesis: [316, 56], // Compiled C state. Review its snapshots.
    atari2600: [255, 42, 0, 1, 3],
    gb: [228, 42, 0, 10, 13], gbc: [200, 28, 0, 10, 13],
    msx: [252, 52, 49168, 32, 36], msx2: [252, 52, 16, 32, 36],
    gg: [252, 52, 16, 32, 36], sms: [252, 52, 16, 32, 36],
    pce: [210, 32, 160, 12, 11], atari7800: [210, 32, 160, 12, 11],
    c64: [266, 64, 160, 12, 11], atari5200: [266, 64, 160, 12, 11],
    gametank: [296, 73, 160, 12, 11], lynx: [326, 78, 192, 12, 11],
  };
  if (!course[id]) throw Error('Choose a twin-post Sprint or Atari 2600 build');
  const [cross, flight, offset, gate, air] = course[id];
  const dir = resolve('build/ramps', id);
  await mkdir(dir, { recursive: true });
  let clock = 0;
  const states = [];
  for (const [label, end] of [['deck', cross - 24], ['air', cross + Math.round(flight / 2)], ['water', cross + flight + 10]]) {
    const steps = [];
    let start = 0;
    for (const s of route) {
      const stop = start + s.frames;
      const frames = Math.min(stop, end) - Math.max(start, clock);
      if (frames > 0) steps.push({ ...s, frames });
      start = stop;
    }
    assert.equal(steps.reduce((t,s) => t+s.frames, 0), end-clock);
    await call('input', { op: 'sequence', steps });
    clock = end;
    await call('frame', { op: 'screenshot', path: resolve(dir, label + '.png') });
    if (id === 'snes' && label === 'deck') {
      // Compare the chevron between the posts, independent of PNG encoding.
      // The animated sea, HUD and rider are outside this strip.
      const lip = path => execFileSync('ffmpeg', [
        '-v', 'error', '-i', path, '-vf', 'crop=42:8:82:122',
        '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-',
      ]);
      assert.ok(lip(resolve(dir, 'deck.png')).equals(lip('screenshots/snes/ramp-deck.png')),
        'Second SNES ramp does not match the reviewed approach');
    }
    if (offset === undefined) continue;
    const m = await call('memory', {
      op: 'read', region: 'system_ram', offset, length: Math.max(gate,air)+1, inline: true,
    });
    const bytes = Buffer.from(m.hex, 'hex');
    states.push([bytes[gate],bytes[air]]);
  }
  if (states.length) {
    console.log(id, states);
    assert.deepEqual(states.map(([g,t]) => [g,t>0]), [[1,false],[2,true],[2,false]]);
  }
}
