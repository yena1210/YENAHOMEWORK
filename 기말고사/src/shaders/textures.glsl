// 텍스처 함수: 수채 워시, 마블링, 망점, 스크린 빛
// lib.glsl 다음에 붙는다

// ---- 수채 ----
// 안료 밀도. 1.0이면 목표 색
// q: 화면 단위, px: 픽셀, ph: 종이 높이(0~1)
float washDensity(vec2 q, vec2 px, float seed, float ph, float bloom, float gran) {
  vec2 s = q + seed * 13.1;

  // 위에서 아래로 흐른 큰 얼룩 (세로로 늘림)
  vec2 w = vec2(fbm(s * vec2(1.3, .55), 5), fbm(s * vec2(1.3, .55) + 5.2, 5));
  float big = fbm(s * vec2(1.7, .8) + w * .9, 6);
  float d = 1. + big * .55;

  // 중간 크기 얼룩, 위아래로 흐른 결
  d += .14 * fbm(s * 5. + w, 4);
  d += .05 * gnoise(vec2(s.x * 16., s.y * 1.6));

  // 번짐 경계(backrun): 마른 경계에 물감이 고인다. 몇 군데만
  for (int k = 0; k < 2; k++) {
    float fk = float(k);
    float n = fbm(s * (1.4 + fk * 1.1) + w * 1.4 + fk * 7.3, 6);
    float e = n - (.16 + fk * .06);
    float inside = smoothstep(-.004, .004, e);
    float rim = smoothstep(0., .005, e) * exp(-e / .03);
    d += bloom * (rim * .3 - inside * .05);
  }

  // 가로 붓결: 얇고 긴 줄
  d += .06 * gnoise(vec2(s.x * 4., s.y * 55.)) + .04 * gnoise(vec2(s.x * 9., s.y * 120.));

  // 안료 뭉침: 가로로 늘어진 굵은 얼룩(6~15px) + 잔 알갱이 + 종이 골에 고임
  float g = gnoise(px * .33) + gnoise(px * .9 + 4.1) * .5;
  float clump = gnoise(px * vec2(.05, .1) + seed) + .5 * gnoise(px * vec2(.12, .22) + 3.);
  float spk = smoothstep(.3, .55, clump);
  d *= 1. + gran * (.35 * g + .9 * (.5 - ph) + .55 * clump + .8 * spk);
  return max(d, 0.);
}

// 투명 물감: 종이색 * exp(-흡수 * 밀도)
vec3 paint(vec3 paper, vec3 absorb, float d) {
  return paper * exp(-absorb * d);
}

// ---- 마블링 ----
uniform vec3 uPal[5];
uniform float uPalW[5];

vec3 palPick(float h) {
  // 가중치로 색 고르기
  float tot = 0.;
  for (int i = 0; i < 5; i++) tot += uPalW[i];
  float x = h * tot, acc = 0.;
  for (int i = 0; i < 5; i++) {
    acc += uPalW[i];
    if (x <= acc) return uPal[i];
  }
  return uPal[4];
}

vec3 palSmooth(float v) {
  // 0~1 값을 팔레트 0~3 사이로 부드럽게
  v = clamp(v, 0., 1.) * 3.;
  int i = int(floor(min(v, 2.999)));
  float f = smoothstep(0., 1., fract(v));
  vec3 a = uPal[0], b = uPal[1];
  if (i == 1) { a = uPal[1]; b = uPal[2]; }
  if (i == 2) { a = uPal[2]; b = uPal[3]; }
  return mix(a, b, f);
}

// ---- 마블링 (물감 방울 + 빗질, 역변환) ----
// 실제 마블링 과정: 물 위에 방울을 차례로 떨어뜨리면 앞 방울이 밀려난다.
// 그다음 빗으로 긁고 물결을 준다. 픽셀마다 이 과정을 거꾸로 되돌려 어느 방울인지 찾는다.
// m: (warp, tines, stretch, vein)  m2: (drop size, scale, comb, flow)
const int DROPS = 70;

float combInv(float x, float y, float sp, float z, float ph) {
  float d = abs(fract(y / sp + ph) - .5) * sp;   // 가까운 빗살까지 거리
  return x - z * exp(-d / (sp * .18));
}

vec3 marbleAt(vec2 q, float seed, float t, vec4 m, vec4 m2) {
  vec2 p = q * m2.y;
  p.x /= m.z;
  p.x += t * m2.w;

  // 물결 되돌리기
  vec2 wq = p * 1.3 + seed;
  p -= m.x * .12 * vec2(fbm(wq, 4), fbm(wq + 5.2, 4));
  // 빗질 되돌리기 (가로 두 번, 세로 한 번)
  if (m2.z > 0.) {
    p.x = combInv(p.x, p.y, 1. / max(m.y, .5), m2.z * .35, seed * .13);
    p.y = combInv(p.y, p.x, 2.3 / max(m.y, .5), m2.z * .18, seed * .29);
    p.x = combInv(p.x, p.y, .6 / max(m.y, .5), -m2.z * .12, seed * .51);
  }

  // 방울 되돌리기 (마지막 방울부터)
  for (int i = DROPS - 1; i >= 0; i--) {
    float fi = float(i);
    vec2 h = hash22(vec2(fi * 1.7 + seed * 3.1, seed + 11.3));
    vec2 c = vec2(h.x * 2.4 - .2, h.y * 1.4 - .2) * vec2(1.25 / m.z * 1.6, 1.) * m2.y;
    float r = m2.x * (.25 + .9 * hash12(vec2(fi, seed + 2.)));
    vec2 v = p - c;
    float d2 = dot(v, v);
    if (d2 < r * r) {
      float hk = hash12(vec2(fi + 9.1, seed));
      // 결(흰 물감) 방울은 작게 자주
      if (hash12(vec2(fi, seed + 5.)) < m.w * .35) return uPal[4];
      return palPick(hk);
    }
    p = c + v * sqrt(1. - r * r / d2);
  }
  return palPick(hash12(vec2(seed, 77.)));
}

vec3 marble(vec2 q, float seed, float t, vec4 m, vec4 m2) {
  // 물에 번진 경계: 곳마다 다른 반지름(1~9px)으로 7점 평균
  float rad = (1. + 4. * smoothstep(-.3, .4, fbm(q * 3. + seed, 3))) / 1080.;
  float a0 = hash12(q * 1080.) * 6.2832;  // 픽셀마다 돌려 줄무늬 잔상 없앰
  vec3 c = marbleAt(q, seed, t, m, m2);
  for (int i = 0; i < 6; i++) {
    float a = float(i) * 1.0472 + a0;
    c += marbleAt(q + rad * vec2(cos(a), sin(a)), seed, t, m, m2);
  }
  c /= 7.;
  // 물 위에 뜬 안료의 얼룩: 큰 농담 + 잔 알갱이
  c *= 1. + .09 * fbm(q * 7. + seed, 4) + .05 * fbm(q * 40., 3) + .025 * gnoise(q * 300.);
  return c;
}

vec3 marbleOld(vec2 q, float seed, float t, vec4 m, vec4 m2) {
  vec2 p = q * m2.y;
  p.x /= m.z;
  p += seed * 7.7 + vec2(t * m2.w, 0.);

  vec2 a = vec2(fbm(p, 5), fbm(p + vec2(5.2, 1.3), 5));
  vec2 b = vec2(fbm(p + m.x * a + vec2(1.7, 9.2), 5), fbm(p + m.x * a + vec2(8.3, 2.8), 5));

  // 줄무늬
  float s = (p.y + m.x * b.y + .35 * b.x) * m.y;
  float fi = floor(s), ff = fract(s);
  vec3 c0 = palPick(hash12(vec2(fi, seed)));
  vec3 c1 = palPick(hash12(vec2(fi + 1., seed)));
  vec3 band = mix(c0, c1, smoothstep(1. - m2.z, 1., ff));

  // 색 사이 가는 흰 결
  float vw = .025 + .02 * gnoise(p * 9.);
  float vein = (1. - smoothstep(0., vw, ff)) * smoothstep(-.1, .2, gnoise(p * 3. + 2.));
  band = mix(band, uPal[4], vein * m.w);

  // 구름처럼 부드러운 쪽
  float cv = .5 + fbm(p * .8 + m.x * b, 6) * 1.1;
  vec3 cloud = palSmooth(cv);
  return mix(band, cloud, m2.x);
}

// ---- 인쇄 망점 ----
float halftone(vec2 px, float tone, float pitch, float ang) {
  float c = cos(ang), s = sin(ang);
  vec2 r = mat2(c, -s, s, c) * px / pitch;
  vec2 cell = fract(r) - .5;
  float jit = 1. + .3 * gnoise(px * .15);
  float rad = sqrt(clamp(tone, 0., 1.)) * .56 * jit;
  float aa = 1.2 / pitch;
  return 1. - smoothstep(rad - aa, rad + aa, length(cell));
}
