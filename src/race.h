// World coordinates in eighths of a metre, one turn = 256. The path is
// used for guidance, checkpoint ordering and computer drivers.
typedef struct {
  int x, z, heading, lean, v, progress, phase, air, chain, gate, notice, boost,
      finished, place;
  long time;
} Race;
static int limit(int v, int a, int b) { return v < a ? a : v > b ? b : v; }
static int mag(int v) { return v < 0 ? -v : v; }
static int sine(int a) { return sn[a & 255]; }
static int along(int x, int z, int h) {
  return ((long)x * sine(h + 64) + (long)z * sine(h)) >> 7;
}
static void reset(Race *r) {
  r->x = pathXY[0][0];
  r->z = pathXY[0][1];
  r->heading = pathXY[0][2];
  r->lean = r->v = r->progress = r->phase = r->air = r->chain = r->gate =
      r->notice = r->boost = r->finished = 0;
  r->time = 0;
  r->place = 6;
}
static int rival(Race *r, int n) {
  return 80 + n * 64 + (r->time * (94 + 7 * n) >> 4);
}
static int swellHeight(int phase) {
  return (sine(phase * 2) + sine(phase * 3 + 45) / 2) >> 5;
}
static void run(Race *r, int steer, int gas, int carve, int turbo) {
  if (r->finished) {
    if (!gas)
      r->finished = 2;
    else if (r->finished == 2)
      reset(r);
    return;
  }
  if (!r->time && !gas)
    return;
  r->time++;
  int i = r->progress & 255, dx = r->x - pathXY[i][0], dz = r->z - pathXY[i][1],
      dir = pathXY[i][2];
  int side = along(dx, dz, dir + 64), forward = along(dx, dz, dir);
  if (forward >= 41)
    r->progress++;
  if (r->progress >= 768) {
    r->finished = 1;
    return;
  }
  int turn = (signed char)(dir - r->heading);
  r->lean = limit(r->lean + steer * 2, -12, 12);
  if (!steer)
    r->lean -= limit(r->lean, -2, 2);
  int wanted = turn - limit(side / 28, -39, 39) + r->lean * (carve ? 5 : 3);
  r->heading =
      (r->heading + limit((wanted + (wanted < 0 ? -4 : 4)) / 6, -4, 4)) & 255;
  if (r->boost)
    r->boost--;
  if (turbo && r->chain == 5 && !r->boost) {
    r->chain = 3;
    r->boost = 90;
  }
  int top = (r->boost ? 61 : 34 + 2 * r->chain) - (carve ? 10 : 0);
  if (mag(side) > 290) {
    top = 20;
    r->heading = (dir - (side > 0 ? 38 : -38)) & 255;
  }
  r->v += limit((gas ? top : 0) - r->v, -2, 1);
  r->x += (r->v * sine(r->heading + 64) + 256) >> 9;
  r->z += (r->v * sine(r->heading) + 256) >> 9;
  r->phase = (r->phase + 2 + (r->v >> 3)) & 255;
  if (r->air)
    r->air--;
  else if (swellHeight(r->phase) >= 4 && swellHeight(r->phase - 6) < 4 &&
           r->v > 37)
    r->air = 3;
  for (int n = 0; n < 11; n++) {
    if (mag(r->x - boards[n][0]) < 49 && mag(r->z - boards[n][1]) < 49 &&
        r->v > 18 && r->air <= 10)
      r->air = 32;
  }
  if (r->notice > 0)
    r->notice--;
  else if (r->notice < 0)
    r->notice++;
  const short *b = flags[r->gate];
  int f = pathXY[b[2]][2];
  if (((r->progress - b[2]) & 255) < 6 &&
      along(r->x - b[0], r->z - b[1], f) >= 0) {
    int dist = along(b[0] - r->x, b[1] - r->z, f + 64) * b[3];
    if (dist >= 24 && dist < 290) {
      if (r->chain < 5)
        r->chain++;
      r->notice = 25;
    } else {
      r->chain = 0;
      r->notice = -25;
      r->v >>= 1;
    }
    r->gate = (r->gate + 1) % 29;
  }
  r->place = 1;
  for (int n = 0; n < 5; n++)
    if (rival(r, n) > r->progress * 64 + forward * 4 / 5)
      r->place++;
}
static void px(int x, int y, int c) {
  if ((unsigned)x < 240 && (unsigned)y < 160)
    dot(x + OX, y + OY, c);
}
static void label(int x, int y, const char *s, int k, int c) {
  while (*s) {
    const unsigned char *g = glyph + (*s++ - 32) * 5;
    for (int j = 0; j < 5 * k; j++)
      for (int i = 0; i < 3 * k; i++)
        if (g[k == 4   ? j >> 2
              : k == 2 ? j >> 1
                       : j] &
            (4 >> (k == 4   ? i >> 2
                   : k == 2 ? i >> 1
                            : i)))
          px(x + i, y + j, c);
    x += 4 * k;
  }
}
static void caption(int x, int y, const char *s, int k, int c) {
  label(x + 1, y + 1, s, k, 0);
  label(x, y, s, k, c);
}
static void actor(const unsigned char *img, int w, int h, int x, int y,
                  int size, int lean, int paint, int flip) {
  if (size < 2 || x < -size || x > 239 + size || y < 0)
    return;
  int width = (size * w + h / 2) / h;
  int stepU = (w << 10) / width;
  for (int j = 0; j < size; j++) {
    int a = (j * h / size) * w, xx = x - width / 2 + lean * (size - j) / size;
    for (int i = 0; i < width; i++) {
      int u = (i * stepU) >> 10, c = img[a + (flip ? w - 1 - u : u)];
      if (c == 255)
        continue;
      if (c == 14)
        c = paint;
      if (c == 15 && paint != 14)
        c = paint == 13 ? 14 : 1;
      px(xx + i, y + j - size, c);
    }
  }
}
static void paintRace(Race *r, int t) {
  int h = r->heading, water = 119 - swellHeight(r->phase),
      lift = r->air * (32 - r->air) / 8;
  // Project anchored objects in camera space. Draw far objects first.
  struct Obj {
    short d, x, k, c;
  } list[24];
  int count = 0;
  for (int n = 0; n < 45; n++) {
    int x, z, k, c;
    if (n < 29) {
      x = flags[n][0];
      z = flags[n][1];
      k = 1;
      c = flags[n][3] > 0 ? 14 : 13;
    } else if (n < 40) {
      x = boards[n - 29][0];
      z = boards[n - 29][1];
      k = 2;
      c = 14;
    } else {
      int p = rival(r, n - 40), a = (p >> 6) & 255, b = (a + 1) & 255,
          u = p & 63, off = (n - 42) * 38 + sine((r->time >> 1) + n * 83) / 3;
      x = pathXY[a][0] + ((pathXY[b][0] - pathXY[a][0]) * u >> 6) -
          ((sine(pathXY[a][2]) * off) >> 7);
      z = pathXY[a][1] + ((pathXY[b][1] - pathXY[a][1]) * u >> 6) +
          ((sine(pathXY[a][2] + 64) * off) >> 7);
      k = 3;
      c = (int[]){12, 5, 13, 6, 11}[n - 40];
    }
    x -= r->x;
    z -= r->z;
    int d = along(x, z, h) + 99, lat = along(x, z, h + 64);
    if (d < 64 || d > 2090 || mag(lat) > d || count >= 24)
      continue;
    int j = count++;
    while (j && list[j - 1].d < d) {
      list[j] = list[j - 1];
      j--;
    }
    list[j].x = 120 + (long)lat * 140 / d;
    list[j].d = d;
    list[j].k = k;
    list[j].c = c;
  }
  for (int n = 0; n < count; n++) {
    int x = list[n].x, d = list[n].d, c = list[n].c,
        y = 45 + 7300 / d - swellHeight(r->phase + d - 99) * 98 / d;
    if (list[n].k == 1)
      actor(mark, 14, 23, x, y, limit(5700 / d, 6, 69), 0, c, c == 13);
    else if (list[n].k == 2)
      actor(jump, 24, 9, x, y, limit(2600 / d, 3, 28), 0, 14, 0);
    else {
      int size = limit(3700 / d, 4, 43);
      for (int i = 0; i < size; i++)
        px(x + i - size / 2, y + (i * t % 3), i & 1 ? 9 : 7);
      actor(jet, 23, 29, x, y, size, 0, c, 0);
    }
  }
  int cx = 120 + r->lean / 2;
  for (int i = -14; i <= 14; i++)
    for (int j = 0; j < 4; j++)
      px(cx + i, water + j, 2);
  if (r->v)
    for (int n = 0; n < 145; n++) {
      int q = (n * 79 + t * 5) & 63, side = n & 1 ? 1 : -1;
      int x =
          cx + side * (9 + (q * (14 + (n * 71 % 31)) >> 6)) - r->lean * q / 22;
      int y =
          water + (q >> 1) - (q * (64 - q) * (n % 19) >> 10) + (n * 17 % 9) - 4;
      if (lift > 10 && q < 36)
        continue;
      px(x, y, 9);
      px(x + side, y, 7);
      px(x + 2 * side, y + 1, 6);
    }
  actor(jet, 23, 29, cx, water - lift, 37, r->lean, 14, 0);
  // A miniature of the Cartwheel spline. The gold pip is the rider.
  for (int n = 0; n < 256; n += 3) {
    int mx = 197 + ((pathXY[n][0] + 2320) >> 8),
        my = 130 + ((pathXY[n][1] + 3560) >> 8);
    px(mx, my + 1, 0);
    px(mx, my, 8);
  }
  for (int n = 0; n <= 5; n++) {
    int id = n == 5 ? r->progress & 255 : (rival(r, n) >> 6) & 255;
    int mx = 197 + ((pathXY[id][0] + 2320) >> 8),
        my = 130 + ((pathXY[id][1] + 3560) >> 8);
    for (int j = 0; j < 3; j++)
      for (int i = 0; i < 3; i++)
        px(mx + i - 1, my + j - 1, n == 5 ? 13 : 14);
  }
  char hud[] = "LAP 1/3     6/6     000";
  hud[4] += limit(r->progress >> 8, 0, 2);
  hud[12] = 48 + r->place;
  int speed = r->v * 3;
  hud[20] += speed / 100;
  hud[21] += speed / 10 % 10;
  hud[22] += speed % 10;
  caption(5, 4, hud, 2, 9);
  caption(190, 9, "KM/H", 1, 9);
  for (int j = 0; j < 5; j++)
    for (int y = 0; y < 5; y++)
      for (int x = 0; x < 8; x++)
        px(6 + j * 10 + x - y / 2, 18 + y, j < r->chain ? 13 : 1);
  if (!r->time || r->finished) {
    caption(51, 54,
            !r->time        ? "REEF RUSH"
            : r->place == 1 ? "VICTORY!"
                            : "FINISHED",
            4, 13);
    caption(72, 76, r->finished ? "GAS TO RETRY" : "GAS TO START", 2, 9);
  } else {
    const short *g = flags[r->gate];
    int dx = g[0] - r->x, dz = g[1] - r->z,
        lat = along(dx, dz, h + 64) - g[3] * 95;
    int x =
        limit(120 + lat * 100L / limit(along(dx, dz, h), 120, 3000), 13, 227);
    for (int j = 0; j < 7; j++)
      for (int i = -7 + j; i <= 7 - j; i++) {
        px(x + i, 25 + j, 0);
        px(x + i, 24 + j, g[3] == 1 ? 14 : 13);
      }
    if (r->notice)
      caption(6, 143,
              r->notice < 0   ? "MISS"
              : r->chain == 5 ? "BOOST READY"
                              : "CLEAN",
              2, r->notice < 0 ? 14 : 13);
    if (r->boost)
      caption(94, 145, "TURBO", 2, 13);
  }
}
