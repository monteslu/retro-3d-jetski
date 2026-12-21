import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { renameSync } from 'node:fs';
import { target } from './targets.js';
// Use romdev's registered tools to play the built media and capture native frames.
import { server } from './server.js';
import { resolve, join } from 'node:path';

import { mkdir, copyFile } from 'node:fs/promises';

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
// The PAL core sends two horizontal samples per low-resolution pixel.
// Present the 320x200 active picture in its 4:3 display aspect ratio.
function displayCapture(path, video = false) {
  if (!['gb','amiga','atari2600'].includes(platform)) return;
  // The DMG outputs shade indices. Apply an olive LCD transfer curve
  // after capture so Game Boy Color retains its own hardware palette.
  const filter = platform === 'atari2600'
    ? (video ? 'crop=480:582:0:0,scale=960:720:flags=neighbor,setsar=1'
             : 'crop=160:194:0:0,scale=320:240:flags=neighbor,setsar=1')
    : platform === 'gb'
    ? 'format=rgb24,lutrgb=r=16+140*val/255:g=46+142*val/255:b=31+34*val/255,format=' + (video ? 'yuv420p' : 'rgb24')
    : video
    ? 'crop=1920:600:120:54,scale=960:720:flags=neighbor,setsar=1'
    : 'crop=640:200:40:18,scale=320:240:flags=neighbor,setsar=1';
  const tmp = resolve('build', platform + (video ? '-video.mp4' : '-shot.png'));
  execFileSync('ffmpeg', [
    '-loglevel',
    'error',
    '-y',
    '-threads',
    '2',
    '-i',
    path,
    '-vf',
    filter,
    ...(video
      ? [
          '-c:v',
          'libx264',
          '-threads',
          '2',
          '-preset',
          'veryfast',
          '-crf',
          '14',
          '-c:a',
          'copy',
          '-movflags',
          '+faststart',
        ]
      : ['-frames:v', '1']),
    tmp,
  ]);
  renameSync(tmp, path);
}
const shot = async (name) => {
  const path = join(out, name + '.png');
  await call('frame', { op: 'screenshot', path });
  displayCapture(path);
};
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
  const checkpoints = [];
  // Normal pad input only. Turn into the apex and unwind before the next gate.
  const bends = [0, -16, 30, -10, 28, 32];
  const lane = (i) =>
    i < 0 ? 0 : [0, -16, 8, 16, 0, -8, 8, 16, -8, -16, 0, 8][i % 12] * (i >= 12 && i < 24 ? -1 : 1);
  const shift = (i) => lane(i) - lane(i - 1);
  if (['sms', 'gg', 'msx', 'msx2', 'gb', 'gbc'].includes(platform)) {
    const gb = platform.startsWith('gb');
    route = [];
    for (let i = 0; i < 5; i++) {
      const dx = bends[i % 6] + shift(i) / (gb ? 1 : 2),
        tick = gb ? (platform === 'gb' ? 3 : 2) : 2;
      const duration = tick * (i === 0 ? (gb ? 28 : 54)
        : gb && platform === 'gb' ? (i < 4 ? 48 : 40) : i < 4 ? 72 : 56);
      const steer = Math.min(duration - tick, tick * Math.round(Math.abs(dx) * (gb ? 0.5 : 2 / 3)));
      if (steer) route.push(step(steer, 'a', 'up', dx > 0 ? 'right' : 'left'));
      route.push(step(duration - steer, 'a', 'up'));
    }
  }
  const ticks = { atari7800: 1, pce: 1, atari5200: 2, c64: 2, gametank: 2.1, lynx: 2.45 };
  if (ticks[platform]) {
    const scale = ticks[platform];
    route = [];
    for (let i = 0; i < 5; i++) {
      const duration = Math.round((i === 0 ? 56 : (i < 4 ? 154 : 128) / (scale === 1 ? 1 : 2)) * scale),
        turn = bends[i % 6] + shift(i) / 2;
      const steer = Math.round(Math.abs(turn) * scale),
        coast = Math.floor((duration - steer) / 2);
      if (steer) route.push(step(coast, 'a', 'up'), step(steer, 'a', 'up', turn > 0 ? 'right' : 'left'));
      route.push(step(steer ? duration - coast - steer : duration, 'a', 'up'));
    }
  }
  const skiState = async () => Buffer.from((await call('memory', {
    op: 'read', region: 'system_ram', offset: 0, length: 18, inline: true,
  })).hex, 'hex');
  const nesResult = async () => Buffer.from((await call('memory', {
    op: 'read', region: 'system_ram', offset: 0xac, length: 3, inline: true,
  })).hex, 'hex');
  const snesState = async () => Buffer.from((await call('memory', {
    op: 'read', region: 'system_ram', offset: 0, length: 0x50, inline: true,
  })).hex, 'hex');
  if (platform === 'atari2600') {
    // The screenshot test deliberately misses one gate and coasts
    // into the next. Record the clean racing line for the showcase.
    const practice = !win && !process.argv.includes('--video');
    // The win replay takes every ramp, including the mirrored second lap.
    route = [];
    let x = 80;
    for (let lap = 0; lap < (win ? 3 : 1); lap++) {
      for (const mark of [80, 41, 93, 126, 75, 36, 103]) {
        const goal = practice && mark === 93 ? 118 : lap === 1 ? 160 - mark : mark;
        const n = Math.abs(goal - x);
        if (n) route.push(step(n, 'b', goal > x ? 'right' : 'left'));
        if (practice && mark === 126) route.push(step(28), step(132, 'b'));
        else route.push(step((route.length ? 151 : 104) - n, 'b'));
        x = goal;
      }
    }
    if (win) {
      await seq(step(16, 'b'));
      assert.equal((await skiState())[8], 16);
      await seq(step(16, 'b'));
      const full = await skiState();
      assert.equal(full[8], 32);
      await seq(step(24));
      const coast = await skiState();
      assert.ok(coast[14] > full[14] && coast[8] === 20);
      await seq(step(40));
      const rest = await skiState();
      assert.equal(rest[8], 0);
      await seq(step(30));
      assert.equal((await skiState())[14], rest[14]);
      await seq(step(32, 'b'), step(11, 'down'));
      assert.equal((await skiState())[8], 0);
      await seq(step(4, 'start'));
    }
  }
  if (['nes', 'genesis', 'snes'].includes(platform)) {
    const nes = platform === 'nes',
      snes = platform === 'snes';
    route = [];
    for (let i = 0; i < (win ? 36 : nes ? 12 : 6); i++) {
      // 512 half-units per gate. A level landing carries 16 half-units.
      const duration = nes
        ? (i === 0 ? 113 : i < 4 ? (i === 1 ? 100 : 103) : [1, 4, 8, 11].includes(i % 12) ? 83 : 86)
        : !i ? 136 : i < 4 ? 180 : 144;
      const diff =
        bends[i % 6] * (i >= 12 && i < 24 ? -1 : 1) + (nes ? 0 : snes ? shift(i) * 0.6875 : shift(i));
      const distance = Math.round(Math.abs(diff) * (nes ? 1 : snes ? 2 : 3));
      const n = nes || snes ? distance : distance / 2;
      const coast = nes && !n ? 0 : Math.floor((duration - n) / 2);
      if (snes && win && i > 0 && i < 12) {
        // Sample just past the line, before the next turn.
        assert.ok(coast >= 8);
        route.push(step(8, 'a'));
        checkpoints.push(route.length);
        if (coast > 8) route.push(step(coast - 8, 'a'));
      } else if (coast) route.push(step(coast, 'a'));
      if (n) route.push(step(n, 'a', diff > 0 ? 'right' : 'left'));
      route.push(step(duration - n - coast, 'a'));
      if (nes && win && [0, 3, 7, 10].includes(i % 12)) checkpoints.push(route.length);
    }
    if (win) route.push(step(90, 'a'));
  }
  const sample = !win && !process.argv.includes('--finish');
  if (sample && platform.startsWith('mac')) {
    // Approach the left ramp after the pack clears. The two display
    // modes reach the same turn at different controller frames.
    const mono = platform === 'mac';
    await seq(step(mono ? 470 : 400, 'up', 'a'));
    route = [
      step(mono ? 130 : 135, 'up', 'a'),
      step(mono ? 95 : 80, 'up', 'a', 'left'),
      ...Array.from({ length: 8 }, () => step(90, 'up', 'a')),
    ];
  }
  if (sample && platform === 'amiga') {
    await seq(step(845, 'up', 'a'));
    route = Array.from({ length: 20 }, () => step(50, 'a', 'up'));
  }
  if ((win || sample) && platform === 'gba') {
    // Each character holds A and the indicated direction for 16 frames.
    // Pulse turbo every third input. No savestates or memory writes.
    const line = [
      '............................L..L.R................R..L.RLL.R........LR..',
      'LRR......LRRLLRR.LR..LRRLLRRLL......LLRR........LRRLLRR.L....LRRLLRRLL..',
      '..L..R.............RRL.LR...........LR.LRR....LR...LRR..................',
      '..L..RLLRRLL......R...LRRLL.R.L.......L..LRR....LRRLLRRL....LR..........',
      '...L...R.LRRLL.RLL.RL...LRRLL...........L..RL............RRLL....L.RLL..',
      '....L...RLL.RLL..LRRLLRRLLRRLLRRLL.RLL....L...RLLRRLL......R..LRR.LRRLLR',
      'R......L..RLLRRLL.......RLL....L.RLL........L...RLLRRLLRRLL.....R..R...L',
      '........LR.............L...LRR.R.........RLLRRRRLLR.....................',
      '.L.L...R.......LR..........',
    ].join('');
    route = Array.from(line, (d, i) =>
      step(16, 'a', ...(i % 3 === 1 ? ['b'] : []), ...(d === '.' ? [] : [d === 'L' ? 'left' : 'right'])),
    );
    route.push(step(60, 'a'));
    if (sample) {
      await seq(...route.slice(0, 12));
      await seq(...route.slice(12, 24));
      route = route.slice(24, 84);
    }
  }
  if (process.argv.includes('--camera') && platform === 'nes') {
    const phase = async () => {
      const m = await call('memory',{op:'read',region:'system_ram',offset:0xc0,length:1,inline:true});
      return Math.floor(parseInt(m.hex,16) / 72);
    };
    await seq(step(14, 'select'));
    assert.equal(await phase(), 1);
    await shot('chase');
    await seq(step(6),step(5,'select'),step(8));
    assert.equal(await phase(), 0);
    await seq(step(95,'a'));
    const progress = async () => Buffer.from((await call('memory', {
      op:'read', region:'system_ram', offset:0xaa, length:4, inline:true,
    })).hex,'hex');
    const [distance, flight, gate] = await progress();
    assert.ok(distance >= 220 && distance < 240 && !flight && !gate, 'NES first ramp approach timing');
    await shot('ramp');
    await seq(step(24,'a'));
    assert.equal(await phase(), 2);
    assert.deepEqual([...(await progress()).slice(2)], [1, 1]);
    await shot('air');
    await seq(step(33,'a'));
    assert.equal(await phase(), 0);
    await shot('landing');
  } else if (process.argv.includes('--ramps')) {
    const { checkRamps } = await import('./check-ramps.js');
    await checkRamps(platform, call, route);
    for (const phase of ['deck', 'air', 'water']) {
      const path = join(out, 'ramp-' + phase + '.png');
      await copyFile(resolve('build/ramps', platform, phase + '.png'), path);
      displayCapture(path);
    }
  } else if (win) {
    if (!['gba', 'snes', 'nes', 'genesis', 'atari2600'].includes(platform))
      throw Error('No winning replay recorded for this target');
    let raceAddress;
    if (platform === 'gba') {
      const signature = 'a0fbffffb00400000d00000000000000';
      for (let offset = 0; offset < 32768; offset += 4096) {
        const data = await call('memory', {
          op: 'read', region: 'gba_iwram', offset, length: 4096, inline: true,
        });
        const pos = data.hex.indexOf(signature);
        if (pos >= 0) {
          raceAddress = offset + pos / 2;
          break;
        }
      }
      assert.ok(Number.isInteger(raceAddress), 'GBA race state not found');
    }
    let cursor = 0;
    for (const end of checkpoints) {
      await seq(...route.slice(cursor, end));
      cursor = end;
      if (platform === 'snes') {
        const gate = checkpoints.indexOf(end) + 1;
        const state = await snesState();
        assert.equal(state[0x40], gate);
        assert.ok(state[0x43] > 0, 'SNES launch at gate ' + gate);
        continue;
      }
      // swDir at $ab counts down from 32. A scored gate alone is not a launch.
      const jump = await call('memory', {
        op: 'read',
        region: 'system_ram',
        offset: 0xab,
        length: 1,
        inline: true,
      });
      if (!parseInt(jump.hex, 16)) throw Error('Missed NES launch at input step ' + end);
    }
    for (let i = cursor; i < route.length; i += 12) await seq(...route.slice(i, i + 12));
    if (platform === 'nes') {
      const race = await call('memory', {
        op: 'read',
        region: 'system_ram',
        offset: 0xb4,
        length: 1,
        inline: true,
      });
      if (parseInt(race.hex, 16) !== 3) throw Error('NES replay did not finish lap three');
      console.log('NES replay completed three laps with ' + checkpoints.length + ' launches');
    }
    if (platform === 'snes') {
      const state = await snesState();
      assert.deepEqual([state[0x45], state[0x46], state[0x47]], [3, 36, 0]);
    }
    if (platform === 'atari2600') {
      const state = await skiState();
      assert.deepEqual([state[4], state[1], state[5], state[2]], [3, 7, 7, 1]);
      console.log('Atari 2600 acceleration, coast, stop, braking and three laps passed');
    }
    if (platform === 'gba') {
      // Locate the live Race struct via the reset coordinates before playback
      // rather than pinning a compiler-dependent address in the replay.
      const r = await call('memory', {
        op: 'read', region: 'gba_iwram', offset: raceAddress, length: 56, inline: true,
      });
      const data = Buffer.from(r.hex, 'hex');
      assert.equal(data.readInt32LE(48), 1, 'GBA race still running');
      assert.equal(data.readInt32LE(52), 1, 'GBA replay lost the lead');
      console.log('GBA completed three laps in first place');
    }
    await shot('win');
    if (platform === 'snes') {
      // Release to rearm, then check throttle and braking at the start.
      await seq(step(12), step(17, 'a'));
      const partial = await snesState();
      assert.ok(partial[0x47] > 0 && partial[0x47] < 32);
      await seq(step(20, 'a'));
      const full = await snesState();
      assert.equal(full[0x47], 32);
      await seq(step(24));
      const glide = await snesState();
      assert.equal(glide[0x47], 20);
      assert.ok(glide[6] > full[6]);
      await seq(step(40));
      const rest = await snesState();
      assert.equal(rest[0x47], 0);
      await seq(step(25));
      assert.equal((await snesState())[6], rest[6]);
      await seq(step(32, 'a'), step(11, 'down'));
      assert.equal((await snesState())[0x47], 0);
      await seq(step(5, 'start'), step(130, 'a'));
      const climb = await snesState();
      assert.ok(climb[1] < 149 && !climb[0x43]);
      await seq(step(10, 'a'));
      assert.ok((await snesState())[0x43] > 0);
      await seq(step(55, 'a', 'down'));
      const spray = await snesState();
      assert.ok(!spray[0x43] && spray[0x44] > 0);
      console.log('SNES passed 36 gates, acceleration, coasting, brake, climb, jump and landing boost');
    }
  } else if (process.argv.includes('--finish')) {
    const race = ['mac', 'maccolor', 'amiga', 'gba'].includes(platform);
    for (let n = 0; n < (race ? (platform === 'gba' ? 19 : 36) : 6); n++) {
      if (process.argv.includes('--turbo') && platform === 'gba') {
        await seq(...Array.from({ length: 20 }, () => [step(32, 'a'), step(8, 'a', 'b')]).flat());
      } else await seq(step(800, 'a', 'up', ...(race ? [] : ['left'])));
      if (race && n % 3 === 2) await shot('lap' + n);
    }
    if (platform === 'atari2600') {
      const state = await skiState();
      assert.ok(state[2] && state[1] === 7 && state[5] < 5);
    }
    if (platform === 'snes') {
      const state = await snesState();
      assert.ok(state[0x42] && state[0x41] < 9);
    }
    if (platform === 'nes') {
      const [gate, hits, result] = await nesResult();
      assert.ok(gate === 12 && hits < 9 && result);
    }
    await shot(process.argv.includes('--turbo') ? 'turbo' : 'finish');
    await seq(step(race ? 150 : 32), step(race ? 200 : 42, 'a', 'up'));
    if (platform === 'atari2600') {
      const state = await skiState();
      assert.deepEqual([state[1], state[2], state[4], state[5], state[8]], [0, 0, 0, 0, 32]);
    }
    if (platform === 'snes') {
      const state = await snesState();
      assert.deepEqual([state[0x40], state[0x42], state[0x47]], [0, 0, 32]);
    }
    if (platform === 'nes') assert.deepEqual([...await nesResult()], [0, 0, 0]);
    await shot('retry');
  } else if (process.argv.includes('--video')) {
    let v = await call('frame', {
      op: 'video',
      steps: route,
      frames: route.reduce((n, s) => n + s.frames, 0),
      path: resolve('downloads/JetSki-' + platform + '.mp4'),
      video: { scale: platform.startsWith('mac') ? 1 : 3, crf: 15, preset: 'veryfast' },
    });
    displayCapture(v.path, true);
    console.log(v.path, v.duration, v.audio?.peak);
  } else {
    for (const [i, s] of route.entries()) {
      await seq(s);
      if (platform === 'atari2600' && i === 4) {
        const state = await skiState();
        assert.deepEqual([state[1], state[5]], [3, 2]);
      }
      const slot = platform === 'gba' ? [3, 10, 18, 31, 36, 40].indexOf(i) : i;
      if (slot >= 0 && slot < 6) await shot('race' + slot);
    }
  }
} finally {
  await call('host', { op: 'shutdown' });
}
