#define PLANAR
// PALETTE
typedef unsigned char B;
typedef unsigned short U;
typedef unsigned long L;
#define REG(n) (*(volatile U *)(0xdff000 + (n)))
#define PTR(n) (*(volatile L *)(0xdff000 + (n)))
static const signed char wave[] __attribute__((aligned(2))) = {
    0,   26,  48,   64,   79,  89,  98,  103, 104, 98,  90,
    81,  68,  54,   36,   18,  0,   -18, -36, -54, -68, -81,
    -90, -98, -104, -103, -98, -89, -79, -64, -48, -26};
static const U melody[] = {532, 447, 355, 398, 474, 355, 316, 355,
                           532, 447, 355, 266, 299, 355, 398, 447};
static U copper[2][22];
static B *page;
static void sync(void) {
  while (((PTR(4) >> 8) & 511) >= 250) {
  }
  while (((PTR(4) >> 8) & 511) < 250) {
  }
}
static void init(void) {
  REG(0x8e) = 0x2c81;
  REG(0x90) = 0xf4c1;
  REG(0x92) = 0x38;
  REG(0x94) = 0xd0;
  REG(0x104) = 0;
  REG(0x108) = REG(0x10a) = 120;
  for (int i = 0; i < 16; i++)
    REG(0x180 + 2 * i) = palette[i];
  for (int p = 0; p < 2; p++) {
    U *list = copper[p];
    for (int i = 0; i < 4; i++) {
      list[i * 4] = 0xe0 + 4 * i;
      list[i * 4 + 1] = p + 1;
      list[i * 4 + 2] = 0xe2 + 4 * i;
      list[i * 4 + 3] = (p ? 0x0000 : 0x5000) + 40 * i;
    }
    list[16] = 0x102;
    list[18] = 0x100;
    list[19] = 0x4200;
    list[20] = 0xffff;
    list[21] = 0xfffe;
    PTR(0xa0 + p * 16) = (L)wave;
    REG(0xa4 + p * 16) = 16;
    REG(0xa6 + p * 16) = 500;
    REG(0xa8 + p * 16) = 0;
  }
  REG(0x96) = 0x8243;
}
static void waitBlit(void);
static void drawHero(const B *mask, B *dst) {
  waitBlit();
  REG(0x40) = 0x0fca; // coverage ? paint : background
  REG(0x60) = REG(0x66) = 32;
  REG(0x62) = 0;
  PTR(0x50) = (L)mask;
  PTR(0x4c) = (L)(mask + 13 * 37 * 32);
  PTR(0x48) = PTR(0x54) = (L)dst;
  REG(0x58) = 148 * 64 + 4;
  waitBlit();
  REG(0x40) = 0x09f0;
  REG(0x66) = 0;
}
extern const B banks[], hero[], maps[];
extern void expand(const B *, B *, int);
// Compile each spray colour to four direct bit sets/clears.
static __attribute__((always_inline)) inline void dot(int x, int y, int c) {
  B *dst = page + y * 160 + (x >> 3);
  U mask = 128 >> (x & 7);
  if (c & 1) dst[0] |= mask; else dst[0] &= ~mask;
  if (c & 2) dst[40] |= mask; else dst[40] &= ~mask;
  if (c & 4) dst[80] |= mask; else dst[80] &= ~mask;
  if (c & 8) dst[120] |= mask; else dst[120] &= ~mask;
}
#define OX 40
#define OY 11
// HUD and shadow spans touch at most three adjacent plane bytes.
// One mask per byte replaces a four-plane read/modify/write per pixel.
static inline void span(int x, int y, int width, int c) {
  int pos = x & 7;
  B *dst = page + (y + OY) * 160 + ((x + OX) >> 3);
  while (width > 0) {
    int end = pos + width;
    B mask = (255 >> pos) & (end < 8 ? (255 << (8 - end)) : 255);
    B keep = ~mask;
    dst[0] = (c & 1) ? dst[0] | mask : dst[0] & keep;
    dst[40] = (c & 2) ? dst[40] | mask : dst[40] & keep;
    dst[80] = (c & 4) ? dst[80] | mask : dst[80] & keep;
    dst[120] = (c & 8) ? dst[120] | mask : dst[120] & keep;
    dst++;
    width = end - 8;
    pos = 0;
  }
}
static void outline(void) {
  // OUTLINE
}
// GAME
// After the loader takes over, the program and descending stack occupy
// $40000..$6ffff. Reserve 240 rows per page for offscreen cliff spans.
// The sky is 64 lines and the water 136, with four interleaved planes.
#define SKY ((B *)0x4000L)
static const L seas[8] = {0x8000,0xda00,0x29800,0x2f200,0x34c00,0x3a600,0x70000,0x75a00};
static void waitBlit(void) {
  (void)REG(2);
  while (REG(2) & 0x4000) {}
}
static void copyRows(L src, B *dst, U rows) {
  waitBlit();
  PTR(0x50) = src;
  PTR(0x54) = (L)dst;
  REG(0x58) = (rows << 8) | 20;
}
int main(void) {
  init();
  REG(0x40) = 0x09f0; // A to D, no shifts or end masks
  REG(0x42) = REG(0x64) = REG(0x66) = 0;
  REG(0x44) = REG(0x46) = 0xffff;
  for (int i = 0; i < 8; i++)
    expand(maps + 15360 + i * 1360L, (B *)seas[i], 1);
  int sky = -1;
  Race swimmer;
  reset(&swimmer);
  // CIA-A counts vertical syncs. Preserve the 30 Hz race clock and
  // 7.5 Hz music envelope even when a busy corner takes longer to draw.
  volatile B *vblank = (volatile B *)0xbfe801L;
  B last = *vblank;
  int frame = 0, phase = 0;
  U ticks = 0;
  for (;;) {
    U joy = REG(12);
    int fire = !(*(volatile B *)0xbfe001 & 128);
    int left = !!(joy & 512), right = !!(joy & 2), up = left ^ !!(joy & 256),
        down = right ^ !!(joy & 1);
    B now = *vblank;
    phase += (B)(now - last) * 3;
    last = now;
    page = (B *)((frame & 1) ? 0x20000L : 0x15000L);
    copyRows(seas[frame & 7], page + 10240, 136);
    while (phase >= 5) {
      phase -= 5;
      ticks++;
      run(&swimmer, right - left, fire || up, down, fire);
    }
    U t = ticks >> 2;
    int sector = (((swimmer.heading - 13) & 255) * 24) >> 8;
    if (sector != sky) {
      expand(maps + (L)sector * 640, SKY, 0);
      sky = sector;
    }
    copyRows((L)SKY, page, 64);
    if (!(t & 3))
      REG(0xa6) = melody[(t >> 2) & 15];
    REG(0xa8) = 14 - (t & 3) * 3;
    static const U roots[] = {1064, 796, 894, 948};
    REG(0xb8) = (fire ? 12 : 9) - (t & 3) * 2;
    REG(0xb6) = roots[(t >> 4) & 3];
    inlet(&swimmer, banks);
    paintRace(&swimmer, frame);
    sync();
    PTR(0x80) = (L)copper[frame & 1];
    REG(0x88) = 0;
    REG(0x96) = 0x8380;
    if (++frame == 24)
      frame = 0;
  }
}
