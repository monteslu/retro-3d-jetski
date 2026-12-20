import { target } from './targets.js';
// Use romdev's registered tools to play the built media and capture native frames.
import { server } from './server.js';
import { resolve, join } from 'node:path';

import { mkdir } from 'node:fs/promises';

import systems from '../systems.json' with { type: 'json' };
const platform = process.argv[2],
  info = systems[platform];
if (!info) throw Error('Unknown platform');
const call = server('jetski-' + platform);
const out = resolve('screenshots', platform);
await mkdir(out, { recursive: true });
const step = (frames, ...keys) => ({
  frames,
  input: { ports: [Object.fromEntries(keys.map((k) => [k, true]))] },
});
const seq = (...steps) => call('input', { op: 'sequence', steps });
const machine = target(platform);
const shot = (name) => call('frame', { op: 'screenshot', path: join(out, name + '.png') });
try {
  await call('loadMedia', {
    platform: machine.platform,
    ...machine.load,
    path: resolve('downloads/JetSki-' + platform + '.' + info.format),
  });
  await seq(step(machine.boot));
  await shot('start');
  let route = [
    step(146, 'a', 'up'),
    step(15, 'a', 'up', 'left'),
    step(84, 'a', 'up'),
    step(15, 'a', 'up', 'right'),
    step(180, 'a', 'up'),
    step(100, 'a', 'b', 'up'),
  ];
  if (platform === 'nes') {
    let last = 80;
    route = [];
    for (const [i, target] of [80, 49, 106, 78, 123, 72, 39, 84, 117, 67, 103, 53].entries()) {
      const dx = Math.round((target - last) / 2);
      if (dx) route.push(step(Math.abs(dx), 'a', dx > 0 ? 'right' : 'left'));
      route.push(step((i ? 52 : 54) - Math.abs(dx), 'a'));
      last += 2 * dx;
    }
    route.push(step(54, 'a'));
  }
  if (process.argv.includes('--win')) {
    await seq(...route);
    await shot('win');
  } else if (process.argv.includes('--finish')) {
    const race = ['mac', 'maccolor', 'amiga', 'gba'].includes(platform);
    for (let n = 0; n < (race ? (platform === 'amiga' || platform === 'mac' ? 32 : 19) : 6); n++) {
      if (process.argv.includes('--turbo') && platform === 'gba') {
        await seq(...Array.from({ length: 20 }, () => [step(32, 'a'), step(8, 'a', 'b')]).flat());
      } else await seq(step(800, 'a', 'up', ...(race ? [] : ['left'])));
      if (race && n % 3 === 2) await shot('lap' + n);
    }
    await shot(process.argv.includes('--turbo') ? 'turbo' : 'finish');
    await seq(step(race ? 150 : 32), step(race ? 200 : 42, 'a', 'up'));
    await shot('retry');
  } else if (process.argv.includes('--video')) {
    let v = await call('frame', {
      op: 'video',
      steps: route,
      frames: route.reduce((n, s) => n + s.frames, 0),
      path: resolve('downloads/JetSki-' + platform + '.mp4'),
      video: { scale: platform.startsWith('mac') ? 1 : 3, crf: 15, preset: 'veryfast' },
    });
    console.log(v.path, v.duration, v.audio?.peak);
  } else {
    for (const [i, s] of route.entries()) {
      await seq(s);
      await shot('race' + i);
    }
  }
} finally {
  await call('host', { op: 'shutdown' });
}
