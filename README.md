# Reef Rush

[Open the local video gallery](index.html) after extracting the collection.

Race six jet skis through Crater Atoll or take on a short buoy slalom. These first playable builds adapt the Cartwheel Jet Ski course and the [Water](https://github.com/monteslu/retro-3d-water) ocean renderers with [romdev](https://romdev.org/). The downloads contain 20 builds for 19 systems, including two Macintosh display modes.

[![Crater Atoll on Game Boy Advance](screenshots/gba/race4.png)](downloads/JetSki-gba.mp4)
[![Slalom on NES](screenshots/nes/race0.png)](downloads/JetSki-nes.mp4)

## Crater Atoll

**Start with [Game Boy Advance](downloads/JetSki-gba.gba).** Race five rivals for three laps. Follow the indicator above the horizon and pass each buoy on the side shown by its arrow. Keep red buoys on your right and yellow on your left. Five clean passes charge the turbo. Miss a buoy and you lose the chain. Hit striped ramps at speed for big air.

| System | Gas | Steer | Tight turn | Turbo |
| --- | --- | --- | --- | --- |
| GBA | A or Up | Left and Right | Down | B |
| Amiga | Fire or Up | Joystick | Down | Fire |
| Macintosh | Up, Space or Z | Arrow keys | Down | Space or Z |

Release gas after the finish and press it again to retry. Steering assist pulls you back toward the course. On GBA tap B once the meter fills. On Mac and Amiga holding the turbo button spends a charge as soon as it becomes available.

The [race engine](src/race.h) uses world coordinates, a fixed-point heading, depth-sorted projection and computer riders following the 256-point racing line. The [course](src/atoll.json) contains 29 buoy positions and 11 ramps from the Cartwheel game. The GBA turns a panoramic skyline with the camera and samples the same pair of swells for hull lift and water highlights. Amiga and Macintosh have a fixed skyline and a separately animated sea. Buoyancy is simplified. This version has a single course and single-player racing.

## Sprint

**Try [NES](downloads/JetSki-nes.nes) first.** Hold Up or the primary action button to accelerate. Use Left and Right to line up between the posts as they reach you. On NES the small pair on the horizon previews the next gate. Clear at least nine of twelve gates. On Atari 2600 aim for five of seven. Release the throttle and press it again to retry.

These are short, fixed-camera solo games with expanding gates. They share water and rider artwork with the circuit builds. There are no computer riders or lap simulation in Sprint. The NES uses MMC5 extended attributes, animated ocean tiles, scaled gate sprites and a score counter. Other targets have their own video routines and simpler feedback, including a trophy or cross at the finish.

## Games and recordings

All videos are emulator captures with game audio. The Mac files use the romdev Macintosh preview loader. Amiga uses a bootable disk image. Hardware compatibility remains untested.

| Platform | Game | Build | Recording | Screenshot |
| --- | --- | --- | --- | --- |
| Game Boy Advance | Crater Atoll | [gba](downloads/JetSki-gba.gba) | [MP4](downloads/JetSki-gba.mp4) | [PNG](screenshots/gba/race4.png) |
| Amiga | Crater Atoll | [adf](downloads/JetSki-amiga.adf) | [MP4](downloads/JetSki-amiga.mp4) | [PNG](screenshots/amiga/race4.png) |
| Macintosh II mono | Crater Atoll | [bin](downloads/JetSki-mac.bin) | [MP4](downloads/JetSki-mac.mp4) | [PNG](screenshots/mac/race4.png) |
| Macintosh II color | Crater Atoll | [bin](downloads/JetSki-maccolor.bin) | [MP4](downloads/JetSki-maccolor.mp4) | [PNG](screenshots/maccolor/race4.png) |
| NES | Sprint | [nes](downloads/JetSki-nes.nes) | [MP4](downloads/JetSki-nes.mp4) | [PNG](screenshots/nes/race0.png) |
| SNES | Sprint | [sfc](downloads/JetSki-snes.sfc) | [MP4](downloads/JetSki-snes.mp4) | [PNG](screenshots/snes/race4.png) |
| Genesis | Sprint | [bin](downloads/JetSki-genesis.bin) | [MP4](downloads/JetSki-genesis.mp4) | [PNG](screenshots/genesis/race4.png) |
| Master System | Sprint | [sms](downloads/JetSki-sms.sms) | [MP4](downloads/JetSki-sms.mp4) | [PNG](screenshots/sms/race4.png) |
| Game Boy | Sprint | [gb](downloads/JetSki-gb.gb) | [MP4](downloads/JetSki-gb.mp4) | [PNG](screenshots/gb/race4.png) |
| Game Boy Color | Sprint | [gbc](downloads/JetSki-gbc.gbc) | [MP4](downloads/JetSki-gbc.mp4) | [PNG](screenshots/gbc/race4.png) |
| Game Gear | Sprint | [gg](downloads/JetSki-gg.gg) | [MP4](downloads/JetSki-gg.mp4) | [PNG](screenshots/gg/race4.png) |
| Commodore 64 | Sprint | [crt](downloads/JetSki-c64.crt) | [MP4](downloads/JetSki-c64.mp4) | [PNG](screenshots/c64/race4.png) |
| PC Engine | Sprint | [pce](downloads/JetSki-pce.pce) | [MP4](downloads/JetSki-pce.mp4) | [PNG](screenshots/pce/race4.png) |
| Atari Lynx | Sprint | [lnx](downloads/JetSki-lynx.lnx) | [MP4](downloads/JetSki-lynx.mp4) | [PNG](screenshots/lynx/race4.png) |
| Atari 2600 | Sprint | [bin](downloads/JetSki-atari2600.bin) | [MP4](downloads/JetSki-atari2600.mp4) | [PNG](screenshots/atari2600/race4.png) |
| Atari 5200 | Sprint | [a52](downloads/JetSki-atari5200.a52) | [MP4](downloads/JetSki-atari5200.mp4) | [PNG](screenshots/atari5200/race4.png) |
| Atari 7800 | Sprint | [a78](downloads/JetSki-atari7800.a78) | [MP4](downloads/JetSki-atari7800.mp4) | [PNG](screenshots/atari7800/race4.png) |
| GameTank | Sprint | [gtr](downloads/JetSki-gametank.gtr) | [MP4](downloads/JetSki-gametank.mp4) | [PNG](screenshots/gametank/race4.png) |
| MSX | Sprint | [rom](downloads/JetSki-msx.rom) | [MP4](downloads/JetSki-msx.mp4) | [PNG](screenshots/msx/race4.png) |
| MSX2 | Sprint | [rom](downloads/JetSki-msx2.rom) | [MP4](downloads/JetSki-msx2.mp4) | [PNG](screenshots/msx2/race4.png) |

## Build and play

Use Node 24 or later and a running romdev server. The scripts default to http://127.0.0.1:7331 and accept ROMDEV_URL for an existing server. On a fresh machine start the server once with `npx romdevtools@0.174.0`. Run these commands from this folder.

```sh
node scripts/build.js gba
node scripts/play.js gba --video
node scripts/play.js nes --win
node scripts/play.js nes --finish
npm test
```

The build command accepts any identifier in [systems.json](systems.json). The play script sends inputs through romdev, captures screenshots or a video and shuts down its session. The test command rebuilds each target in sequence and compares every output byte to the matching download. The course data is already included. Only the optional course import script needs the sibling Cartwheel example checkout.
