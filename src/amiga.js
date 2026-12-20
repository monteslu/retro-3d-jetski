import { horizonView } from './bay.js';
import { engine, source } from './common.js';
import { sea, palette } from './sea.js';
import { quantize } from './amiga-tiles.js';
export function makeProject() {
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
  const code = source('amiga.c')
    .replace('// PALETTE', 'static const unsigned short palette[]={' + pal + '};')
    .replace('// GAME', source('m68k.h') + engine());
  return {
    language: 'c',
    ext: 'adf',
    sources: { 'main.c': code, 'assets.s': source('amiga.s') },
    files: { 'maps.bin': maps, 'atlas.bin': atlas },
  };
}
