import { inlet } from './inlet.js';
import { rider } from './art.js';
import { horizonView } from './bay.js';
import { engine, source } from './common.js';
import { sea, palette } from './sea.js';
import { quantize } from './amiga-tiles.js';
export function makeProject() {
  // Pre-shift each lean pose into interleaved keep masks and four planes.
  const hero = Buffer.alloc(25 * 37 * 60);
  for (let lean = -12; lean <= 12; lean++)
    for (let y = 0; y < 37; y++) {
      const base = ((lean + 12) * 37 + y) * 60;
      hero.fill(255, base, base + 12);
      const row = rider[Math.floor((y * 29) / 37)];
      for (let x = 0; x < 29; x++) {
        const c = parseInt(row[Math.floor((x * 23) / 29)], 16);
        if (Number.isNaN(c)) continue;
        const px = 48 + Math.trunc(lean / 2) - 14 + x + Math.floor((lean * (37 - y)) / 37);
        const off = base + (px >> 3),
          bit = 128 >> (px & 7);
        hero[off] &= ~bit;
        for (let plane = 0; plane < 4; plane++) if (c & (1 << plane)) hero[off + (plane + 1) * 12] |= bit;
      }
    }
  const tiles = [],
    sky = [];
  for (let i = 0; i < 24; i++) {
    const f = horizonView(sea(320, 200, i / 24), 320, 200, i / 24);
    for (let t = 0; t < 1000; t++) {
      const loc = 16 * (t % 20) + 1280 * ((t / 20) | 0);
      const tile = Uint8Array.from({ length: 64 }, (_, k) => f[loc + (k >> 4) * 320 + (k & 15)]);
      if (t < 320) {
        sky.push(tile);
      } else tiles.push(tile);
    }
  }
  const maps = Buffer.alloc(48000),
    atlas = Buffer.alloc(32768);
  const pats = quantize(sky, 320).concat(quantize(tiles, 704));
  for (let i = 0; i < 24000; i++) {
    let j = i % 1000;
    maps.writeUInt16BE(
      32 *
        (j < 320 ? sky[((i / 1000) | 0) * 320 + j].id : 320 + tiles[((i / 1000) | 0) * 680 + j - 320].id),
      i * 2,
    );
  }
  pats.forEach((p, i) =>
    p.forEach((c, n) => {
      for (let j = 0; j < 4; j++)
        atlas[32 * i + (n >> 4) * 8 + j * 2 + ((n >> 3) & 1)] |= ((c >> j) & 1) << (7 - (n & 7));
    }),
  );
  const pal = palette.map((c) => ((c >> 12) & 3840) | ((c >> 8) & 240) | ((c >> 4) & 15));
  const { buf, defs } = inlet('amiga');
  const code = source('amiga.c')
    .replace('// PALETTE', 'static const unsigned short palette[]={' + pal + '};')
    .replace('// GAME', source('m68k.h') + defs + engine() + source('inlet.h'));
  return {
    language: 'c',
    ext: 'adf',
    sources: { 'main.c': code, 'assets.s': source('amiga.s') },
    files: {
      'hero.bin': hero,
      'inlet.bin': buf,
      'maps.bin': maps,
      'atlas.bin': atlas,
      'stamp.bin': Buffer.from(
        Array.from({ length: 512 }, (_, n) => ((n >> 2) & (1 << (n & 3)) ? 128 >> (n >> 6) : 0)),
      ),
    },
  };
}
