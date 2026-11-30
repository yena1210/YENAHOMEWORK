import { config } from './config.js';
// 동물마다 다른 움직임. 한 쪽(컷)의 연출(beat)에 따라 어디서 어디로 어떻게 가는지 + 제자리에서 하는 작은 행동.
// 반환: 화면 위치·회전·크기 + 부위(머리·꼬리·다리·날개·물결) + 효과(먼지·물결·반짝이)
import { rand } from './story.js';
import { LEGS } from './legs.js';

export const G = 882;                 // 땅
export const WATER = { pond: { y: 772, x0: 300, x1: 1600 }, pond_b: { y: 712, x0: 300, x1: 1600 },
  sea: { y: 640, x0: 120, x1: 1800 }, sea_b: { y: 585, x0: 120, x1: 1800 } };

// 움직임 종류
export const KIND = {
  rabbit: 'hop', frog: 'hop', squirrel: 'hop', sparrow: 'hopbird', owl: 'hopbird',
  fox: 'walk', cat: 'walk', dog: 'walk', horse: 'walk', deer: 'walk', elephant: 'walk', wolf: 'walk',
  hedgehog: 'scurry', ladybug: 'scurry', beetle: 'scurry',
  goose: 'waddle', duck: 'waddle', swan: 'glide', penguin: 'waddle', bear: 'walk', sheep: 'walk', raccoon: 'walk',
  seagull: 'soar', eagle: 'soar', butterfly: 'flutter', bee: 'buzz', dragonfly: 'dart',
  fish: 'swim', dolphin: 'leap', turtle: 'crawl', snail: 'slide', crab: 'side',
};
// 부위 위치 (그림 0~1, 오른쪽을 봄): 머리 x, 목 y, 꼬리 x, 꼬리 y
const RIG = {
  rabbit: [.66, .5, .14, .7], fox: [.74, .35, .2, .55], cat: [.84, .4, .22, .35], dog: [.8, .28, .12, .35],
  horse: [.78, .3, .1, .4], deer: [.72, .35, .15, .45], elephant: [.72, .3, .1, .25], wolf: [.78, .25, .14, .4],
  squirrel: [.7, .3, .2, .5], hedgehog: [.84, .5, .06, .45], owl: [.5, .3, .5, .95], sparrow: [.75, .35, .15, .6],
  goose: [.75, .3, .15, .55], duck: [.72, .32, .06, .33], swan: [.25, .2, .9, .6], frog: [.75, .4, .15, .6],
  fish: [.85, .5, .18, .5], turtle: [.85, .55, .1, .6], snail: [.85, .6, .1, .5], crab: [.7, .4, .3, .4],
  beetle: [.82, .35, -1, .5],   // 사슴벌레 옆모습 (꼬리 없음)
  bear: [.76, .3, .08, .3], penguin: [.6, .18, .3, .9], sheep: [.8, .25, .1, .35], raccoon: [.78, .35, .12, .6],   // 위에서 본 모습을 눕힘: 꼬리 없음
  default: [.72, .35, .2, .55],
};
export const rigOf = (id) => RIG[id] || RIG.default;
export const flying = (k) => ['soar', 'flutter', 'buzz', 'dart'].includes(k);
export const swimming = (k) => ['swim', 'leap', 'glide'].includes(k);

const sm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;

// 한 쪽의 연출: 주인공(h)과 친구(f)가 어디서 어디로
export const BEATS = {
  enter:    { h: [-.12, .36], f: null },
  roam:     { h: [.18, .62], f: null },
  notice:   { h: [.34, .34], f: [1.12, .68] },
  ready:    { h: [.38, .38], f: [.68, .68] },
  together: { h: [.32, .43], f: [.72, .68], happy: true },
  sleep:    { h: [.44, .44], f: [.6, .6], sleep: true },
  // 이야기 확장용
  seek:     { h: [.12, .8], f: null },
  meet:     { h: [.2, .42], f: [1.1, .62] },
  follow:   { h: [.1, .6], f: [-.05, .4] },
  away:     { h: [.4, 1.2], f: null },
  wait:     { h: [.5, .5], f: null },
  look:     { h: [.4, .4], f: [.68, .68], up: true },
};

// 이동: 종류마다 속도와 걸음
const SPEED = { hop: 0, hopbird: 0, walk: 170, scurry: 150, waddle: 90, glide: 70, soar: 230, flutter: 120, buzz: 140, dart: 0,
  swim: 120, leap: 140, crawl: 40, slide: 28, side: 0 };

function travel(k, x0, x1, t, size, r0) {
  const dx = x1 - x0, dist = Math.abs(dx), dir = Math.sign(dx) || 1;
  const o = { x: x1, moving: false, air: 0, landAge: 9, phase: 0 };
  if (dist < 1) return o;
  if (k === 'hop' || k === 'hopbird') {
    const H = config.story.hop;   // 폴짝폴짝: 한 번 뛰는 거리·공중 시간·내려앉아 쉬는 시간
    const L = k === 'hop' ? size * H.dist : size * .16, du = k === 'hop' ? H.air : .22, pa = k === 'hop' ? H.rest : .28;
    const n = Math.ceil(dist / L), step = dist / n, per = du + pa, i = Math.floor(t / per);
    if (i >= n) { o.landAge = t - (n * per - pa); return o; }
    const k2 = t - i * per;
    if (k2 < du) { o.x = x0 + dir * (i + k2 / du) * step; o.air = Math.sin(Math.PI * k2 / du); o.u = k2 / du; o.moving = true; }
    else { o.x = x0 + dir * (i + 1) * step; o.landAge = k2 - du; }
    o.hopH = k === 'hop' ? size * config.story.hop.height : size * .1;
    return o;
  }
  if (k === 'side') {    // 꽃게: 빠르게 옆걸음 — 멈춤 — 옆걸음
    const burst = .6, rest = .5, v = 260;
    const per = burst + rest, total = dist / (v * burst) * per;
    if (t >= total) return o;
    const i = Math.floor(t / per), k2 = t - i * per;
    const done = i * v * burst + Math.min(k2, burst) * v;
    o.x = x0 + dir * Math.min(dist, done); o.moving = k2 < burst; o.phase = t * 18;
    return o;
  }
  if (k === 'dart') {    // 잠자리: 휙 — 멈춤
    const seg = 3, per = 1.1, segT = .25;
    const i = Math.floor(t / per);
    if (i >= seg) return o;
    const k2 = t - i * per, f = Math.min(1, k2 / segT);
    o.x = x0 + dx * ((i + sm(f)) / seg); o.moving = f < 1; o.dartY = (rand(r0 + i)() - .5) * 120 * (1 - (i + f) / seg);
    return o;
  }
  const v = SPEED[k] || 120, dur = Math.min(dist / v, k === 'slide' || k === 'crawl' ? 5 : 6);   // 느린 동물도 몇 초 안에 도착
  const f = Math.min(1, t / dur);
  o.x = x0 + dx * (k === 'slide' || k === 'crawl' ? f : sm(f) * .3 + f * .7);
  o.go = Math.abs(o.x - x0);                 // 지금까지 걸은 거리 (발이 미끄러지지 않게 걸음을 여기에 맞춤)
  o.env = sm(Math.min(t, dur - t) / .3);     // 출발·멈춤에서 걸음이 부드럽게 커졌다 작아짐
  o.moving = f < 1;
  o.phase = (dist * f) / (size * .16) * Math.PI;
  return o;
}

// 한 동물의 이 순간 모습
// a: { id, size, beat, who:'h'|'f', world, seed, otherX, jumpAge, t }
// ---- 걸음 (보행 연구: Hildebrand의 네발 보행, Muybridge 연속 사진) ----
// 걷기 = 옆 순서 걸음: 왼뒤 → 왼앞 → 오른뒤 → 오른앞 (1/4 주기씩), 한 발이 땅에 있는 시간 ~62%
// 종종걸음(작은 동물) = 대각선 짝이 함께 (트롯), 50%. 코끼리는 70%로 늘 세 발이 땅에.
// 땅에 있는 동안 발은 제자리 → 다리 각도가 걸은 거리만큼 정확히 돌아감 (미끄러짐 없음)
const GAIT = {
  walk: { duty: .62, A: .3, off: [0, .5, .25, .75] },
  scurry: { duty: .5, A: .36, off: [0, .5, .5, 0] },
  waddle: { duty: .6, A: .32, off: [0, .5, 0, .5] },
  crawl: { duty: .75, A: .22, off: [0, .5, .25, .75] },          // 거북이: 느리게, 늘 세 발이 땅에
};
const frac = (x) => x - Math.floor(x);
function gait(id, k, tr, Hh) {
  const legs = LEGS[id];
  if (!legs) return null;
  const g = GAIT[k];
  const out = { ang: [0, 0, 0, 0], lift: [0, 0, 0, 0], ph: 0, env: 0 };
  if (!g || !tr.moving) return out;
  const L = Math.max(20, (legs[0][5] - legs[0][3]) * Hh);     // 다리 길이(화면)
  const A = g.A * (id === 'elephant' ? .7 : 1);
  const duty = id === 'elephant' ? .7 : g.duty;
  const stride = 2 * L * Math.sin(A) / duty;                    // 한 주기에 나아가는 거리
  const ph = (tr.go || 0) / stride, env = tr.env == null ? 1 : tr.env;
  legs.forEach((l, i) => {
    const u = frac(ph - g.off[l[6]]);
    if (u < duty) out.ang[i] = A * (2 * u / duty - 1);          // 땅: 앞 → 뒤로 고르게
    else {
      const s = (u - duty) / (1 - duty);
      out.ang[i] = A * (1 - 2 * sm(s));                          // 공중: 빠르게 앞으로
      out.lift[i] = .22 * Math.sin(Math.PI * s);                 // 발을 들어 올림
    }
    out.ang[i] *= env; out.lift[i] *= env;
  });
  out.ph = ph; out.env = env;
  return out;
}
// 큰 새의 날갯짓: 내리칠 때가 올릴 때보다 빠름(약 45%), 내리칠 때 몸이 살짝 뜸.
// 갈매기는 자주(약 3번/초) 오래, 독수리는 몇 번 치고 길게 활공. 활공할 땐 날개를 살짝 위로(V자).
function flight(id, T, moving) {
  const eagle = id === 'eagle';
  const hz = eagle ? 2.2 : 2.8, on = eagle ? 1.4 : 2.2, off = eagle ? 3.2 : 1.8;
  const per = on + off, c = T % per;
  const A = eagle ? .3 : .38;
  let f = .07, lift = 0;
  if (c < on && (moving || c < on * .6)) {
    const u = (c * hz) % 1;
    if (u < .45) { f = A - 2 * A * sm(u / .45); lift = -Math.sin(Math.PI * u / .45) * 10; }
    else f = -A + 2 * A * sm((u - .45) / .55);
    const e = sm(c / .25) * sm((on - c) / .25);                       // 날갯짓 시작·끝은 부드럽게
    f = .07 + (f - .07) * e; lift *= e;
  }
  return { wing: [f, -f], lift };
}

// 깡충 (토끼·다람쥐 반 바운드): 뒷발로 밀고 → 코가 들림 → 앞발을 뻗어 먼저 닿고 → 뒷발이 따라옴
function hopLegs(id, tr) {
  const legs = LEGS[id];
  if (!legs) return null;
  const out = { ang: [0, 0, 0, 0], lift: [0, 0, 0, 0] };
  const u = tr.u, land = tr.landAge;
  legs.forEach((l, i) => {
    const hind = l[6] < 2;
    let a = 0;
    if (u != null && tr.air > 0) {
      if (hind) a = u < .3 ? .7 * Math.sin(u / .3 * Math.PI / 2) : .7 - 1.2 * sm((u - .3) / .6);
      else a = u < .4 ? .35 * sm(u / .4) : .35 - .95 * sm((u - .4) / .5);
    } else if (land < .18) a = (hind ? -.5 : -.6) * (1 - land / .18);
    out.ang[i] = a;
  });
  return out;
}

export function pose(a) {
  const P = pose0(a);
  if (/^moon/.test(a.world || '') && !flying(P.kind) && P.y < G) P.y = G - (G - P.y) * 1.9;   // 달에서는 두 배쯤 높이
  return P;
}

function pose0(a) {
  const k = KIND[a.id] || 'walk';
  const beat = BEATS[a.beat] || BEATS.enter;
  const spec = beat[a.who];
  // 달나라: 몸이 가벼워 느리고 높이 뜀 (낮은 중력)
  const moon = /^moon/.test(a.world || '');
  const W = 1920, t = a.t * (moon ? .78 : 1), S = a.size, Hh = a.h || S;
  const r = rand((a.seed >>> 0) + (a.who === 'f' ? 77 : 0) + a.beat.length * 13);
  const water = WATER[a.world];
  const P = { x: 0, y: G, rot: 0, sx: 1, sy: 1, flip: false, nod: 0, wag: 0, legs: 0, legPh: 0, waveA: 0, wavePh: 0, flap: 1,
    water: -1, waterY: null, alpha: 1, shadow: 1, fx: [], kind: k, legA: [0, 0, 0, 0], legL: [0, 0, 0, 0] };
  if (!spec) { P.alpha = 0; return P; }

  // 물에 사는 동물은 물 위(물가)에서, 아니면 땅
  let x0 = spec[0] * W, x1 = spec[1] * W;
  // 장소가 바뀐 쪽: 주인공이 화면 끝에서 걸어 들어옴
  if (a.arrive && a.who === 'h' && !flying(k)) x0 = -.12 * W;
  if (a.arrive && a.who === 'h' && flying(k)) x0 = -.15 * W;
  // 성격: 다정하면 친구 쪽으로 더 다가가고, 수줍으면 조금 떨어져 있음
  const tr8 = a.traits || { active: .5, brave: .5, silly: .5, kind: .5, shy: .5 };
  if (a.who === 'h' && beat.f) x1 += (tr8.kind - .5) * 120 - (tr8.shy - .5) * 120;
  if (swimming(k) && water) {
    const cl = (x) => Math.min(water.x1, Math.max(water.x0, x));
    if (x0 > 0 && x0 < W) x0 = cl(x0);
    x1 = cl(x1);
  }
  const pace = .75 + tr8.active * .6;           // 활발할수록 빠르게
  const tr = travel(k, x0, x1, t * (a.who === 'h' ? pace : 1), S * (a.who === 'h' ? .8 + tr8.active * .4 : 1), a.seed);
  P.x = tr.x;
  const dir = Math.sign(x1 - x0);
  // 바라보는 방향: 움직이면 그쪽, 서 있으면 상대 쪽
  P.flip = tr.moving ? dir < 0 : (a.otherX != null ? a.otherX < P.x : a.who === 'f');

  const idle = !tr.moving;
  const sleep = beat.sleep;
  const happy = beat.happy && idle;
  const T = t;

  // ---- 종류별 ----
  if (k === 'hop' || k === 'hopbird') {
    P.y = G - tr.air * (tr.hopH || 0);
    const hl = hopLegs(a.id, tr);
    if (tr.air > 0) {
      P.sx = 1 + tr.air * .07; P.sy = 1 - tr.air * .03;          // 공중에서 몸이 길게 펴짐
      if (tr.u != null) P.rot = (P.flip ? 1 : -1) * config.story.hop.tilt * Math.cos(Math.PI * tr.u);   // 뛸 때 코가 들리고, 내릴 때 숙임 (살짝만)
      if (hl) P.legA = hl.ang; else P.legs = .35;
      P.nod = tr.u != null ? -.08 * Math.cos(Math.PI * tr.u) : 0;
    } else if (hl) P.legA = hl.ang;
    if (tr.landAge < .12) { P.sy = .9; P.sx = 1.06; }
    if (tr.landAge < .6) P.fx.push({ type: 'dust', age: tr.landAge, x: P.x, y: G });
  } else if (k === 'walk' || k === 'scurry' || k === 'waddle') {
    const gt = gait(a.id, k, tr, Hh);
    if (gt) {
      P.legA = gt.ang; P.legL = gt.lift;
      if (tr.moving) {
        const w = 2 * Math.PI * gt.ph, e = gt.env;
        P.y = G - Hh * (k === 'waddle' ? .008 : .014) * (.5 + .5 * Math.cos(2 * w)) * e;   // 한 주기에 두 번 오르내림
        P.nod = (Math.sin(w - Math.PI / 2) * .035 + Math.sin(2 * w) * .015) * e;          // 고개는 앞다리와 함께
        P.rot = Math.sin(2 * w + .6) * .012 * e * (P.flip ? -1 : 1);
        P.wag = Math.sin(w - 1.2) * .1 * e;                                                // 꼬리는 한 박자 늦게
        if (k === 'waddle') P.rot = Math.sin(w) * .08 * e;
      }
    } else if (tr.moving) {
      const ph = tr.phase * (k === 'scurry' ? 1.8 : 1);
      P.y = G - Math.abs(Math.sin(ph)) * (k === 'waddle' ? 3 : 6);
      P.legs = k === 'scurry' ? .5 : .32; P.legPh = ph;
      P.nod = Math.sin(ph * 2) * .025;
      if (k === 'waddle') P.rot = Math.sin(ph) * .07;
      P.wag = Math.sin(ph) * .08;
    }
  } else if (k === 'crawl' || k === 'slide') {
    if (tr.moving) {
      if (k === 'slide') { P.sx = 1 + Math.sin(T * 2.2) * .05; P.nod = Math.sin(T * 2.2) * .05; }
      else {
        const gt = gait(a.id, k, tr, Hh);
        if (gt) { P.legA = gt.ang; P.legL = gt.lift; P.nod = Math.sin(2 * Math.PI * gt.ph) * .04; }
        else { P.legs = .18; P.legPh = T * 4; P.nod = Math.sin(T * 2) * .05; }
      }
    }
  } else if (k === 'side') {
    P.legs = tr.moving ? .45 : 0; P.legPh = tr.phase; P.flip = false;
    P.y = G - (tr.moving ? Math.abs(Math.sin(tr.phase)) * 4 : 0);
  } else if (k === 'flutter') {          // 나비: 느긋하게 떠돌며 팔랑 (위에서 본 모습이라 뒤집지 않음)
    const ay = G - 300, ph = T * .32 + (a.who === 'f' ? 2.1 : 0);
    const vx = Math.cos(ph) * 1, vy = Math.cos(ph * 2.3) * 2.3 * .5;
    P.x += Math.sin(ph) * 260 + Math.sin(T * 1.6) * 18;
    P.y = ay + Math.sin(ph * 2.3) * 55 + Math.sin(T * 3.4) * 10;
    const beat = .5 + .5 * Math.cos(T * 8.5);
    P.flap = .58 + .42 * beat * beat;      // 날개를 활짝 ↔ 반쯤 (아코디언처럼 접히지 않게)
    P.y -= beat * 6;                       // 날갯짓할 때 살짝 떠오름
    P.rot = Math.max(-.35, Math.min(.35, vx * .22 + vy * .05));
    P.flip = false;
    P.shadow = .4;
  } else if (k === 'buzz') {             // 벌: 빠른 지그재그, 잠깐 멈춰 떠 있음
    const ay = G - 260;
    const zig = Math.sin(T * 6) * 40 * (tr.moving ? 1 : .4);
    P.x += zig + Math.sin(T * 1.1) * 60;
    P.y = ay + Math.sin(T * 9) * 6 + Math.sin(T * 1.7) * 50;
    P.sy = 1 + Math.sin(T * 40) * .02;
    P.rot = Math.cos(T * 6) * .12;
    P.flip = 240 * Math.cos(T * 6) * (tr.moving ? 1 : .4) + 66 * Math.cos(T * 1.1) < 0;
    P.shadow = .35;
  } else if (k === 'dart') {
    const ay = G - 280 + (tr.dartY || 0);
    P.y = ay + Math.sin(T * 11) * 4;
    P.x += Math.sin(T * 13) * 3;
    P.sy = 1 + Math.sin(T * 50) * .03;
    P.shadow = .3;
  } else if (k === 'soar') {             // 갈매기·독수리: 날갯짓 몇 번 → 미끄러지듯 활공 (큰 새의 날기)
    const seed = a.who === 'f' ? 1.9 : 0, ay = G - 430;
    const fl = flight(a.id, T + seed, tr.moving);
    P.x = tr.x + Math.sin(T * .3 + seed) * (idle ? 80 : 20);      // 도착하면 바람을 타며 제자리에서 천천히 떠돎
    P.y = ay + Math.sin(T * .45 + seed) * 30 + fl.lift;
    P.flip = (tr.moving ? dir < 0 : a.who === 'f');                 // 날면서 홱 돌아서지 않음
    P.rot = Math.cos(T * .45 + seed) * .06 * (P.flip ? -1 : 1);    // 오르내림에 따라 살짝 기움
    P.wing = fl.wing;
    P.shadow = .25;
  } else if (k === 'swim' && water) {    // 물고기: 물결처럼 헤엄, 몸 아래는 물속
    P.y = water.y + Hh * .4 + Math.sin(T * 1.4) * 8;
    P.waveA = .05; P.wavePh = T * 8;
    P.rot = Math.cos(T * 1.4) * .05;
    P.waterY = water.y;
    P.shadow = 0;
    P.fx.push({ type: 'ring', age: (T % 1.8), x: P.x, y: water.y });
    // 가끔 물 위로 톡 튀어 오름
    const per = 4.2, j = (T + a.seed % 3) % per;
    if (j < .9) { const s = Math.sin(Math.PI * j / .9); P.y -= s * (Hh * .4 + 110); P.rot -= Math.cos(Math.PI * j / .9) * .5;
      if (j > .8) P.fx.push({ type: 'splash', age: j - .8, x: P.x, y: water.y }); }
  } else if (k === 'leap' && water) {    // 돌고래: 물속을 가다 크게 뛰어오름
    const per = 3.6, j = T % per, up = 1.5;
    P.waterY = water.y;
    if (j < up) {
      const s = Math.sin(Math.PI * j / up);
      P.y = water.y + Hh * 1.05 - s * (Hh * 1.05 + 150);
      P.rot = (j / up - .5) * 1.1;
      if (j < .25) P.fx.push({ type: 'splash', age: j, x: P.x, y: water.y });
      if (j > up - .25) P.fx.push({ type: 'splash', age: j - up + .25, x: P.x + 60, y: water.y });
    } else {
      P.y = water.y + Hh * 1.05;
      P.fx.push({ type: 'ring', age: j - up, x: P.x, y: water.y });
    }
    P.shadow = 0;
  } else if (k === 'glide' && water) {   // 백조: 물 위를 미끄러지듯
    P.y = water.y + Hh * .16 + Math.sin(T * 1.2) * 3;
    P.waterY = water.y;
    P.nod = Math.sin(T * .8) * .04;
    P.shadow = 0;
    if (tr.moving) P.fx.push({ type: 'wake', age: T % 1.2, x: P.x + (P.flip ? 1 : -1) * S * .4, y: water.y + 6 });
  } else if (swimming(k)) {              // 물이 없는 세계: 땅에서 살짝
    P.y = G;
  }

  // ---- 서 있을 때의 작은 행동 (동물마다 시드로 다르게) ----
  if (idle && !sleep && !flying(k) && !swimming(k)) {
    P.sy *= 1 + Math.sin(T * 2.4 + r() * 6) * .012;
    const per = (1.8 + r() * 1.6) * (a.who === 'h' ? 1.4 - tr8.active * .7 : 1), i = Math.floor((T + r() * per) / per), ph = ((T + r() * per) % per) / per;
    const pick = rand(a.seed + i * 31)();
    const bump = Math.sin(Math.PI * Math.min(1, ph / .45));
    if (ph < .45) {
      if (pick < .3) P.nod += bump * .14;                       // 고개 끄덕 / 킁킁
      else if (pick < .55) P.wag += bump * Math.sin(ph * 40) * .25;  // 꼬리·엉덩이 흔들
      else if (pick < .75 && (k === 'hop' || k === 'hopbird')) { P.y -= bump * S * .06; }   // 제자리 깡충
      else if (pick < .9) P.nod -= bump * .1;                   // 고개 들어 주위 보기
      else if (a.who === 'h' && tr8.silly > .6) { P.rot += Math.sin(ph / .45 * Math.PI * 2) * .12; P.y -= bump * 10; }   // 엉뚱: 몸을 흔들흔들
    }
    if (a.who === 'h' && tr8.shy > .65 && a.beat !== 'together') { P.sy *= .97; P.nod += .06; }   // 수줍음: 살짝 움츠림
  }

  // ---- 연출별 ----
  if (happy) {
    const j = (T * 1.6 + (a.who === 'f' ? .5 : 0)) % 1;
    if (!flying(k) && !swimming(k)) { P.y -= Math.sin(Math.PI * j) * S * .12; if (j < .1) { P.sy *= .92; } }
    if (j > .95) P.fx.push({ type: 'sparkle', age: 0, x: P.x, y: P.y - S * .6 });
    P.fx.push({ type: 'sparkle', age: (T % 1.4), x: P.x + Math.sin(T * 3) * S * .3, y: P.y - S * .7 });
  }
  if (beat.up && idle) P.nod -= .16;                // 함께 하늘을 올려다봄
  if (sleep) {
    if (flying(k)) { P.y = G - 170 + Math.sin(T * .6) * 10; P.flap = k === 'flutter' ? .9 : 1; P.rot = Math.sin(T * .5) * .04; P.x = lerp(P.x, x1, 1); P.sy = 1; P.sx = Math.abs(P.sx) || 1; P.shadow = .3; }
    if (!swimming(k) && !flying(k)) { P.sy *= .9 + Math.sin(T * .9) * .015; P.sx *= 1.04; P.nod = .18; P.y += 4; }
    P.wag = 0; P.legs = 0;
  }
  // 참여 컷: 웅크렸다가, 손을 들면 크게 점프
  if (a.beat === 'ready' && a.who === 'h') {
    const j = a.jumpAge;
    if (j >= 0 && j < 1.1) {
      const s = Math.sin(Math.PI * j / 1.1);
      if (swimming(k) && water) { P.y -= s * (Hh + 220); P.rot = (j / 1.1 - .5) * 1.2; }
      else if (flying(k)) { P.y -= s * 200; P.rot += j * 6.28 / 1.1 * (P.flip ? -1 : 1); }
      else { P.y -= s * S * .55; P.rot = (P.flip ? 1 : -1) * s * .12; if (j < .1 || j > 1) { P.sy *= .88; P.sx *= 1.08; } }
      if (j > 1) P.fx.push({ type: swimming(k) ? 'splash' : 'dust', age: j - 1, x: P.x, y: swimming(k) && water ? water.y : G });
      if (j > .3 && j < .9) P.fx.push({ type: 'sparkle', age: (j - .3), x: P.x, y: P.y - S * .5 });
    } else if (!flying(k) && !swimming(k)) {
      P.sy *= .95 + Math.sin(T * 5) * .02; P.sx *= 1.03;   // 웅크려 기다림
    }
  }
  if (k === 'soar' && sleep) { P.y = G - 200 + Math.sin(T * .6) * 10; P.rot = 0; P.wing = [-.05, .05]; }
  return P;
}
