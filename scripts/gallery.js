import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const cards = [
  ...readFileSync('README.md', 'utf8').matchAll(
    /^\| \*\*\[([^\]]+)\].*?<br>\[\w+\]\((downloads\/[^?]+)\?raw=1\).*?\[Video\]\(([^?]+)\?raw=1\).*?src="(previews\/[^"]+)"[^>]*alt="(Crater Atoll|Sprint) on [^"]+".*?src="(screenshots\/[^"]+)"/gm,
  ),
];
if (cards.length !== 20) throw Error('Incomplete games table');
let output = '';
for (const [, name, game, video, gif, mode, poster] of cards) {
  const ext = game.split('.').pop();
  if (![game, video, gif, poster].every(existsSync)) throw Error('Missing media for ' + name);
  output +=
    '<article><video controls playsinline preload="none" poster="' +
    poster +
    '" src="' +
    video +
    '" aria-label="' +
    name +
    ' gameplay"></video><footer><div><small>' +
    mode +
    '</small><h2>' +
    name +
    '</h2></div><a download href="' +
    game +
    '">↓ ' +
    ext.toUpperCase() +
    '</a></footer></article>\n';
}
writeFileSync(
  'index.html',
  `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Reef Rush • Racing collection</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#061d32;color:#f8faf2;font:16px/1.5 system-ui}
main{width:min(1344px,92%);margin:4% auto}
h1{font:italic 950 clamp(52px,9vw,116px)/1 system-ui;letter-spacing:-.075em;margin:12px 0 26px;color:#ffdf73;text-shadow:0 5px #d85942,0 10px #114966}
small{color:#59e2db;font-size:12px;letter-spacing:.14em;font-weight:800;text-transform:uppercase}
p{max-width:70ch;color:#b7d5e1}b{color:white}
section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));gap:24px;margin:32px 0}
article{border-radius:14px;overflow:hidden;background:#0d3049}
video{display:block;background:#041322;width:100%;aspect-ratio:4/3;object-fit:contain;image-rendering:pixelated}
footer{padding:16px 20px;display:flex;align-items:center;justify-content:space-between;gap:8px}
h2{font-size:19px;margin:0}
a{color:#ffdf73;text-decoration:none;font-weight:750}footer a{background:#061d32;padding:10px 14px;border-radius:8px;white-space:nowrap}
a:hover,a:focus{color:white}
</style>
<main><small>19 systems  /  20 builds  /  Made with romdev</small><h1>REEF RUSH</h1>
<p>Play a recording or download the game for your system. Hold Up to accelerate and steer with Left and Right.</p>
<p><b>Crater Atoll</b> &nbsp; Race three laps. Follow the arrows. Draft behind a rival and steer out when BREAK OUT appears. Straighten out or hold Down before landing a jump. Tap B on GBA for turbo. On Mac use Space or Z. On Amiga use Fire.</p>
<p><b>Sprint</b> &nbsp; Ride solo. Release the throttle to coast. Use the stretch after landing to line up the next ramp. Steer between the posts and hit the center of the deck. Clear 9 of 12 gates per lap, or 5 of 7 on Atari 2600. Lap two is mirrored. Land straight and hold the throttle. On twin-pylon courses, hold Down through the spray for a boost. Release the throttle and press again to retry.</p>
<section>${output}</section><a href="README.md">Controls and build notes</a></main>
<script>document.addEventListener('play',e=>{for(const v of document.querySelectorAll('video'))if(v!==e.target)v.pause()},true)</script>
</html>`,
);
