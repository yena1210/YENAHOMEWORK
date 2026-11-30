// 성격: 동물마다 타고난 성격 + 탄생 때 아이가 손을 움직인 모양 + 시드 흔들림
// active 활발함 / brave 대담함 / silly 엉뚱함 / kind 다정함 (0~1). shy(수줍음)는 1 - brave
import { rand } from './story.js';

// 타고난 성격 [활발, 대담, 엉뚱, 다정]
const BASE = {
  rabbit: [.7, .3, .5, .7], fox: [.6, .6, .7, .4], cat: [.5, .5, .6, .5], dog: [.8, .6, .5, .9], squirrel: [.9, .4, .7, .5],
  horse: [.8, .7, .3, .6], deer: [.5, .3, .3, .8], elephant: [.3, .7, .4, .9], owl: [.3, .6, .4, .7], sparrow: [.9, .4, .6, .6],
  seagull: [.7, .7, .6, .4], goose: [.6, .8, .6, .4], duck: [.6, .4, .8, .6], swan: [.3, .5, .2, .7], fish: [.7, .3, .5, .5],
  dolphin: [.9, .7, .8, .8], turtle: [.2, .5, .3, .8], frog: [.8, .5, .9, .5], hedgehog: [.4, .2, .5, .7], snail: [.1, .4, .6, .7],
  crab: [.6, .7, .7, .4], butterfly: [.7, .3, .6, .7], dragonfly: [.9, .6, .5, .4], bee: [.9, .6, .4, .7], beetle: [.4, .8, .4, .5],
  ladybug: [.6, .4, .6, .8], wolf: [.6, .8, .3, .6], eagle: [.6, .9, .2, .5],
  bear: [.4, .8, .5, .8], penguin: [.6, .5, .9, .7], sheep: [.3, .2, .4, .9], raccoon: [.8, .6, .9, .5],
};

// 손 움직임 기록 → 0~1
export function newStats() { return { t: 0, dist: 0, size: 0, n: 0, flips: 0, center: 0, lastX: null, lastY: null, lastVx: 0 }; }
export function addStats(s, kp, size, dt) {
  if (!kp) { s.lastX = null; return; }
  const [x, y] = kp[0];
  s.t += dt;
  s.size += size; s.n++;
  if (Math.abs(x - .5) < .16 && Math.abs(y - .5) < .2) s.center += dt;
  if (s.lastX != null) {
    const vx = x - s.lastX;
    s.dist += Math.hypot(vx, y - s.lastY);
    if (Math.abs(vx) > .004 && Math.sign(vx) !== Math.sign(s.lastVx) && Math.abs(s.lastVx) > .004) s.flips++;
    if (Math.abs(vx) > .004) s.lastVx = vx;
  }
  s.lastX = x; s.lastY = y;
}

const cl = (v) => Math.min(1, Math.max(0, v));

export function traitsOf(id, stats, seed) {
  const b = BASE[id] || [.5, .5, .5, .5];
  const r = rand((seed >>> 0) ^ 0x51ed);
  let m = null;
  if (stats && stats.t > 1.5) {
    const speed = stats.dist / stats.t;                // 화면 비율 / 초
    m = [cl(speed / .5), cl((stats.size / stats.n - .12) / .2), cl(stats.flips / stats.t / 1.2), cl(stats.center / stats.t)];
  }
  const v = b.map((x, i) => cl((m ? x * .5 + m[i] * .5 : x) + (r() - .5) * .2));
  return { active: v[0], brave: v[1], silly: v[2], kind: v[3], shy: 1 - v[1] };
}

// 가장 두드러진 성격 하나
export function mainTrait(t) {
  const c = [['active', t.active], ['brave', t.brave], ['silly', t.silly], ['kind', t.kind], ['shy', t.shy * .95]];
  return c.sort((a, b) => b[1] - a[1])[0][0];
}
