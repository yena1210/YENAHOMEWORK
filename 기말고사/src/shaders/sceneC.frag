// C 장면(동화): 책장 + 액자 + 빛 + 종이 결 (lib.glsl 뒤에 붙음)
uniform vec2 uRes;
uniform float uTime;
uniform sampler2D uCur, uPrev;  // 지금 쪽, 넘어가는 앞 쪽 (framebuffer)
uniform sampler2D uFrame;       // 액자 (가운데 투명)
uniform float uTurn;            // 0~1 책장 넘김 진행 (0이면 넘김 없음)
uniform float uReveal;          // 0~1 처음 물감이 번지며 그림책이 나타남
uniform float uFade;            // 1이면 다 보임, 0이면 검정
uniform vec4 uLight, uLightP;    // 따뜻함, 밤, 밝기, 별 (지금 쪽, 앞 쪽)
uniform vec3 uPaperC;           // 빈 종이 색 (sRGB)
uniform vec4 uWeather, uWeatherP; // 비, 안개, 반딧불이 (지금 쪽, 앞 쪽)
// 실루엣 동화
uniform sampler2D uCurS, uPrevS;  // 깊이 그림 (0 하늘·물, 1 가장 가까움)
uniform float uColA, uColP;       // 색이 든 정도 (지금 쪽, 앞 쪽)
uniform vec3 uBloom;              // 색이 번지는 시작점 (x, y 화면 0~1), 진행 0~1 (음수면 없음)
uniform vec4 uHand;               // 손 위치 (x, y), 색이 비치는 세기, 반지름
uniform sampler2D uHandTex;       // 손 그림자 (알파)
uniform float uHandK;             // 손 그림자 진하기
uniform vec3 uSkyT, uSkyM, uSkyB, uSkyTP, uSkyMP, uSkyBP;   // 실루엣 하늘 (위, 가운데, 아래)
uniform float uSkyTintK;
uniform vec4 uLamp;               // 등불: 손 자리 (x, y), 어둠 세기, 빛 반지름
uniform vec3 uF0, uF1, uF2;       // 찾은 것들의 빛 (x, y, 켜짐)
uniform vec3 uStar;               // 별 조각 (x, y 화면 0~1, 보임)          // 번지는 동안 색 그림 하늘에 남기는 하늘빛

out vec4 fragColor;
const vec2 BASE = vec2(1920., 1080.);
const vec4 INNER = vec4(64., 64., 1856., 928.);   // 그림 영역 (액자 안, 글 띠 위)

vec3 fbC(sampler2D t, vec2 uv) { return texture(t, uv).rgb; }

vec3 light(vec3 c, vec2 uv, vec2 p, vec4 L) {
  // 따뜻한 빛
  c = mix(c, c * vec3(1.06, 1.0, .88), L.x);
  // 밤: 푸르고 어둡게, 하늘에 흰 물감 점 별
  float night = L.y;
  float l = luma(c);
  vec3 nc = mix(vec3(l), c, .55) * vec3(.66, .74, .96) * .8;
  c = mix(c, nc, night);
  if (L.w > 0.) {
    vec2 g = floor(p / 26.);
    float h = hash12(g);
    vec2 o = (hash22(g) - .5) * 18.;
    float d = length(p - (g + .5) * 26. - o);
    float s = smoothstep(2.4 * (.5 + h), .3, d) * step(.965, h) * smoothstep(.55, .2, uv.y);
    s *= .7 + .3 * sin(uTime * (1. + h * 2.) + h * 40.);
    c = mix(c, vec3(.98, .96, .86), s * L.w);
  }
  return c * L.z;
}

// 날씨: 수채 빗줄기, 땅에 깔린 안개, 반딧불이
vec3 weather(vec3 c, vec2 uv, vec2 p, vec4 Wt) {
  float T = uTime;
  if (Wt.x > 0.) {
    c = mix(c, c * vec3(.86, .9, .97), .5 * Wt.x);
    vec2 q = vec2(p.x + p.y * .18, p.y);
    vec2 g = vec2(floor(q.x / 9.), floor((q.y - T * 900.) / 70.));
    float h = hash12(g);
    float fy = fract((q.y - T * 900.) / 70.), fx = fract(q.x / 9.);
    float streak = step(.93, h) * smoothstep(.0, .2, fy) * smoothstep(1., .55, fy) * smoothstep(.5, .1, abs(fx - .5));
    c = mix(c, vec3(.9, .93, .96), streak * .45 * Wt.x);
  }
  if (Wt.y > 0.) {
    float m = fbm(p / vec2(420., 140.) + vec2(T * .015, 0.), 4) * .5 + .5;
    float band = smoothstep(.42, .62, uv.y) * smoothstep(.95, .7, uv.y);
    c = mix(c, vec3(.96, .95, .9), m * band * .38 * Wt.y);
  }
  if (Wt.z > 0.) {
    float n = 14. * Wt.z;
    for (int i = 0; i < 28; i++) {
      if (float(i) >= n) break;
      float fi = float(i);
      vec2 base = vec2(hash12(vec2(fi, 1.3)), .35 + .5 * hash12(vec2(fi, 7.1))) * vec2(1920., 1080.);
      vec2 pos = base + vec2(sin(T * (.3 + .2 * hash12(vec2(fi, 3.))) + fi) * 70., sin(T * (.5 + .3 * hash12(vec2(fi, 5.))) + fi * 2.) * 40.);
      float d = length(p - pos);
      float blink = .5 + .5 * sin(T * (1.5 + hash12(vec2(fi, 9.))) + fi * 3.);
      c += vec3(1., .9, .45) * (exp(-d * d / 60.) * .9 + exp(-d * d / 900.) * .18) * blink;
    }
  }
  return c;
}

// 그림자 극: 하늘만 수채 색, 먼 것은 하늘빛 섞인 옅은 실루엣, 가까운 것은 검정 + 흰 레이스 결
vec3 silhouette(sampler2D tc, sampler2D ts, vec2 uv, vec2 p, vec3 st, vec3 sm, vec3 sb, vec4 L) {
  vec3 c = fbC(tc, uv);
  float d = texture(ts, uv).r;
  // 하늘: 세 색 수채 번짐 + 색 그림의 물감 결
  float y = uv.y + fbm(p / vec2(520., 300.) + 2.3, 4) * .12;
  vec3 sky = y < .5 ? mix(st, sm, smoothstep(0., .5, y)) : mix(sm, sb, smoothstep(.5, 1., y));
  float bl = fbm(p / 210. + 7.7, 5);
  sky *= .95 + .1 * (luma(c) - .55) + .05 * bl;
  sky = mix(sky, sky * vec3(.93, .9, .97), smoothstep(.1, .5, abs(bl)) * .5);   // 물감 고임
  // 밤 하늘의 별
  if (L.w > 0.) {
    vec2 g = floor(p / 26.);
    float h = hash12(g);
    float dd = length(p - (g + .5) * 26. - (hash22(g) - .5) * 18.);
    float s = smoothstep(2.4 * (.5 + h), .3, dd) * step(.965, h) * smoothstep(.55, .2, uv.y);
    sky = mix(sky, vec3(.98, .96, .86), s * L.w * (.7 + .3 * sin(uTime * (1. + h * 2.) + h * 40.)));
  }
  // 실루엣: 회색 선 없이 순수한 검정. 동물·앞풀(깊이 1)은 완전히 검게,
  // 땅 언덕만 하늘빛을 조금 섞어(먼 것일수록) 검은 동물이 땅에 묻히지 않고 또렷하게 서 보이게
  vec3 ink = vec3(.03, .025, .035);
  float k = d > .97 ? 0. : mix(.42, .17, smoothstep(.25, .95, d));
  vec3 sil = mix(ink, sky * vec3(.8, .76, .86), k);
  float a = smoothstep(.03, .12, d);
  return mix(sky, sil, a);
}

// 색이 든 정도: 바탕값 + 참여 컷에서 손 자리부터 번짐(먼 것 먼저) + 손 둘레에 잠깐 비침
float colorMask(vec2 uv, vec2 p, float base, vec3 bloom, float d, out float rim) {
  rim = 0.;
  if (base >= 1. && bloom.z < 0. && uHand.z <= .001) return 1.;   // 다 칠해진 쪽: 계산 없이
  float m = base;
  vec2 asp = vec2(1.78, 1.);
  float n = fbm(p / 230. + 3.1, 5) * .35 + fbm(p / 50., 3) * .06;
  if (bloom.z >= 0.) {
    float th = bloom.z * 2.6 - .35 - d * .55;            // 멀리 있는 것(d 작음)부터
    float r = length((uv - bloom.xy) * asp) + n;
    float b = smoothstep(th, th - .07, r);
    rim = max(rim, smoothstep(.05, 0., abs(r - th + .035)) * (1. - b) * step(.001, bloom.z) * step(bloom.z, .999));
    m = max(m, b);
  }
  if (uHand.z > 0.) {
    float r = length((uv - uHand.xy) * asp) + n * .45;
    float g = smoothstep(uHand.w, uHand.w * .6, r) * uHand.z;
    rim = max(rim, smoothstep(.025, 0., abs(r - uHand.w * .8)) * uHand.z * .6 * (1. - base));
    m = max(m, g);
  }
  return clamp(m, 0., 1.);
}

void main() {
  vec2 sp = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 p = sp / uRes * BASE;
  vec2 uv = p / BASE;
  float T = uTime;

  // 지금 쪽: 색 그림과 그림자 극을 색 마스크로 섞음
  float rim = 0.;
  bool full = uColA >= 1. && uBloom.z < 0. && uHand.z <= .001;   // 다 칠해진 쪽은 깊이 그림을 안 봄
  float dC = full ? 1. : texture(uCurS, uv).r;
  float mC = full ? 1. : colorMask(uv, p, uColA, uBloom, dC, rim);
  vec3 cur = light(fbC(uCur, uv), uv, p, uLight);
  // 번지는 동안 색 그림 하늘에 그 빛의 하늘색을 옅게 남김 (그림자 극 하늘과 이어지게)
  if (uSkyTintK > 0.) {
    float skyY = clamp(uv.y + fbm(p / vec2(520., 300.) + 2.3, 4) * .12, 0., 1.);
    vec3 skyC = skyY < .5 ? mix(uSkyT, uSkyM, skyY / .5) : mix(uSkyM, uSkyB, (skyY - .5) / .5);
    cur = mix(cur, cur * skyC * 1.12, (1. - smoothstep(.02, .1, dC)) * uSkyTintK);
  }
  if (mC < 1.) cur = mix(silhouette(uCur, uCurS, uv, p, uSkyT, uSkyM, uSkyB, uLight), cur, mC);
  cur = mix(cur, cur * vec3(.78, .74, .8), rim);       // 번지는 경계의 물감 고임
  cur = weather(cur, uv, p, uWeather);
  vec3 col = cur;

  // ---- 책장 넘기기: 앞 쪽이 오른쪽에서부터 들려 왼쪽으로 넘어감 ----
  if (uTurn > 0. && uTurn < 1.) {
    float t = uTurn * uTurn * (3. - 2. * uTurn);
    float slant = (uv.y - .5) * .12 * (1. - t);
    float edge = mix(1.08, -.25, t) + slant;     // 이 선 오른쪽은 새 쪽
    float x = uv.x - edge;
    float w = .07 + .1 * sin(t * 3.1416);          // 말려 올라간 종이 폭
    vec3 prev = light(fbC(uPrev, uv), uv, p, uLightP);
    if (uColP < 1.) prev = mix(silhouette(uPrev, uPrevS, uv, p, uSkyTP, uSkyMP, uSkyBP, uLightP), prev, uColP);
    prev = weather(prev, uv, p, uWeatherP);
    if (x < -w) {
      col = prev;                                  // 아직 안 넘어간 부분
    } else if (x < 0.) {
      // 말린 종이 뒷면: 앞 그림이 비쳐 보이는 크림색 종이
      float k = (x + w) / w;
      vec2 mu = vec2(edge - w - (x + w) * .6, uv.y);
      vec3 back = mix(uPaperC, fbC(uPrev, vec2(1. - mu.x, mu.y)), .12);
      col = back * (.82 + .25 * sin(k * 3.1416)) ;
    } else {
      // 넘어가는 종이가 새 쪽 위에 드리우는 그림자
      col = cur * (1. - .35 * exp(-x * 26.) * sin(t * 3.1416 + .3));
    }
  }

  // ---- 처음 나타날 때: 빈 종이에 물감이 번지듯 ----
  if (uReveal < 1.) {
    float n = fbm(p / 260. + 4.1, 5) * .5 + fbm(p / 60., 3) * .12;
    float d = length((uv - vec2(.42, .55)) * vec2(1.6, 1.)) * .9;
    float th = uReveal * 1.6 - .3;
    float m = smoothstep(th, th - .06, d + n * .5);
    float rim = smoothstep(.0, .04, abs(d + n * .5 - th + .03));
    vec3 paper = uPaperC * (1. + .02 * fbm(p / 3., 2));
    col = mix(paper, col * mix(.9, 1., rim), m);
  }

  // 별 조각: 빛을 받은 뒤에 얹어 밤에도 또렷하게. 둥근 빛무리 + 천천히 도는 네 갈래 빛살
  if (uStar.z > 0.) {
    vec2 q = (uv - uStar.xy) * vec2(1920., 1080.);
    float a = uTime * .25, c = cos(a), s = sin(a);
    vec2 r = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
    float tw = .8 + .2 * sin(uTime * 3.2);
    float d = length(q);
    float glow = exp(-d * d / 900.) + exp(-d * d / 9000.) * .35;
    float rays = (exp(-abs(r.y) * .45) * exp(-abs(r.x) / (70. * tw)) + exp(-abs(r.x) * .45) * exp(-abs(r.y) / (70. * tw))) * .9;
    vec2 r2 = vec2(r.x + r.y, r.y - r.x) * .7071;
    rays += (exp(-abs(r2.y) * .6) * exp(-abs(r2.x) / 28.) + exp(-abs(r2.x) * .6) * exp(-abs(r2.y) / 28.)) * .4;
    col += vec3(1., .94, .74) * (glow + rays) * tw * uStar.z;
  }

  // 등불 쪽: 어두운 밤, 손바닥 자리만 따뜻하게 밝음 (찾은 것은 계속 빛남)
  if (uLamp.z > 0.) {
    vec2 asp = vec2(1.78, 1.);
    float n = fbm(p / 80. + uTime * .4, 3) * .025;
    float m = smoothstep(uLamp.w, uLamp.w * .25, length((uv - uLamp.xy) * asp) + n);
    m = max(m, smoothstep(uLamp.w * .75, uLamp.w * .1, length((uv - uF0.xy) * asp)) * uF0.z);
    m = max(m, smoothstep(uLamp.w * .75, uLamp.w * .1, length((uv - uF1.xy) * asp)) * uF1.z);
    m = max(m, smoothstep(uLamp.w * .75, uLamp.w * .1, length((uv - uF2.xy) * asp)) * uF2.z);
    // 손 둘레에 은은한 등불빛 번짐 (가운데가 가장 따뜻하고 가장자리로 갈수록 주황에서 어둠으로)
    float halo = exp(-pow(length((uv - uLamp.xy) * asp) / (uLamp.w * 1.6), 2.)) * .5;
    vec3 dark = col * vec3(.1, .11, .2) + vec3(.12, .07, .02) * halo;
    vec3 lit = col * mix(vec3(1.05, .82, .55), vec3(1.15, 1.03, .85), m);
    col = mix(col, mix(dark, lit, m), uLamp.z);
  }

  // 액자 (그림 위, 넘김과 상관없이 고정)
  vec4 fr = texture(uFrame, uv);
  // 액자도 그림자 극에서는 흑백, 색이 번져 오면 (가장 늦게) 색을 얻음
  float rimF = 0.;
  float fk = full ? 1. : colorMask(uv, p, uColA, uBloom, 1., rimF);
  vec3 frc = mix(vec3(luma(fr.rgb)) * vec3(.97, .97, 1.), fr.rgb, fk);
  frc = mix(frc, frc * .8, rimF);
  col = mix(col, frc, fr.a);

  // 손 그림자: 영사기 앞에 손을 댄 것처럼 (부드럽게 번진 그림자)
  if (uHandK > 0.) {
    float h = 0.;
    for (int i = 0; i < 9; i++) {
      vec2 o = vec2(float(i % 3) - 1., float(i / 3) - 1.) * 1.6 / vec2(960., 540.);
      h += texture(uHandTex, uv + o).a;
    }
    col *= 1. - h / 9. * uHandK;
  }

  // 그레인 + 페이드
  col += grain(p, T) * .012;
  col *= uFade;
  fragColor = vec4(dither(col, sp), 1.);
}
