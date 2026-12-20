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
  const win = process.argv.includes('--win');
  if (['sms', 'gg', 'msx', 'msx2', 'gb', 'gbc', 'atari2600'].includes(platform)) {
    const gb = platform === 'gb' || platform === 'gbc',
      vcs = platform === 'atari2600';
    const course = vcs
      ? [80, 41, 93, 126, 75, 36, 103]
      : gb
        ? [80, 48, 104, 80, 120, 72, 40, 80, 112, 64, 96, 48]
        : [128, 96, 152, 128, 168, 120, 88, 128, 160, 112, 144, 96];
    route = [];
    let last = course[0];
    for (const [i, goal] of course.entries()) {
      const speed = vcs || gb ? 1 : 1.5,
        dx = goal - last;
      const duration = vcs ? 88 : gb ? (i < 4 ? 48 : 40) : i < 4 ? 96 : 78;
      const turn = Math.min(duration - 3, Math.round(Math.abs(dx) / speed));
      if (turn) route.push(step(turn, 'a', 'up', dx > 0 ? 'right' : 'left'));
      route.push(step(duration - turn, 'a', 'up'));
      last += turn * speed * Math.sign(dx);
      if (!gb && i === 6) break;
    }
  }
  if (platform === 'gba') {
    route = [
      step(300, 'a'),
      step(48, 'a'),
      step(44, 'a', 'left'),
      step(20, 'a'),
      step(34, 'a'),
      step(37, 'a'),
      step(50, 'a', 'right'),
      step(56, 'a'),
      step(35, 'a', 'b'),
    ];
  }
  if (['nes', 'genesis', 'snes'].includes(platform)) {
    const nes = platform === 'nes',
      snes = platform === 'snes';
    const center = nes ? 80 : snes ? 128 : 160;
    let last = center;
    route = [];
    const gates = nes
      ? [80, 49, 106, 78, 123, 72, 39, 84, 117, 67, 103, 53]
      : snes
        ? [128, 78, 170, 125, 197, 115, 62, 134, 187, 107, 165, 85]
        : [160, 98, 212, 156, 246, 144, 78, 168, 234, 134, 206, 106];
    for (let i = 0; i < (win ? 36 : nes ? 12 : 5); i++) {
      const goal = gates[i % 12],
        target = i >= 12 && i < 24 ? center * 2 - goal : goal;
      const duration = nes ? (i === 0 ? 54 : i < 4 ? 52 : 43) : i < 4 ? 120 : 96;
      // On the Mega Drive steering travel halves in the air.
      const diff = target - last;
      let n = 0;
      while (Math.abs(target - last) > 1 && n < duration - 3) {
        last += Math.sign(diff) * (snes || (!nes && n < 56) ? 1 : 2);
        n++;
      }
      if (n) route.push(step(n, 'a', diff > 0 ? 'right' : 'left'));
      route.push(step(duration - n, 'a'));
    }
    if (win) route.push(step(90, 'a'));
  }
  if (win && platform === 'gba') {
    // Each character holds A and the indicated direction for 16 frames.
    // Pulse turbo every third input. No savestates or memory writes.
    const line = [
      '............................L..L.RLLRRL......LRR..R..LRR.LRR........LRL.',
      '.R.....L......R...L.............LR.LRR........LRRLLRR..LRRLL.RLL......L.',
      '..RL............RRLLLRRLL........LRL...RLL....LR.......................L',
      '...RL.....LRRL..R..LRRLLRR........LRL..R......LRRLL..R.LR...LR..........',
      '.L..RLLRRLLRRLLRRL.RLLLRRLL............L..RLL.........RLLRRR.LRRLL......',
      '..........L.L...R.....LR.............................L..RLLRRLLRRLL.RL.R',
      '.L.........R....L....RLLRR.L.......RLLR..L............L...R....LRR.LRR.R',
      'LLR.L.RLLRRLLLRRLL..L..RL............RR..LRRLLLRRLLRR.L.RLL..RLL.......L',
      'R............',
    ].join('');
    route = Array.from(line, (d, i) =>
      step(16, 'a', ...(i % 3 === 1 ? ['b'] : []), ...(d === '.' ? [] : [d === 'L' ? 'left' : 'right'])),
    );
    route.push(step(60, 'a'));
  }
  if (win) {
    if (!['gba', 'snes', 'nes', 'genesis'].includes(platform))
      throw Error('No winning replay recorded for this target');
    for (let i = 0; i < route.length; i += 12) await seq(...route.slice(i, i + 12));
    await shot('win');
  } else if (process.argv.includes('--finish')) {
    const race = ['mac', 'maccolor', 'amiga', 'gba'].includes(platform);
    for (let n = 0; n < (race ? (platform === 'gba' ? 19 : 36) : 6); n++) {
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
      if (i < 6) await shot('race' + i);
    }
  }
} finally {
  await call('host', { op: 'shutdown' });
}
