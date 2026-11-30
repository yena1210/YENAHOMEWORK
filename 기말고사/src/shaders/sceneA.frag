// A 단계: 수채 종이 위 손 그림자 (채도 0). 손은 두 개까지.
// 손 모양은 handPose 관절로 만든다 (조명에 흔들리지 않고 또렷하게).
// 탄생 후에는 멈춘 손 모양이 동물 실루엣으로 천천히 녹듯 변한다.
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uKp[21];      // 손 1 관절 (1920x1080 기준 px, 거울)
uniform vec2 uKp2[21];     // 손 2
uniform vec4 uHand;        // 손 1: 크기 px, 가까움, 보임, 0
uniform vec4 uHand2;       // 손 2: 크기 px, 가까움, 보임, 있음 0/1
uniform vec2 uArm, uArm2;  // 팔 방향 (손목에서 팔 쪽)
uniform float uLight;
uniform vec4 uShadow;      // 멀 때 명도, 가까울 때 명도, -, -
uniform sampler2D uCold, uFiber;
uniform vec2 uColdS, uFiberS;
uniform float uMode;       // 0 손 그림자, 2 태어남(변신)
uniform vec3 uBreath;      // 중심 x, y (px), 숨쉬기 크기
uniform float uMorph;      // 0 손 ~ 1 동물
uniform sampler2D uAni;    // 동물 거리장 (0.5 = 경계)
uniform vec4 uAniRect;     // 가운데 x, y, 크기 px, 거리 범위 비율
uniform float uHasAni;
uniform float uHold;       // 버틴 정도 0~1

out vec4 fragColor;
const vec2 BASE = vec2(1920., 1080.);

float smin(float a, float b, float k) {
  float h = clamp(.5 + .5 * (b - a) / k, 0., 1.);
  return mix(b, a, h) - k * h * (1. - h);
}

float capsule(vec2 p, vec2 a, vec2 b, float ra, float rb) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-3), 0., 1.);
  return length(pa - ba * h) - mix(ra, rb, h);
}

float polySd(vec2 p, vec2 v0, vec2 v1, vec2 v2, vec2 v3, vec2 v4, vec2 v5) {
  vec2 v[6];
  v[0] = v0; v[1] = v1; v[2] = v2; v[3] = v3; v[4] = v4; v[5] = v5;
  float d = dot(p - v[0], p - v[0]), s = 1.;
  for (int i = 0, j = 5; i < 6; j = i, i++) {
    vec2 e = v[j] - v[i], w = p - v[i];
    vec2 b = w - e * clamp(dot(w, e) / max(dot(e, e), 1e-3), 0., 1.);
    d = min(d, dot(b, b));
    bvec3 c = bvec3(p.y >= v[i].y, p.y < v[j].y, e.x * w.y > e.y * w.x);
    if (all(c) || all(not(c))) s *= -1.;
  }
  return s * sqrt(d);
}

// 관절로 만든 손 모양
float handSd(vec2 p, vec2 k[21], float hs, vec2 arm) {
  float d = polySd(p, k[0], k[1], k[5], k[9], k[13], k[17]) - .08 * hs;
  float s = .12 * hs;
  d = smin(d, capsule(p, k[1], k[2], .19 * hs, .15 * hs), s);
  d = smin(d, capsule(p, k[2], k[3], .15 * hs, .13 * hs), s * .45);
  d = smin(d, capsule(p, k[3], k[4], .13 * hs, .105 * hs), s * .4);
  for (int f = 0; f < 4; f++) {
    int b = 5 + f * 4;
    float w = (f == 3 ? .85 : 1.) * hs;
    d = smin(d, capsule(p, k[b], k[b + 1], .14 * w, .13 * w), s * .45);
    d = smin(d, capsule(p, k[b + 1], k[b + 2], .13 * w, .12 * w), s * .4);
    d = smin(d, capsule(p, k[b + 2], k[b + 3], .12 * w, .11 * w), s * .35);
  }
  d = smin(d, capsule(p, k[0] - arm * .15 * hs, k[0] + arm * 1.1 * hs, .34 * hs, .4 * hs), s * 1.4);
  return d;
}

// 팔 쪽으로 멀어질수록 옅어짐
float armFade(vec2 p, vec2 k0, vec2 arm, float hs) {
  return 1. - smoothstep(.4, 1.1, dot(p - k0, arm) / hs);
}

void main() {
  vec2 sp = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 p = sp / uRes * BASE;
  vec2 uv = p / BASE;
  vec2 q = p / 1080.;

  // ---- 종이 (풍경과 같은 종이, 흑백) ----
  float hC = texR(uCold, p, uColdS, 1.);
  float hF = texR(uFiber, p, uFiberS, 1.);
  float lum = aPaper(uv, q, hC, hF, uLight);

  float hs = uHand.x;
  bool two = uHand2.w > .5;
  float a;

  if (uMode < 1.) {
    // 손 그림자 (둘이면 둘 다)
    float d1 = handSd(p, uKp, hs, uArm);
    a = (1. - smoothstep(-1.2, 1.2, d1)) * armFade(p, uKp[0], uArm, hs) * uHand.z;
    if (two) {
      float d2 = handSd(p, uKp2, uHand2.x, uArm2);
      a = max(a, (1. - smoothstep(-1.2, 1.2, d2)) * armFade(p, uKp2[0], uArm2, uHand2.x) * uHand2.z);
    }
  } else {
    // 태어남: 멈춘 손 모양 → 동물 실루엣 (거리장을 섞어 녹듯이), 그 뒤 숨쉬기
    vec2 c = uBreath.xy;
    vec2 pc = c + (p - c) / (1. + uBreath.z * sin(uTime * 1.4));
    float dh = handSd(pc, uKp, hs, uArm);
    float af = armFade(pc, uKp[0], uArm, hs);
    if (two) {
      float d2 = handSd(pc, uKp2, uHand2.x, uArm2);
      af = d2 < dh ? armFade(pc, uKp2[0], uArm2, uHand2.x) : af;
      dh = min(dh, d2);
    }
    float e = uMorph * uMorph * (3. - 2. * uMorph);
    float d = dh;
    if (uHasAni > .5) {
      vec2 au = (pc - uAniRect.xy) / uAniRect.z + .5;
      float da;
      if (all(greaterThan(au, vec2(0.))) && all(lessThan(au, vec2(1.))))
        da = (texture(uAni, au).r - .5) * 2. * uAniRect.w * uAniRect.z;
      else da = length(max(abs(au - .5) - .5, 0.)) * uAniRect.z + uAniRect.w * uAniRect.z;
      d = mix(dh, da, e);
      d += fbm(pc / 90. + uTime * .4, 3) * hs * .2 * e * (1. - e);   // 변하는 동안 종이가 살짝 일렁임
    }
    a = (1. - smoothstep(-1.2, 1.2, d)) * mix(af, 1., e);
  }

  float near = uMode < 1. ? uHand.y : 0.;
  float edgeShade = mix(uShadow.x * 4., uShadow.y, near);
  float coreShade = mix(uShadow.x, uShadow.y * .45, near * near);
  float core = smoothstep(.55, .95, a);
  lum = mix(lum, min(lum, edgeShade), a);
  lum = mix(lum, min(lum, coreShade), core);
  lum *= 1. + (hF - .5) * .05;   // 그림자 위에도 종이 결

  // 버티는 동안: 손 둘레 종이에 빛이 모인다 (숫자나 바 없이)
  float hd = length(p - uBreath.xy) / (hs * 1.6 * (two ? 1.8 : 1.));
  lum += uHold * uHold * .09 * exp(-hd * hd) * (1. - a);

  float g = toSrgb(vec3(lum)).r + grain(sp, uTime) * 2.4 / 255.;
  g = dither(vec3(g), sp).r;
  fragColor = vec4(vec3(g), 1.);   // 채도 0 보장
}
