import { panorama } from './channel.js';
import { track, guides, floatTile } from './bay.js';
import { spray, wake } from './snes-spray.js';
import { colors, skylineTile, oceanFrame, quadrant } from './snes-bay.js';

import { meter, model, marker } from './sprint.js';
import { quantize } from './ridge-tiles.js';
import { readFileSync } from 'node:fs';
import { soundtrack } from './snes-music.js';

const tile = (dst, n, data) =>
  data.forEach((v, i) => {
    for (let p = 0; p < 4; p++)
      dst[n * 32 + (p & 2) * 8 + (p & 1) + 2 * (i >> 3)] |= ((v >> p) & 1) << (7 - (i & 7));
  });
const block = (pixels, j) =>
  Uint8Array.from(
    { length: 64 },
    (_, i) => pixels[(j >> 5) * 2048 + (j % 32) * 8 + (i >> 3) * 256 + (i % 8)],
  );
const color = (v) => ((v >> 19) & 31) | ((v >> 6) & 992) | ((v << 7) & 31744);
// Only mirror horizontally. The far lip sits above the foreshortened
// deck and the flotation collars cast a shadow below the waterline.
function deck(x, y, n) {
  if (n >= 60) return marker(x, y < 0 ? -1 - y : y, n >> 1);
  const scale = 0.24 + 0.76 * (n / 59) ** 1.35;
  const u = (x + 0.5) / scale, v = (y + 0.5) / scale;
  const width = 34 + (v + 17) * 0.32;
  if (v >= -17 && v <= 10 && u <= width) {
    if (v < -15.5 || u > width - 1.4 || v > 8) return 1;
    if (v < -13 || u > width - 4) return 9;
    if (u > width - 7 || v > 5) return 13;
    if (u > width - 9) return 15;
    const chevron = v - u * 0.46;
    if (u < 23 && chevron > -12 && chevron < -6) return 9;
    if (u < 23 && chevron > -6 && chevron < -3) return 13;
    return v > 2 || chevron < -12 ? 15 : 14;
  }
  const d = u - 55;
  if (v >= -29 && v <= 8 && Math.abs(d) < 7 - 0.007 * (v + 10) ** 2) {
    if (v < -27 || v > 6 || Math.abs(d) > 5.5) return 1;
    if (v < -24 || (v > -16 && v < -9) || (v > -4 && v < 0)) return 9;
    return d < -2 ? 13 : d > 3 ? 15 : 14;
  }
  if (v >= 8 && v < 14 && u < 44 - (v - 8) * 0.6) return v < 12 ? 2 : 5;
  if (v >= 6 && v < 11 && Math.abs(d) < 10 - Math.abs(v - 8)) return v < 8 ? 9 : 4;
  return 0;
}
export function makeProject() {
  const ocean = Buffer.alloc(32768),
    foam = Buffer.alloc(16384),
    poses = Buffer.alloc(16384);
  const { dict, map: skyMap } = panorama(128, 256, 32, true);
  dict.forEach((t, i) => tile(ocean, i, t));
  const course = track(60);
  const tiles = [],
    files = {
      'sky0.bin': skyMap.subarray(0, 32768),
      'sky1.bin': skyMap.subarray(32768, 65536),
      'sky2.bin': skyMap.subarray(65536, 98304),
      'sky3.bin': skyMap.subarray(98304),
      'sea.bin': ocean,
      'foam.bin': foam,
      'poses.bin': poses,
    };
  const banks = Array.from({ length: 12 }, () => Buffer.alloc(32768));
  for (let n = 0; n < 64; n++) {
    const image = oceanFrame(n),
      buf = banks[n >> 4],
      at = (n % 16) * 2048;
    for (let j = 0; j < 896; j++) {
      const t = block(image, j);
      if (j < 256) {
        const sky = skylineTile(j);

        buf.writeUInt16LE(j | 0x2000 | (sky.index << 10), at + 2 * j);
      } else tiles.push(t);
    }
    const map = banks[4 + (n >> 4)],
      chr = banks[8 + (n >> 4)].subarray(at, at + 2048);
    let id = 0;
    for (let y = 0; y < 18; y++)
      for (let x = 0; x < 8; x++) {
        const t = Uint8Array.from({ length: 64 }, (_, i) =>
          deck(x * 8 + (i & 7), y * 8 + (i >> 3) - 72, n));
        if (!t.some(Boolean)) continue;
        if (++id > 64) throw Error('deck overflow ' + n);
        tile(chr, id - 1, t);
        for (let flip = 0; flip < 2; flip++) {
          const tx = flip ? 15 - x : 16 + x;
          map.writeUInt16LE(id | 0x2000 | (flip << 14), at + 2 * (y * 32 + tx));
        }
      }
  }
  // Choose the closest surface tile with extra weight on boundary
  // pixels. This avoids grid lines where the sun crosses tile seams.
  const dictionary = quantize(tiles, 768);
  const edges = Uint8Array.from({ length: 64 }, (_, j) =>
    j < 8 || j > 55 || (j & 7) === 0 || (j & 7) === 7 ? 3 : 1,
  );
  const means = dictionary.map((t) => t.reduce((n, v) => n + v, 0));
  for (const t of tiles) {
    const mean = t.reduce((n, v) => n + v, 0);
    let best = Infinity;
    for (let i = 0; i < dictionary.length; i++) {
      if ((mean - means[i]) ** 2 > best * 64) continue;
      const c = dictionary[i];
      let err = 0;
      for (let j = 0; j < 64 && err < best; j++) err += edges[j] * (t[j] - c[j]) ** 2;
      if (err < best) {
        t.id = i;
        best = err;
      }
      if (!best) break;
    }
  }
  dictionary.forEach((t, i) => tile(ocean, 256 + i, t));
  tiles.forEach((t, i) =>
    banks[(i / 10240) | 0].writeUInt16LE(0x900 + t.id, ((i / 640) % 16 | 0) * 2048 + 512 + (i % 640) * 2),
  );
  for (let n = 0; n < 12; n++) {
    const image = model([0, 2, 4, 6][n & 3] + (n & 4 ? 8 : 0) + (n >= 8 ? 32 : 0), 32, 32);
    for (let j = 0; j < 16; j++)
      tile(
        poses,
        n * 16 + j,
        Uint8Array.from(
          { length: 64 },
          (_, i) => image[(j >> 2) * 256 + (j % 4) * 8 + (i >> 3) * 32 + (i % 8)],
        ),
      );
  }
  meter((j, p) => tile(poses, 216 + j, p));
  const floats = guides(256);
  for (let k = 0; k < 4; k++) tile(poses, 247 + k, floatTile(k));
  const inc = (path) => '\nincbin "' + path + '"\n';
  let asm =
    readFileSync(new URL('snes.asm', import.meta.url), 'utf8').replace(
      'AIRTABLE', Array.from({ length: 57 }, (_, i) =>
        Math.round(12 * i / 56 + 4 * 42 * i * (56 - i) / (56 * 56))).join(',')) +
    'bearings: db ' +
    course.direction.map((_, i) => Math.floor((i * 128) / 720)) +
    '\nforces: db ' +
    course.force.map((i) => i & 255) +
    '\nleads: db ' +
    course.lead.map((i) => i & 255) +
    '\n' +
    floats
      .map((m, k) =>
        ['shift', 'height', 'span']
          .map((name, j) => 'float' + name + k + ': db ' + m.map((v) => v[j] & 255) + '\n')
          .join(''),
      )
      .join('') +
    soundtrack() +
    spray(poses, tile) +
    wake(poses, tile) +
    'colors: dw ' +
    colors.map(color).join(',') +
    '\n';
  asm += 'org $818000' + inc('sea.bin') + 'org $828000' + inc('foam.bin') + inc('poses.bin');
  banks.forEach((buf, i) => {
    files['map' + i + '.bin'] = buf;
    asm += 'org $' + (131 + i).toString(16) + '8000' + inc('map' + i + '.bin');
  });
  asm +=
    'org $908000\nincbin "sky0.bin"\norg $918000\nincbin "sky1.bin"\norg $928000\nincbin "sky2.bin"\norg $938000\nincbin "sky3.bin"\norg $9fffff\ndb $ff\n';
  return { asm, files, ext: 'sfc' };
}
