"""Cut the original-speed romdev captures. Run from the repository root."""
from pathlib import Path
from subprocess import run, PIPE
import re
import sys

# System, display name, hardware note, in-point, length. Match the jump
# in the opening shot to the approach in the following Sprint clip.
shots = [
    ('gba', 'Game Boy|Advance', 'ARM7TDMI · Mode 4', 3.40, 9.25),
    ('snes', 'Super|Nintendo', 'S-PPU · Mode 1', 0.74, 5.5),
    ('genesis', 'Sega|Genesis', '68000 · VDP', 5.03, 5.25),
    ('amiga', 'Amiga 500', '68000 · Bitplanes', 1.86, 4),
    ('maccolor', 'Macintosh|II Color', '8-bit QuickDraw', 2.06, 4.25),
    ('mac', 'Macintosh|II Mono', '1-bit display', 6.6, 5.25),
    ('pce', 'PC Engine', 'HuCard · HuC6270', 0.38, 4.5),
    ('lynx', 'Atari Lynx', 'Suzy · Mikey', 2.06, 4.5),
    ('msx2', 'MSX2', 'V9938 · ASCII16', 3.63, 4.25),
    ('gametank', 'GameTank', '65C02 · Blitter', 0.8, 4.5),
    ('gbc', 'Game Boy|Color', 'CGB · Banked ROM', 0.40, 4.5),
    ('gg', 'Game Gear', 'Z80 · Color LCD', 2.12, 4.5),
    ('sms', 'Master|System', 'Z80 · Mode 4', 0.62, 4.75),
    ('atari7800', 'Atari 7800', 'MARIA · SOUPER', 2.63, 4.25),
    ('nes', 'NES', 'PPU · MMC5', 0.52, 5.25),
    ('gb', 'Game Boy', 'DMG · Dot matrix', 0.70, 4.75),
    ('c64', 'Commodore|64', 'VIC-II · EasyFlash', 2.11, 4.5),
    ('atari5200', 'Atari 5200', 'ANTIC · GTIA', 0.48, 4.5),
    ('msx', 'MSX', 'TMS9918 · ASCII16', 2.45, 4.25),
    ('atari2600', 'Atari 2600', 'TIA · 3F', 0.62, 9.5),
]
crops = {'c64': '960:600:96:105:exact=1', 'msx': '768:576:24:72',
         'msx2': '768:576:24:72', 'atari2600': '480:582:0:0'}
sizes = {'gb': '800:720', 'gbc': '800:720', 'gg': '800:720',
         'gametank': '720:720', 'lynx': '960:612', 'gba': '960:640'}
out = Path('build/tour')
out.mkdir(exist_ok=True, parents=True)
base = ['ffmpeg', '-nostdin', '-hide_banner', '-loglevel', 'error', '-y',
        '-filter_complex_threads', '2', '-threads', '2']


def panel(index, name, hardware):
    lines = name.split('|')
    title = ''
    for row, line in enumerate(lines):
        size = min(59, int(448 / len(line)))
        title += f'<text x="28" y="{343 + row * 60}" font-size="{size}" letter-spacing="-1.6">{line}</text>'
    ticks = ''.join(f'<rect x="{30 + 13*j}" y="595" width="9" height="13" fill="{("#35efda" if j < index else "#254258")}"/>' for j in range(20))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="320" height="720">
    <defs><linearGradient id="sea" x2="0" y2="1"><stop stop-color="#0b273c"/><stop offset="1" stop-color="#06101f"/></linearGradient></defs>
    <rect width="320" height="720" fill="url(#sea)"/>
    <g font-family="Lato" font-weight="900" fill="#f6fbff">
    <g transform="translate(54 0) skewX(-12)" font-size="75" letter-spacing="-4">
    <text y="97">REEF</text><text y="158" fill="#36f2dc">RUSH</text>
    <path fill="#ff9854" d="M180 46h60v10h-60zM180 66h48v10h-48zM180 86h36v10h-36z"/>
    </g>
    <text x="30" y="272" fill="#ffab65" font-size="19" letter-spacing="2">BUILD   {index:02} / 20</text>
    {title}
    <text x="30" y="{394 + 60 * (len(lines)-1)}" fill="#a9cede" font-size="23" font-weight="700">{hardware}</text>
    {ticks}
    <text x="30" y="663" font-size="29" font-weight="700">romdev.org</text>
    </g></svg>'''


def source(code):
    return f'downloads/JetSki-{code}.mp4'


for i, (code, name, hardware, start, length) in enumerate(shots, 1):
    if sys.argv[1:] and code not in sys.argv[1:]:
        continue
    print(code, flush=True)
    svg = out / (code + '.svg')
    svg.write_text(panel(i, name, hardware))
    # Avoid uneven pixel weights in the 1-bit Mac dither at 1.5x.
    scaler = 'bilinear' if code == 'mac' else 'neighbor'
    vf = (f'crop={crops[code]},' if code in crops else '') + (
        f"fps=60:start_time=0,scale={sizes.get(code, '960:720')}:flags={scaler},"
        "setsar=1,pad=960:720:(ow-iw)/2:(oh-ih)/2:0x050e19,"
        "pad=1280:720:320:0[v];[v][1:v]overlay=0:0:format=yuv420")
    if i == len(shots):
        vf += f',fade=out:st={length-.45}:d=0.43'
    run(base + ['-ss', str(start), '-i', source(code), '-i', str(svg),
                '-filter_complex', '[0:v]' + vf, '-frames:v', str(round(length*60)),
                '-an', '-c:v', 'libx264', '-threads', '3', '-preset', 'veryfast',
                '-crf', '17', '-video_track_timescale', '60000', str(out / (code+'.mp4'))], check=True)

if any(not (out / (s[0]+'.mp4')).exists() for s in shots):
    sys.exit()
(out / 'order.txt').write_text(''.join(f"file '{s[0]}.mp4'\n" for s in shots))
# The Mac preview synthesizes only a fixed system beep. Carry the adjacent
# Amiga tune across both Mac shots. Standalone downloads keep native audio.
inputs, effects = [], []
total = sum(s[-1] for s in shots)
n = 0
for code, _, _, start, length in shots:
    if code.startswith('mac'):
        continue
    if code == 'amiga':
        length += sum(s[-1] for s in shots if s[0].startswith('mac'))
    fade = 0.40
    before = fade/2 if n else 0
    after = fade/2 if code != 'atari2600' else 0
    dur = length + before + after
    opts = ['-ss', str(start-before), '-t', str(dur), '-threads', '1', '-i', source(code)]
    tone = 'aresample=48000,aformat=channel_layouts=stereo,highpass=f=48,lowpass=f=7200'
    if code in ('gb', 'gbc', 'atari2600', 'atari7800', 'atari5200', 'msx', 'msx2', 'gg', 'sms', 'lynx'):
        tone += ',lowpass=f=3400'
    meter = run(['ffmpeg','-nostdin',*opts,'-vn','-af',tone+',ebur128=peak=true','-f','null','-'],
                stderr=PIPE, text=True, check=True).stderr
    loud = float(re.findall(r'I:\s+([-\d.]+) LUFS', meter)[-1])
    peak = float(re.findall(r'Peak:\s+([-\d.]+) dBFS', meter)[-1])
    if loud < -60:
        raise ValueError(f'Silent music track for {code}')
    gain = min(-17-loud, 1-peak)
    inputs += opts
    n += 1
    effects.append(f'[{n}:a]{tone},volume={gain}dB,apad,atrim=end_sample={round(dur*48000)},asetpts=PTS-STARTPTS[a{n}]')
    if n > 1:
        effects.append(f'[{prev}][a{n}]acrossfade=d={fade}:c1=qsin:c2=qsin[m{n}]')
    prev = 'a1' if n == 1 else f'm{n}'
effects.append(f'[{prev}]afade=in:d=0.06,afade=out:st={total-.67}:d=0.65,alimiter=limit=0.89:level=false:latency=true[mix]')
run(base + ['-f','concat','-safe','0','-i',str(out/'order.txt'),*inputs,
            '-filter_complex',';'.join(effects),'-map','0:v','-map','[mix]',
            '-metadata','title=Reef Rush | From Game Boy Advance to Atari 2600',
            '-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart',str(out/'render.mp4')], check=True)
(out/'render.mp4').replace('build/Reef-Rush-20-builds-720p.mp4')
print(total, 'seconds')
