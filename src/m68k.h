// Quotients used in the projection fit a single 68000 DIVS.
long __divsi3(long numerator, long denominator) {
  __asm__("divs.w %1,%0" : "+d"(numerator) : "d"((short)denominator));
  return (short)numerator;
}
void *memcpy(void *dst, const void *src, unsigned long len) {
  volatile unsigned char *out = dst;
  const unsigned char *in = src;
  while (len--)
    *out++ = *in++;
  return dst;
}
unsigned long __mulsi3(unsigned long a, unsigned long b) {
  unsigned long result = 0;
  while (b) {
    if (b & 1)
      result += a;
    a <<= 1;
    b >>= 1;
  }
  return result;
}
