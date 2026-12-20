// Convert Cartwheel's generated course to compact independent tables.
import { readFileSync, writeFileSync } from 'node:fs';
const s = readFileSync('../more-cartwheel-examples/games/jetski/src/courses/atoll.h', 'utf8');
const rows = (name) =>
  s
    .split('atoll_' + name + '[')[1]
    .split('};')[0]
    .split('\n')
    .slice(1)
    .filter((l) => l.startsWith('{'))
    .map((l) => l.match(/-?\d+\.\d+/g).map(Number));
const track = rows('track'),
  pos = ([x, z]) => [Math.round(x * 8), Math.round(z * 8)];
const point = ([x, z]) =>
  track
    .map(([a, b]) => Math.hypot(x - a, z - b))
    .reduce((r, d, i) => (d < r.d ? { d, i } : r), { d: Infinity }).i;
const course = {
  track: track.map((p) => [...pos(p), Math.round((Math.atan2(p[3], p[2]) * 128) / Math.PI) & 255]),
  buoys: rows('buoys').map((p) => [...pos(p), point(p), p[2]]),
  ramps: rows('ramps').map((p) => [...pos(p), point(p), p[5]]),
};
writeFileSync('src/atoll.json', JSON.stringify(course) + '\n');
console.log(course.buoys);
