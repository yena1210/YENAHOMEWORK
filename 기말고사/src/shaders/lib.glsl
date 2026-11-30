// 공통 함수: 해시, 노이즈, 색 변환, 디더
// q 좌표: 화면 높이 1080px = 1.0

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * .1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

// 그라디언트 노이즈, 대략 -0.7 ~ 0.7
float gnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6. - 15.) + 10.);
  float a = dot(hash22(i) * 2. - 1., f);
  float b = dot(hash22(i + vec2(1, 0)) * 2. - 1., f - vec2(1, 0));
  float c = dot(hash22(i + vec2(0, 1)) * 2. - 1., f - vec2(0, 1));
  float d = dot(hash22(i + vec2(1, 1)) * 2. - 1., f - vec2(1, 1));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p, int oct) {
  float s = 0., a = .5;
  mat2 r = mat2(.8, .6, -.6, .8);
  for (int i = 0; i < 8; i++) {
    if (i >= oct) break;
    s += a * gnoise(p);
    p = r * p * 2.03 + vec2(17.1, 9.2);
    a *= .5;
  }
  return s;
}

vec3 toLin(vec3 c) {
  return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c));
}

vec3 toSrgb(vec3 c) {
  c = clamp(c, 0., 1.);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));
}

float luma(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }

// 삼각 분포 디더, sRGB 값에 더한다
vec3 dither(vec3 c, vec2 px) {
  float n = hash12(px) + hash12(px + 31.7) - 1.;
  return c + n / 255.;
}

// 필름 그레인, -1 ~ 1 근처
float grain(vec2 px, float t) {
  vec2 o = vec2(floor(t * 24.) * 7.31, 0.);
  return (hash12(px + o) + hash12(px * 1.37 + o + 11.1) + hash12(px * .71 + o + 3.3)) / 1.5 - 1.;
}

// 반복 텍스처 샘플 (흑백, 0~1)
float texR(sampler2D t, vec2 px, vec2 size, float scale) {
  return texture(t, fract(px / (size * scale))).r;
}

// 종이 결 음영
vec3 paperShade(vec3 base, float h, float k) {
  return base * (1. + (h - .5) * k);
}

// A 단계 종이: 풍경과 같은 수채 종이 결, 흑백. 빛은 위 가운데에서 부드럽게
// hC 수채 종이 결, hF 섬유 (0~1), light 0~1
float aPaper(vec2 uv, vec2 q, float hC, float hF, float light) {
  vec2 d = (uv - vec2(.5, .42)) * vec2(1.2, 1.);
  float r2 = dot(d, d);
  float L = .62 + .38 * exp(-r2 / .22);
  float base = .9 * L;                                   // 종이 밝기 (linear)
  base *= 1. + (hC - .5) * .16 + (hF - .5) * .1;          // 결과 섬유
  base *= 1. + .05 * fbm(q * 2.2 + 5., 4);                // 두께가 고르지 않은 얼룩
  float v = length((uv - .5) * vec2(1., .82));
  base *= mix(1., .7, smoothstep(.35, .9, v));            // 비네팅
  return mix(.003, base, light);
}
