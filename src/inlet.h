static void inlet(Race *r, const B *texture) {
  for (int i = 0; i < 40; i++)
    coastDepth[i] = 0;
  for (int side = 0; side < 2; side++) {
    int prev = 0, py = 0, ph = 0, valid = 0;
    for (int n = -1; n <= 19; n++) {
      int id = side * 256 + ((r->progress + n) & 255);
      const short *p = shorePoints[id];
      int dx = p[0] - r->x, dz = p[1] - r->z;
      int d = along(dx, dz, r->heading) + 99;
      if (d < 60) {
        valid = 0;
        continue;
      }
      int x = 20 + (long)along(dx, dz, r->heading + 64) * 18 / d;
      int y = 7300 / d, h = (long)p[2] * 140 / d;
      if (valid && x != prev) {
        int start = x < prev ? x : prev, end = x > prev ? x : prev;
        if (start < 0)
          start = 0;
        if (end > 40)
          end = 40;
        for (int j = start; j < end; j++) {
          int bottom = 45 + y + (j - x) * (py - y) / (prev - x);
          if (bottom >= 157 || bottom <= coastDepth[j])
            continue;
          coastDepth[j] = bottom;
          int height = h + (j - x) * (ph - h) / (prev - x);
          if (height < 1)
            continue;
          int step = 16384 / height;
          if (height > bottom + OY + 1)
            height = bottom + OY + 1;
          // Interpolate across each section of coast, keeping the rock layers
          // together when a section grows to fill the view.
          int strip = id * 13 - (j - x) * 13 / (prev - x);
          int bank = p[2] < 54 ? 0 : p[2] < 96 ? 16 : p[2] < 145 ? 32 : 48;
          int key = bank + (strip & 15);
#if defined(PLANAR)
          B *out = page + 160L * (bottom + OY) + j;
          const B *a = texture + key * 256;
          out[160] = out[200] = out[240] = out[280] = 255;
#elif MONO
          B *out = back + 160L * (bottom + OY) + 2 * j;
          const B *a = texture + key * 256;
          *(U *)(out + 160) = *(U *)(out + 240) = 0;
#else
          B *out = back + 320L * (bottom + OY) + 8 * j;
          const B *a = texture + key * 512L;
          *(L *)(out + 320) = *(L *)(out + 324) = 0x09090909;
#endif
          for (int k = 0, t = 0; k < height; k++, t += step) {
#if defined(PLANAR)
            const B *src = a + ((t >> 6) & 252);
            out[0] = src[0];
            out[40] = src[1];
            out[80] = src[2];
            out[120] = src[3];
            out -= 160;
#elif MONO
            const U *src = (const U *)(a + ((t >> 6) & 252));
            *(U *)out = src[0];
            *(U *)(out + 80) = src[1];
            out -= 160;
#else
            const L *src = (const L *)(a + ((t >> 5) & 504));
            *(L *)out = src[0];
            *(L *)(out + 4) = src[1];
            out -= 320;
#endif
          }
        }
      }
      valid = 1;
      prev = x;
      py = y;
      ph = h;
    }
  }
}
