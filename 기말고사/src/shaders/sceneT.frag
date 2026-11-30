// 타이틀: 그림자 극 무대
// 뒤에서 빛이 비치는 종이 스크린 + 그 앞의 검은 오린 종이 실루엣 (거리마다 흐림과 진하기가 다름)
// 달은 스크린을 오려낸 구멍. 실루엣 가장자리로 빛이 살짝 새고, 앞 레이어는 뒤로 그림자를 떨군다.
uniform vec2 uRes;
uniform float uTime;
uniform sampler2D uL0, uL1, uL2, uL3, uL4;   // r 모양, g 조금 넓힌 모양, b 흐린 모양
uniform vec3 uGlow, uMid, uEdge;             // 스크린 빛: 가운데(등불), 중간, 가장자리 (linear)
uniform vec3 uInk;                           // 실루엣 먹색
uniform vec4 uLamp;                          // 등불 위치 x, y, 크기, 깜빡임
uniform vec4 uLight;                         // 0, 0, 흔들림 px, 그림자 세기
uniform float uOut;                          // 0 무대 ~ 1 종이만 (Begin 이후)
uniform float uShow;
uniform sampler2D uCold, uFiber;
uniform vec2 uColdS, uFiberS;

out vec4 fragColor;
const vec2 BASE = vec2(1920., 1080.);

vec2 sway(float i, float T) {
  return vec2(sin(T * (.5 + .13 * i) + i * 1.7), .4 * sin(T * (.37 + .09 * i) + i)) * uLight.z * (.3 + .25 * i) / BASE;
}

// 원판 흐림 (스크린에서 먼 실루엣)
float soft(sampler2D t, vec2 u, float r, vec2 sp) {
  if (r < .5) return texture(t, u).r;
  float s = texture(t, u).r, a0 = hash12(sp) * 6.283;
  for (int i = 0; i < 10; i++) {
    float fi = float(i), a = a0 + fi * 2.39996;
    s += texture(t, u + r * sqrt((fi + .5) / 10.) * vec2(cos(a), sin(a)) / BASE).r;
  }
  return s / 11.;
}

// 실루엣 한 겹: dist 0 스크린에 붙음(또렷한 먹) ~ 1 멀다(흐리고 옅음)
vec3 cutout(vec3 col, vec3 screen, sampler2D t, float i, float dist, vec2 uv, vec2 sp) {
  vec2 u = uv + sway(i, uTime);
  // 이 종이가 스크린에 드리우는 넓은 그림자 (조금 아래로)
  float sh = texture(t, u - vec2(.002, -.007)).b;
  col *= 1. - uLight.w * sh * (1. - .5 * dist);
  float a = soft(t, u, dist * 3.5, sp);
  vec3 tx = texture(t, u).rgb;
  float rim = max(tx.g - tx.r, 0.);                       // 가장자리 바깥 얇은 띠
  col += screen * rim * .3 * dist;                        // 가장자리로 새는 빛 (먼 종이만, 앞 종이는 순수한 검정)
  // 먼 종이만 빛에 섞여 옅고, 가까울수록 확실한 먹 (대비)
  vec3 ink = mix(uInk, screen * .5, pow(dist, 1.4) * .9);
  return mix(col, ink, a);
}

// 별: 어두운 하늘에만, 크기가 제각각인 찌그러진 물감 점이 천천히 반짝 (칸마다 하나 있을까 말까)
float stars(vec2 p, float T) {
  vec2 g = p / 38., id = floor(g), f = fract(g);
  float h = hash12(id + 7.3);
  if (h < .93) return 0.;
  vec2 c = vec2(hash12(id + 1.1), hash12(id + 2.7)) * .7 + .15;
  float big = pow(hash12(id + 3.9), 4.);
  float r = .035 + .09 * big;
  vec2 d = (f - c) * vec2(1., 1. + .5 * hash12(id + 4.4));
  d += .012 * vec2(sin(atan(d.y, d.x) * 3. + h * 20.), 0.);             // 둥글지 않게
  float tw = .5 + .5 * sin(T * (.5 + 1.3 * hash12(id + 5.2)) + h * 50.);
  float core = smoothstep(r, r * .35, length(d));
  float halo = exp(-dot(d, d) / (r * r * 9.)) * .25 * big;              // 큰 별만 둘레가 번짐
  return (core + halo) * (.45 + .55 * tw) * (.5 + .5 * big + .3);
}

void main() {
  vec2 sp = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 p = sp / uRes * BASE;
  vec2 uv = p / BASE;
  vec2 q = p / 1080.;
  float T = uTime;
  float hC = texR(uCold, p, uColdS, 1.);
  float hF = texR(uFiber, p, uFiberS, 1.);

  // ---- 뒤에서 비치는 종이 스크린 ----
  vec2 ld = (uv - uLamp.xy) * vec2(1.78, 1.);
  ld += .04 * vec2(fbm(q * 1.4 + 3., 3), fbm(q * 1.4 + 9., 3));
  float flick = 1. + uLamp.w * (sin(T * 1.7) * .6 + sin(T * 4.3) * .25) * .1;
  float L = exp(-dot(ld, ld) / uLamp.z) * flick;
  vec3 screen = mix(uEdge, uMid, smoothstep(.0, .35, L));
  screen = mix(screen, uGlow, smoothstep(.3, 1., L));
  // 빛이 비친 종이: 섬유와 결, 두께 얼룩이 보인다 (밝은 곳일수록)
  float paper = 1. + (hF - .5) * .28 + (hC - .5) * .1 + .08 * fbm(q * 2.2 + 5., 4);
  screen *= mix(1., paper, smoothstep(.0, .25, luma(screen)));
  vec3 col = screen;

  // 별: 등불 빛이 닿지 않는 어두운 위쪽 하늘에만
  float dark = 1. - smoothstep(.04, .3, L);
  col += vec3(1., .96, .86) * stars(p, T) * dark * smoothstep(.85, .25, uv.y) * .85;

  // 달 = 오려낸 구멍: 빛이 그대로 쏟아지고 둘레로 번진다 (넓고 옅은 달무리 한 겹 더)
  vec2 u0 = uv + sway(0., T);
  vec3 m0 = texture(uL0, u0).rgb;
  vec2 md = (uv - vec2(.76, .24)) * vec2(1.78, 1.);
  col += uGlow * m0.b * .55 + uGlow * exp(-dot(md, md) / .018) * .22 * (1. + .06 * sin(T * .8));
  col = mix(col, vec3(1.08, 1.04, .96), m0.r);

  col = cutout(col, screen, uL1, 1., .72, uv, sp);
  // 먼 숲과 가운데 언덕 사이에 낀 옅은 물안개 (등불 쪽이 더 밝음 → 깊이)
  float mist = smoothstep(.6, .74, uv.y) * smoothstep(.9, .76, uv.y) * (.55 + .45 * fbm(vec2(q.x * 1.6 - T * .015, q.y * 5.), 4));
  col = mix(col, screen * 1.05, mist * .35);
  col = cutout(col, screen, uL2, 2., .38, uv, sp);
  col = cutout(col, screen, uL3, 3., .0, uv, sp);
  col = cutout(col, screen, uL4, 4., .0, uv, sp);

  // 비네팅: 스크린 바깥은 어둠
  float v = length((uv - .5) * vec2(1., .85));
  col *= mix(1., .3, smoothstep(.45, .95, v));

  // Begin 이후: 무대가 종이로 녹아 A의 종이만 남는다
  if (uOut > 0.) {
    float n = fbm(q * 3. + 21., 5) * .5 + .5;
    float melt = smoothstep(n - .12, n + .12, uOut * 1.3 - .15);
    col = mix(col, vec3(luma(col)), smoothstep(0., .5, uOut));
    col = mix(col, vec3(aPaper(uv, q, hC, hF, 1.)), melt);
  }
  col *= uShow;

  vec3 s = toSrgb(col) + grain(sp, T) * 2.4 / 255.;
  fragColor = vec4(dither(s, sp), 1.);
}
