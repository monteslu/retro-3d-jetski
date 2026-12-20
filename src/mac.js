import { inlet } from './inlet.js';
import { horizonView } from './bay.js';
import { light, color } from './gba-light.js';
import { engine, source } from './common.js';
import { sea, palette } from './sea.js';
export function makeProject(mono = true) {
  const w = 320,
    h = 240,
    n = mono ? 40 : 32,
    pal = palette.map((c) => ((c >> 16) * 3 + ((c >> 8) & 255) * 6 + (c & 255)) / 10);
  const maps = [];
  for (let i = 0; i < n; i++) {
    const f = horizonView((mono ? sea : light)(w, h, i / n), w, h, i / n);
    if (!mono) {
      maps.push(Buffer.from(f));
      continue;
    }
    // A frozen stochastic threshold field for the 1-bit screen.
    const bits = Buffer.alloc(38400);
    let seed = 472;
    for (let j = 0; j < w * h; j++) {
      const d = pal[f[j]],
        pos = (j % w >> 2) + 160 * ((j / w) | 0);
      const lo = 6 - (j % 4) * 2;
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
      const u = seed >>> 26;
      bits[pos] |= ((d < 128 + u ? 2 : 0) + (d < u ? 1 : 0)) << lo;
      bits[pos + 80] |= ((d < 64 + u ? 2 : 0) + (d < 192 + u ? 1 : 0)) << lo;
    }
    maps.push(bits);
  }
  const { buf, defs } = inlet(mono ? 'mono' : 'color');
  const code =
    '#define MONO ' +
    +mono +
    '\n#define N ' +
    n +
    '\nstatic const unsigned long palette[]={' +
    color +
    '};\n' +
    source('mac.c').replace('// GAME', source('m68k.h') + defs + engine() + source('inlet.h'));
  return {
    language: 'c',
    ext: 'bin',
    sources: { 'main.c': code },
    files: { 'data.bin': Buffer.concat([...maps, buf]) },
  };
}
