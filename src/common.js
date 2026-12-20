import course from './atoll.json' with { type: 'json' };
import { readFileSync } from 'node:fs';
import { rider, buoy, ramp, font } from './art.js';
export const source = (name) => readFileSync(new URL(name, import.meta.url), 'utf8');
export const sine = Array.from({ length: 256 }, (_, i) => Math.round(127 * Math.sin((i * Math.PI) / 128)));
export function engine() {
  const table = (name, rows) =>
    'static const short ' + name + '[][' + rows[0].length + ']={' + rows.map((r) => '{' + r + '}') + '};\n';
  const art = (name, rows, w) =>
    'static const unsigned char ' +
    name +
    '[]={' +
    rows.flatMap((s) => [...s.padEnd(w)].map((c) => (c === ' ' ? 255 : parseInt(c, 16)))) +
    '};\n';
  return (
    table('pathXY', course.track) +
    // Pull selected buoys onto the spline. Following its center blindly
    // now loses the chain, while the opening gates teach the two colors.
    table(
      'flags',
      course.buoys.map(([x, z, i, s], n) =>
        n % 3 === 2 ? [...course.track[i].slice(0, 2), i, s] : [x, z, i, s],
      ),
    ) +
    table('boards', course.ramps) +
    'static const signed char sn[]={' +
    sine +
    '};\n' +
    'static const unsigned char glyph[]={' +
    Array.from({ length: 59 }, (_, i) => [...(font[String.fromCharCode(32 + i)] || '00000')]).flat() +
    '};\n' +
    art('jet', rider, 23) +
    art('mark', buoy, 14) +
    art('jump', ramp, 24) +
    source('race.h')
  );
}
