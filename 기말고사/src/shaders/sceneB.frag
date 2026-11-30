// B 단계 장면: 수채 하늘 + 실루엣 레이어 (lib.glsl + textures.glsl 뒤에 붙음)
uniform vec2 uRes;          // 캔버스 px
uniform float uTime;
uniform sampler2D uLayers;  // r 원경, g 중경, b 근경
uniform sampler2D uFrame;   // r 프레임
uniform sampler2D uCold, uFiber;
uniform vec2 uColdS, uFiberS;

uniform vec3 uPaper, uInk;
uniform vec3 uSky0, uSky1, uSky2;  // 위, 가운데, 지평선 (linear)
uniform vec4 uDepth;   // 원경, 중경이 먹색에 섞이는 정도, 원경 흐림 px, 중경 흐림 px
uniform vec4 uGlow;   // x, y(0~1), 세기, 크기
uniform vec4 uSway;   // 진폭 px, 속도, 0, 0
uniform vec4 uWashB;  // bloom, gran, seed, 0
uniform float uPass;  // 0: 하늘만 굽기, 1: 합성
uniform sampler2D uSkyTex;
uniform sampler2D uMoon;
uniform vec4 uMoonR;   // 위치 x, y(0~1), 높이(0~1), 밝기
uniform vec3 uWarm;    // 창문 불빛 색 (linear)
uniform float uDrain;  // 오프닝: 0 풍경 ~ 1 종이만 (색이 빠지고 실루엣이 녹아 사라짐)
uniform float uShow;   // 오프닝: 검정에서 떠오름 0~1

out vec4 fragColor;

const vec2 BASE = vec2(1920., 1080.);

// 4점 평균: 큰 텍스처를 줄여 그릴 때 가는 가지가 깜빡이지 않게
vec3 tap4(sampler2D t, vec2 uv, float r) {
  vec2 d = r / BASE;
  return .25 * (texture(t, uv + vec2(-d.x, -d.y)).rgb + texture(t, uv + vec2(d.x, -d.y)).rgb
              + texture(t, uv + vec2(-d.x, d.y)).rgb + texture(t, uv + vec2(d.x, d.y)).rgb);
}

// 원판 흐림 (12점)
float blurR(sampler2D t, vec2 uv, float r, vec2 px) {
  float s = texture(t, uv).r, a0 = hash12(px) * 6.283;
  for (int i = 0; i < 12; i++) {
    float fi = float(i);
    float a = a0 + fi * 2.39996;
    float rr = r * sqrt((fi + .5) / 12.);
    s += texture(t, uv + rr * vec2(cos(a), sin(a)) / BASE).r;
  }
  return s / 13.;
}

vec2 layerUV(vec2 p, float depth, float T) {
  // 아주 느린 흔들림. 깊을수록 적게
  float f = sin(T * uSway.y) * .6 + sin(T * uSway.y * 2.6 + 1.3) * .25 + .15 * gnoise(vec2(T * .2, depth * 7.));
  vec2 off = vec2(f, f * .25) * depth * uSway.x;
  vec2 uv = (p + off) / BASE;
  return .5 + (uv - .5) * .985;   // 가장자리가 비지 않게 살짝 확대
}

void main() {
  vec2 sp = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 p = sp / uRes * BASE;          // 1920x1080 기준 px
  vec2 q = p / 1080.;
  vec2 uv = p / BASE;
  float T = uTime;

  float hCold = texR(uCold, p, uColdS, 1.);
  float hFiber = texR(uFiber, p, uFiberS, 1.);

  vec3 col, sky;
  if (uPass > .5) {
    // 미리 구운 하늘 (sRGB로 저장돼 있음)
    sky = toLin(texture(uSkyTex, vec2(uv.x, 1. - uv.y)).rgb);
  } else {
  // ---- 하늘: 세 물감을 위에서 아래로, 수채로 ----
  float y = uv.y + .07 * fbm(q * vec2(1.2, 2.) + 3., 4);
  vec3 target = mix(uSky0, uSky1, smoothstep(.0, .5, y));
  target = mix(target, uSky2, smoothstep(.42, .78, y));
  float blot = smoothstep(-.05, .35, fbm(q * vec2(1.6, 2.4) + 11., 5));
  target = mix(target, mix(uSky1, uSky0, step(.45, uv.y)), blot * .55);
  vec3 ab = -log(clamp(target / uPaper, .002, 1.));
  float d = washDensity(q, p, uWashB.z, hCold, uWashB.x, uWashB.y);
  col = paint(paperShade(uPaper, hCold, .1), ab, d);

  // 하늘의 빛 번짐 (종이색 쪽으로 밝게)
  vec2 g = (uv - uGlow.xy) * vec2(BASE.x / BASE.y, 1.);
  float glow = uGlow.z * exp(-dot(g, g) / uGlow.w);
  col = mix(col, uPaper * 1.02, clamp(glow, 0., .9));
  fragColor = vec4(dither(toSrgb(col), sp), 1.);
  return;
  }
  // 달: 사진에서 딴 초승달을 종이색 빛으로. 주변에 옅은 번짐
  vec2 mq = (uv - uMoonR.xy) * vec2(BASE.x / BASE.y, 1.) / uMoonR.z;  // 달 높이 = 1
  mq = mat2(cos(-.75), -sin(-.75), sin(-.75), cos(-.75)) * mq;          // 삽화처럼 기울임
  vec2 muv = mq * vec2(1.2 / .971, 1.) + .5;
  float mA = 0.;
  if (all(greaterThan(muv, vec2(0.))) && all(lessThan(muv, vec2(1.)))) mA = texture(uMoon, muv).r;
  float mGlow = uMoonR.w * (.5 * exp(-dot(mq, mq) / .5) + .25 * exp(-dot(mq, mq) / 3.));
  sky = mix(sky, uPaper * 1.04, clamp(mGlow, 0., .8));
  sky = mix(sky, uPaper * 1.06, mA);
  col = sky;

  // ---- 실루엣 레이어 ----
  float aFar = blurR(uLayers, layerUV(p, .25, T), uDepth.z, sp);
  vec3 lm = tap4(uLayers, layerUV(p, .55, T), .5);
  vec3 ln = tap4(uLayers, layerUV(p, 1., T), .35);
  float aFrame = tap4(uFrame, layerUV(p, 1.45, T), .35).r;
  float aMid = lm.g, aNear = ln.b;

  // 멀수록 하늘색이 섞인 옅은 먹
  // 멀수록 하늘빛: 하늘색을 거듭제곱해 어둡게 하면 색조는 남고 채도는 오른다 (레퍼런스 3의 보랏빛 원경)
  // 지평선 가까이는 안개로 더 옅게
  float mistF = mix(.62, 1., smoothstep(.6, .78, uv.y));
  float mistM = mix(.78, 1., smoothstep(.72, .92, uv.y));
  vec3 farC = sky * pow(max(sky, 1e-3), vec3(uDepth.x * 3.2 * mistF));
  vec3 midC = mix(sky * pow(max(sky, 1e-3), vec3(4.5 * mistM)), uInk, uDepth.y * mistM * .6);
  col = mix(col, farC, aFar);
  col = mix(col, midC, aMid);
  float aLit = tap4(uFrame, layerUV(p, .55, T), .5).g;   // 성 창문 불빛 (중경과 같이 흔들림)
  col = mix(col, uWarm, aLit);
  col = mix(col, uInk, aNear);
  col = mix(col, uInk * .9, aFrame);

  // 종이 결은 먹 위에도 보인다
  col *= 1. + (hCold - .5) * .07 + (hFiber - .5) * .03;

  // 비네팅: 아주 약하게
  float v = length((uv - .5) * vec2(1., .82));
  col *= mix(1., .86, smoothstep(.42, .9, v));

  // ---- 오프닝: 색이 빠지고, 실루엣이 종이에 스며 사라진 뒤 A 종이만 남는다 ----
  if (uDrain > 0.) {
    float n = fbm(q * 3. + 21., 5) * .5 + .5;                         // 녹는 순서
    float melt = smoothstep(n - .12, n + .12, uDrain * 1.3 - .15);
    float gray = luma(col);
    col = mix(col, vec3(gray), smoothstep(0., .5, uDrain));          // 먼저 색이 빠짐
    float paperA = aPaper(uv, q, hCold, hFiber, 1.);
    col = mix(col, vec3(paperA), melt);                               // 그다음 종이로
  }
  col *= uShow;

  vec3 s = toSrgb(col);
  s += grain(sp, T) * mix(.6, 2.2, smoothstep(.05, .35, luma(col))) / 255.;
  fragColor = vec4(dither(s, sp), 1.);
}
