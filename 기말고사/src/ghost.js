// 그림자 손 시범: 아이가 머뭇거리면 반투명한 손 그림자가 먼저 손짓을 해 보임 (글을 못 읽어도 따라 할 수 있게)
// 손은 poses.js의 관절(21점)로 만들고, 동화 속 손 그림자와 같은 방법으로 그림

import { hand } from './poses.js';

const S = [0, 0, 0];
// 손가락 5개(엄지~새끼) [벌림, 굽힘]
const OPEN = [[-38, [-25, 0, 0]], [-14, S], [-3, S], [8, S], [19, S]];
const FIST = [[-10, [40, 40, 30]], [0, [100, 100, 70]], [0, [100, 100, 70]], [0, [100, 100, 70]], [0, [100, 100, 70]]];
const unit = (f, mirror) => hand(0, 0, -90, 1, f, mirror).map(([x, y]) => [x / .75, y]);   // 손목 0, 위로 선 손 (크기 1)
const SHAPE = { open: unit(OPEN), fist: unit(FIST), openL: unit(OPEN, true), fistL: unit(FIST, true) };

const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const mix = (a, b, k) => a.map((p, i) => [p[0] + (b[i][0] - p[0]) * k, p[1] + (b[i][1] - p[1]) * k]);

// 손 하나 놓기: 모양(펴짐 k: 0 주먹 ~ 1 폄), 자리(손바닥 가운데, 화면 0~1), 기울기(도), 크기(화면 높이 비율)
function put(k, x, y, ang = 0, size = .16, left = false) {
  const f = mix(left ? SHAPE.fistL : SHAPE.fist, left ? SHAPE.openL : SHAPE.open, k);
  const r = ang * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
  const cx = (f[0][0] + f[9][0]) / 2, cy = (f[0][1] + f[9][1]) / 2;   // 손바닥 가운데를 (x, y)에
  return f.map(([px, py]) => {
    px -= cx; py -= cy;
    return [x + (px * c - py * s) * size * 9 / 16, y + (px * s + py * c) * size];
  });
}

// 손짓마다 움직임 (t: 초). 화면 0~1 좌표의 손(들)과 진하기를 돌려줌
export function ghostPose(kind, t, aim) {
  const L = (a, b, k) => a + (b - a) * k;
  const X = aim ? aim[0] : .5;   // 제자리 손짓은 주인공과 겹치지 않는 쪽에서
  if (kind === 'turn') {          // 옆으로 쓱: 오른쪽 → 왼쪽, 잠깐 쉼
    const c = t % 2.6, k = ease(c / .7);
    return { hands: [put(1, L(.7, .3, k), .5, L(-10, -25, k))], a: c < .9 ? 1 : 1 - ease((c - .9) / .5) };
  }
  if (kind === 'raise') {         // 아래에서 번쩍
    const c = t % 3, k = ease(c / .8);
    return { hands: [put(1, X, L(.85, .3, k), Math.sin(c * 6) * 6 * k)], a: c < 2.2 ? 1 : 1 - ease((c - 2.2) / .6) };
  }
  if (kind === 'open') {          // 주먹 → 활짝
    const c = t % 3;
    return { hands: [put(ease((c - .9) / .35), X, .45)], a: c < 2.4 ? 1 : 1 - ease((c - 2.4) / .5) };
  }
  if (kind === 'fistopen') {      // 주먹 꼭 → "찾았다!" 활짝
    const c = t % 3.2, sq = c < 1.3 ? 1 + Math.sin(c * 12) * .02 : 1;
    return { hands: [put(ease((c - 1.3) / .3), X, .45, 0, .16 * sq)], a: c < 2.6 ? 1 : 1 - ease((c - 2.6) / .5) };
  }
  if (kind === 'two') {           // 두 손을 모아 받침
    const c = t % 3, k = ease(c / 1);
    return { hands: [put(1, L(.3, .45, k), .55, 20, .16, true), put(1, L(.7, .55, k), .55, -20)], a: c < 2.4 ? 1 : 1 - ease((c - 2.4) / .5) };
  }
  if (kind === 'choice') {        // 주먹(숨기) ↔ 손바닥(인사)
    const c = t % 4;
    return { hands: [put(c < 2 ? 0 : 1, X, .45)], a: 1 - ease((Math.abs(c % 2 - 1) - .8) / .2) * .6 };
  }
  if (kind === 'blanket') {       // 위에서 아래로 천천히
    const c = t % 3.2, k = ease(c / 1.8);
    return { hands: [put(1, X, L(.22, .7, k), 90)], a: c < 2.3 ? 1 : 1 - ease((c - 2.3) / .6) };
  }
  if (kind === 'storm') {         // 좌우로 흔들기
    return { hands: [put(1, .5 + Math.sin(t * 5) * .16, .45, Math.sin(t * 5) * 18)], a: 1 };
  }
  if (kind === 'fog') {           // 문지르기
    return { hands: [put(1, X + Math.cos(t * 3) * .1, .45 + Math.sin(t * 3) * .08)], a: 1 };
  }
  // touch: 반짝이는 곳으로 손을 가져가 잠깐 대기 (aim 없으면 가운데)
  const [ax, ay] = aim || [.5, .5], c = t % 3, k = ease(c / 1.1);
  const x = L(ax < .5 ? ax + .22 : ax - .22, ax, k), y = L(Math.min(.85, ay + .25), ay, k);
  return { hands: [put(1, x, y, 0, .15)], a: c < 2.3 ? 1 : 1 - ease((c - 2.3) / .5) };
}

// 그리기: 한 판에 진하게 그린 뒤 통째로 옅게 얹음 (손가락이 겹친 곳이 더 진해지지 않게)
export class Ghost {
  constructor(box) {
    this.cv = document.createElement('canvas');
    this.cv.width = 960; this.cv.height = 540;
    Object.assign(this.cv.style, { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', pointerEvents: 'none', opacity: 0,
      clipPath: 'inset(6% 3.4% 13.9% 3.4%)' });   // 액자 안 그림에만 (테두리·글 띠는 가리지 않음)
    box.prepend(this.cv);
    this.buf = document.createElement('canvas');
    this.buf.width = 960; this.buf.height = 540;
    this.a = 0;
  }

  draw(kind, t, aim, light, dt) {
    this.a += ((kind ? 1 : 0) - this.a) * Math.min(1, dt * (kind ? 2 : 4));
    this.cv.style.opacity = this.a.toFixed(3);
    const g = this.cv.getContext('2d'), w = this.cv.width, h = this.cv.height;
    g.clearRect(0, 0, w, h);
    if (this.a < .01) { this.kind = null; return; }
    if (kind) this.kind = kind, this.aim = aim, this.light = light;
    const pz = ghostPose(this.kind, t, this.aim);
    const b = this.buf.getContext('2d');
    b.clearRect(0, 0, w, h);
    b.fillStyle = b.strokeStyle = '#000';
    b.lineCap = b.lineJoin = 'round';
    for (const kp of pz.hands) {
      const p = kp.map(([x, y]) => [x * w, y * h]);
      const hs = Math.hypot(p[9][0] - p[0][0], p[9][1] - p[0][1]);
      const ax = p[0][0] - p[9][0], ay = p[0][1] - p[9][1];
      b.lineWidth = hs * .62;   // 팔은 화면 밖으로 이어짐
      b.beginPath(); b.moveTo(...p[0]); b.lineTo(p[0][0] + ax * 4, p[0][1] + ay * 4); b.stroke();
      b.beginPath();
      [0, 1, 2, 5, 9, 13, 17].forEach((i, j) => (j ? b.lineTo(...p[i]) : b.moveTo(...p[i])));
      b.closePath(); b.fill();
      b.lineWidth = hs * .3; b.stroke();
      for (const f of [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]]) {
        for (let i = 0; i < 3; i++) {
          b.lineWidth = hs * (f[0] === 1 ? .27 : .21) * (1 - i * .1);
          b.beginPath(); b.moveTo(...p[f[i]]); b.lineTo(...p[f[i + 1]]); b.stroke();
        }
      }
    }
    // 밝은 쪽은 어두운 그림자, 어두운 쪽(밤·등불)은 따뜻한 빛 손
    b.globalCompositeOperation = 'source-in';
    b.fillStyle = this.light ? 'rgb(255,236,196)' : 'rgb(40,30,24)';
    b.fillRect(0, 0, w, h);
    b.globalCompositeOperation = 'source-over';
    g.filter = `blur(${this.light ? 6 : 4}px)`;
    g.globalAlpha = (this.light ? .55 : .45) * pz.a;
    g.drawImage(this.buf, 0, 0);
    g.filter = 'none'; g.globalAlpha = 1;
  }
}
