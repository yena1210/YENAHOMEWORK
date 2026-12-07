// 손짓 판정: 들기 / 흔들기 / 펴기 / 주먹 → 펴기 / 두 손 모으기
// 각 손짓은 잠깐 이어져야 인정 (손이 스쳐 지나가는 것과 구분)
import { config } from './config.js';

const G = config.gesture;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// 손가락 네 개가 손목 가까이 접혔나
function fist(k) {
  const hs = dist(k[0], k[9]);
  return [8, 12, 16, 20].every((i) => dist(k[i], k[0]) < hs * G.fistK);
}

// 손가락 네 개가 펴졌나
function open(k) {
  const d = (a, b) => dist(k[a], k[b]);
  let n = 0;
  for (const [tip, pip] of [[8, 6], [12, 10], [16, 14], [20, 18]]) if (d(tip, 0) > d(pip, 0) * 1.1) n++;
  return n >= 4;
}

export class Gesture {
  constructor() {
    this.hold = { raise: 0, open: 0, fist: 0, two: 0 };
    this.xs = [];          // 손목 x 기록 (흔들기)
    this.ys = [];          // 가장 높은 손 y 기록 (번쩍 들기)
    this.top = 1;
    this.fistAt = -9;
    this.now = 0;
  }

  // 이번 프레임에 인정된 손짓들과 손 위치(화면 0~1)
  update(inp, dt, now) {
    this.now = now;
    const out = new Set();
    const hands = inp ? inp.visible(.5) : [];
    const h = hands.length ? inp.main : null;
    if (!h || !h.kp) {
      // 손을 높이 든 채 화면 위로 빠져나가도 '들기'
      if (this.top < G.raiseY + .05 && this.ys.length) out.add('raise');
      this.xs = []; this.ys = []; this.top = 1;
      for (const k in this.hold) this.hold[k] = 0;
      return { acts: out, at: null };
    }
    const k = h.kp;
    const at = [(k[0][0] + k[9][0]) / 2, (k[0][1] + k[9][1]) / 2];
    const tick = (name, on, need) => {
      this.hold[name] = on ? this.hold[name] + dt : 0;
      if (this.hold[name] >= need) out.add(name);
    };
    // 들기: 보이는 손 중 가장 높은 손바닥이 위쪽에 있거나, 아래에서 위로 번쩍 올렸으면
    const top = Math.min(...hands.map((q) => (q.kp[0][1] + q.kp[9][1]) / 2));
    this.top = top;
    this.ys.push([now, top]);
    while (this.ys.length && now - this.ys[0][0] > G.liftSec) this.ys.shift();
    const lift = Math.max(...this.ys.map((q) => q[1])) - top > G.liftDist;
    tick('raise', top < G.raiseY || lift, G.raiseHold);
    tick('open', open(k), G.holdSec);
    tick('fist', fist(k), G.fistSec);
    if (out.has('fist')) this.fistAt = now;
    if (open(k) && now - this.fistAt < G.fistOpenSec && now - this.fistAt > .15) out.add('fistopen');
    // 두 손을 가까이 모음
    if (hands.length > 1) {
      const [a, b] = hands.map((q) => q.kp);
      const hs = (dist(a[0], a[9]) + dist(b[0], b[9])) / 2;
      tick('two', dist(a[9], b[9]) < hs * G.twoK, G.holdSec);
    } else tick('two', false, 1);
    // 흔들기: 짧은 시간 안에 좌우로 여러 번 방향을 바꿈
    this.xs.push([now, k[0][0]]);
    while (this.xs.length && now - this.xs[0][0] > G.waveSec) this.xs.shift();
    let flips = 0, dir = 0, ext = this.xs.length ? this.xs[0][1] : 0;
    for (const [, x] of this.xs) {
      const d = x - ext;
      if (Math.abs(d) > G.waveAmp) {
        const s = Math.sign(d);
        if (dir && s !== dir) flips++;
        dir = s;
        ext = x;
      } else if (dir && (x - ext) * dir > 0) ext = x;   // 같은 방향이면 끝점을 늘림
    }
    if (flips >= G.waveFlips) { out.add('wave'); this.xs = []; }
    return { acts: out, at };
  }
}

// 이불 덮기: 손을 위에서 아래로 내린 만큼 (0~1 비율로 늘어남)
// 한 번 내리는 동작을 통째로 봄: 가장 높았던 곳부터 지금까지 내려온 거리. 손을 다시 올리면 새로 시작.
// 옆으로 크게 움직이면(책장 넘기기) 세지 않음. 아래로 내리다 화면 밖으로 사라져도 조금 더 쳐 줌.
export class Tuck {
  constructor(dist) { this.dist = dist; this.last = null; this.reset(null); }
  reset(h) { this.top = h ? h[1] : null; this.low = this.top; this.x0 = h ? h[0] : 0; this.got = 0; }
  update(h) {
    if (!h) {
      const add = this.last && this.got > .12 && this.last[1] > .6 ? .5 * this.dist : 0;   // 아래로 빠져나감
      this.last = null; this.reset(null);
      return add / this.dist;
    }
    this.last = h;
    // 처음이거나, 내려온 곳에서 다시 손을 올리면 새로 시작
    if (this.top == null || h[1] < this.top || h[1] < this.low - .05) { this.reset(h); return 0; }
    this.low = Math.max(this.low, h[1]);
    const down = h[1] - this.top, side = Math.abs(h[0] - this.x0);
    if (side > down * 1.3 + .1) { this.reset(h); return 0; }
    if (down < .06) return 0;                     // 손 떨림은 세지 않음
    const add = Math.max(0, down - this.got);
    this.got = Math.max(this.got, down);
    return add / this.dist;
  }
}

// 책장·카드 넘기기 판정: 한 손이 한 방향으로 이어서 크게 움직였나
// buf: [시각, x, y] 기록 (오래된 것부터). 빠르게 넘기면 손이 흐려져 잠깐 놓쳤다가 멀리서 다시 잡히므로,
// 지금까지 가던 방향으로 뛴 것은 넘기는 중으로 보고, 반대쪽·위아래로 크게 뛴 것만 다른 손으로 봄
export function swipeOf(buf, now, sample, win, dist, flat = .5) {
  const last = buf[buf.length - 1];
  if (last) {
    const jx = sample[0] - last[1], jy = sample[1] - last[2];
    const trend = buf.length > 1 ? last[1] - buf[0][1] : 0;
    const big = Math.hypot(jx, jy) > .16;
    if (big && (buf.length < 2 || Math.abs(jy) > Math.abs(jx) || jx * trend <= 0)) buf.length = 0;   // 가던 방향 없이 크게 뛰면 다른 손
  }
  buf.push([now, sample[0], sample[1]]);
  while (buf.length && now - buf[0][0] > win) buf.shift();
  if (buf.length < 3 || now - buf[0][0] < .08) return 0;
  const dx = sample[0] - buf[0][1], dy = sample[1] - buf[0][2];
  if (Math.abs(dx) < dist || Math.abs(dy) > Math.abs(dx) * flat) return 0;
  // 한 방향으로 이어졌나 (반대로 크게 되돌아간 적이 없어야. 작은 떨림은 봐줌)
  const sg = Math.sign(dx);
  for (let i = 1; i < buf.length; i++) if ((buf[i][1] - buf[i - 1][1]) * sg < -.06) return 0;
  return sg;
}

// 넘기기에 쓸 손: 직전에 따라가던 손과 가장 가까운 손 (두 손이 보여도 순서가 바뀌어도 같은 손을 따라감)
export function swipeHand(hands, buf, fallback) {
  const last = buf[buf.length - 1];
  if (!last || hands.length < 2) return fallback;
  let best = fallback, bd = 1e9;
  for (const h of hands) {
    const d = Math.hypot(h.kp[0][0] - last[1], h.kp[0][1] - last[2]);
    if (d < bd) { bd = d; best = h; }
  }
  return best;
}
