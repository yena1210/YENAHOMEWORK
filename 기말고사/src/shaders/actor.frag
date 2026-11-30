// 동물 한 마리: 종이 인형처럼 부위를 구부림 (머리 끄덕, 꼬리, 다리, 몸 물결, 날갯짓) + 물에 잠긴 부분
precision highp float;
in vec2 vTex;
out vec4 fragColor;
uniform sampler2D uImg;
uniform float uPad;      // 사각형이 그림보다 이만큼 큼 (구부려도 안 잘리게)
uniform vec4 uRig;       // 머리 x, 목 y, 꼬리 x, 꼬리 y (그림 0~1, 오른쪽을 봄)
uniform float uNod, uWag;            // 머리, 꼬리 회전 (rad)
uniform float uLegs, uLegPh;         // 다리 흔들림 세기, 위상
uniform float uWaveA, uWavePh;       // 몸 물결 (물고기)
uniform float uFlap;                 // 날개 폭 (1 = 활짝, 작을수록 접힘)
uniform float uWater;                // 이 아래(그림 v)는 물속. 음수면 없음
uniform float uTime, uAlpha;
uniform vec3 uWaterC;
uniform float uMono;                 // 1이면 깊이 그림용 (흰 모양만)
uniform float uInk;                  // 1이면 까만 그림자 (친구가 막 태어날 때)
uniform float uClip;                 // 0보다 크면 그림의 이 높이(v) 아래만 그림 (앞 풀숲 위에 발만 다시)
// 다리 관절 (src/legs.js): 상자 x0,x1,자를 y,발 y / 관절 x,y,각도,들림 / 역할(0,1 뒤 2,3 앞; 1,3은 먼 쪽)
uniform int uNLeg;
uniform vec4 uLB0, uLB1, uLB2, uLB3;
uniform vec4 uLP0, uLP1, uLP2, uLP3;
uniform vec4 uLR;
uniform float uAsp;                  // 그림 가로/세로 (돌릴 때 찌그러지지 않게)
uniform int uNWing;                  // 날개 관절: 어깨 x,y, 끝 방향 x,y / 각도(화면에서 + = 시계 방향)
uniform vec4 uW0, uW1;
uniform vec2 uWA;
uniform float uRim;                  // 콜라주: 가위로 오린 흰 종이 테두리 세기 (0이면 없음)
uniform vec2 uRimR;                  // 테두리 두께 (그림 좌표 x, y)
uniform vec2 uShOff;                 // 종이 그림자 어긋남 (그림 좌표)

float hsh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) {                   // 값 노이즈 (오린 가장자리를 고르지 않게)
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hsh(i), hsh(i + vec2(1, 0)), f.x), mix(hsh(i + vec2(0, 1)), hsh(i + vec2(1, 1)), f.x), f.y);
}
float al(vec2 p) { return (p.x < 0. || p.x > 1. || p.y < 0. || p.y > 1.) ? 0. : texture(uImg, p).a; }

vec2 rot(vec2 p, vec2 c, float a) {
  p -= c;
  float s = sin(a), k = cos(a);
  return c + vec2(k * p.x - s * p.y, s * p.x + k * p.y);
}

// 가로세로 비를 맞춰 돌림
vec2 rotA(vec2 p, vec2 c, float a) {
  p -= c; p.x *= uAsp;
  float s = sin(a), k = cos(a);
  p = vec2(k * p.x - s * p.y, s * p.x + k * p.y);
  p.x /= uAsp;
  return c + p;
}
// 날개: 어깨에서 멀수록 더 돌아감 (몸과 이어지게)
vec2 wing(vec2 q, vec4 w, float a) {
  vec2 d = normalize(vec2(w.z * uAsp, w.w));
  vec2 v = q - w.xy; v.x *= uAsp;
  float t = dot(v, d);
  float k = smoothstep(-.02, .14, t);
  return rotA(q, w.xy, -a * k);
}

// 한 다리를 관절에서 돌려 그림 (자르는 선 근처는 살짝만 → 몸과 이어짐)
vec4 leg(vec2 q, vec4 b, vec4 p) {
  float w = smoothstep(b.z - .03, b.z + .12, q.y);
  vec2 r = rotA(q, p.xy, -p.z * w);
  r.y = b.z + (r.y - b.z) * (1. + p.w * w);
  if (r.x < b.x || r.x > b.y || r.y < b.z - .03 || r.y > b.w + .03) return vec4(0.);
  vec4 c = texture(uImg, r);
  return vec4(c.rgb * c.a, c.a);
}
bool inBox(vec2 q, vec4 b) { return q.x > b.x && q.x < b.y && q.y > b.z + .06 && q.y < b.w + .05; }   // 관절 바로 아래는 몸을 남겨 틈이 안 보이게
vec4 over(vec4 top, vec4 bot) { return top + bot * (1. - top.a); }

void main() {
  vec2 q = (vTex - .5) * (1. + 2. * uPad) + .5;
  float clipK = uClip > 0. ? smoothstep(uClip, uClip + .06, q.y) : 1.;
  q.x = .5 + (q.x - .5) / max(uFlap, .06);
  float wh = smoothstep(uRig.x - .14, uRig.x + .06, q.x);
  q = mix(q, rot(q, uRig.xy, uNod), wh);
  float wt = smoothstep(uRig.z + .12, uRig.z - .08, q.x);
  q = mix(q, rot(q, uRig.zw, uWag), wt);
  if (uNWing > 0) {
    vec2 v0 = q - uW0.xy, v1 = q - uW1.xy;
    if (dot(v0, uW0.zw) > -.02) q = wing(q, uW0, uWA.x);
    else if (dot(v1, uW1.zw) > -.02) q = wing(q, uW1, uWA.y);
  }
  if (uNLeg == 0) {
    float wl = smoothstep(.6, .95, q.y);
    q.x += wl * uLegs * sin(uLegPh + step(.5, q.x) * 3.1416) * (q.y - .6);
  }
  q.y += uWaveA * sin(q.x * 7. - uWavePh) * (1. - q.x);

  bool under = uWater >= 0. && vTex.y > uWater;
  if (under) q.x += sin(vTex.y * 90. + uTime * 3.) * .004;
  vec4 c = texture(uImg, q);
  if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) c = vec4(0.);
  if (uNLeg > 0) {
    // 다리 자리는 비우고, 먼 쪽 다리는 몸 뒤에, 앞쪽 다리는 몸 앞에
    c = vec4(c.rgb * c.a, c.a);
    if (inBox(q, uLB0) || (uNLeg > 1 && inBox(q, uLB1)) || (uNLeg > 2 && inBox(q, uLB2)) || (uNLeg > 3 && inBox(q, uLB3))) c = vec4(0.);
    vec4 l0 = leg(q, uLB0, uLP0);
    vec4 l1 = uNLeg > 1 ? leg(q, uLB1, uLP1) : vec4(0.);
    vec4 l2 = uNLeg > 2 ? leg(q, uLB2, uLP2) : vec4(0.);
    vec4 l3 = uNLeg > 3 ? leg(q, uLB3, uLP3) : vec4(0.);
    vec4 back = vec4(0.), front = vec4(0.);
    if (uLR.x > .5) back = over(back, l0); else front = over(front, l0);
    if (uLR.y > .5) back = over(back, l1); else front = over(front, l1);
    if (uLR.z > .5) back = over(back, l2); else front = over(front, l2);
    if (uLR.w > .5) back = over(back, l3); else front = over(front, l3);
    c = over(front, over(c, back));
    c.rgb /= max(c.a, 1e-4);
  }
  // 콜라주: 동물을 흰 종이째 가위로 오려 붙인 것처럼 (테두리 + 아래로 떨어지는 옅은 그림자)
  if (uRim > 0.) {
    float m = 0., sh = 0.;
    for (int i = 0; i < 16; i++) {
      float an = float(i) * .3927;
      vec2 o = vec2(cos(an), sin(an)) * uRimR;
      m += al(q + o) + al(q + o * .55);                       // 평균: 털 부스러기 같은 작은 점에는 테두리가 안 생김
      sh += al(q - uShOff + o * .8);
    }
    sh /= 16.; m /= 32.;
    float cut = .1 + .14 * vn(q * 38.);                       // 가위질이 고르지 않게 두께가 들쭉날쭉
    float rim = smoothstep(cut - .05, cut + .05, m) * uRim;
    vec3 paper = vec3(.975, .955, .915) * (.96 + .04 * vn(q * 160.));
    float a0 = c.a;
    c.rgb = mix(paper, c.rgb, a0);
    c.a = max(a0, rim);
    float s0 = sh * .32 * uRim * (1. - c.a);                 // 종이 그림자 (오른쪽 아래로)
    c.rgb = (c.rgb * c.a + vec3(.16, .13, .1) * s0) / max(c.a + s0, 1e-4);
    c.a = c.a + s0;
  }
  if (under) {
    float deep = smoothstep(uWater, uWater + .14, vTex.y);
    c.rgb = mix(c.rgb, uWaterC, .5 + .3 * deep);
    c.a *= mix(.5, 0., deep);
  }
  c.rgb = mix(c.rgb, vec3(.04, .035, .045), uInk);
  float a = c.a * uAlpha * clipK;
  if (uMono > .5) c.rgb = vec3(1.);
  fragColor = vec4(c.rgb * a, a);   // p5는 미리 곱한 알파로 합성
}
