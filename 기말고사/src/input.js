// 손 입력: 웹캠 → ml5 handPose (손 두 개까지, 관절 21개씩)
// 영상과 관절은 이 기기 안에서만 쓴다. 어디에도 보내지 않는다.
import { config } from './config.js';

const C = config.input;

function loadScript(src) {
  return new Promise((ok, no) => {
    if (window.ml5) return ok();
    const s = document.createElement('script');
    s.src = src;
    s.onload = ok;
    s.onerror = no;
    document.head.appendChild(s);
  });
}

// 손 하나의 상태 (스무딩, 보임, 거리)
class Hand {
  constructor() {
    this.raw = null;
    this.kp = null;
    this.lastSeen = -1e9;
    this.fade = 0;
    this.size = .2;
    this.near = 0;
  }

  feed(kp) {
    this.raw = kp;
    this.lastSeen = performance.now();
  }

  update(dt) {
    const seen = performance.now() - this.lastSeen < C.holdMs;
    if (this.raw) {
      if (!this.kp) this.kp = this.raw.map((v) => v.slice());
      // 크게 움직일수록 덜 부드럽게 → 손 그림자가 늦게 따라오지 않음 (가만히 있을 땐 떨림만 잡음)
      const md = Math.hypot(this.raw[0][0] - this.kp[0][0], this.raw[0][1] - this.kp[0][1])
        + Math.hypot(this.raw[9][0] - this.kp[9][0], this.raw[9][1] - this.kp[9][1]);
      const a = 1 - Math.exp(-dt * C.smooth * (1 + md * C.chase));
      for (let i = 0; i < 21; i++) {
        this.kp[i][0] += (this.raw[i][0] - this.kp[i][0]) * a;
        this.kp[i][1] += (this.raw[i][1] - this.kp[i][1]) * a;
      }
      const [w, m] = [this.kp[0], this.kp[9]];
      const s = Math.hypot((m[0] - w[0]) * C.camW, (m[1] - w[1]) * C.camH) / C.camH;
      this.size += (s - this.size) * a;
      this.near = Math.min(1, Math.max(0, (this.size - C.farSize) / (C.nearSize - C.farSize)));
    }
    const target = seen ? 1 : 0;
    this.fade += (target - this.fade) * (1 - Math.exp(-dt * (seen ? C.fadeIn : C.fadeOut)));
    if (this.fade < .01 && !seen) { this.kp = null; this.raw = null; }   // 완전히 사라지면 다음엔 새로 시작
  }

  wrist() { return this.raw ? this.raw[0] : this.kp ? this.kp[0] : null; }
}

export class Input {
  constructor(p) {
    this.p = p;
    this.ready = false;
    this.error = null;
    this.hands = [new Hand(), new Hand()];
    this.status = '시작 전';
  }

  // 주 손(더 잘 보이는 손)의 값
  get main() { return !this.hands[1].kp || this.hands[0].fade >= this.hands[1].fade ? this.hands[0] : this.hands[1]; }
  get kp() { return this.main.kp; }
  get raw() { return this.main.raw; }
  get fade() { return Math.max(this.hands[0].fade, this.hands[1].fade); }
  get near() { return this.main.near; }
  get size() { return this.main.size; }
  // 지금 보이는 손들 (화면 왼쪽부터)
  visible(min = .5) {
    return this.hands.filter((h) => h.kp && h.fade > min).sort((a, b) => a.kp[0][0] - b.kp[0][0]);
  }

  async start() {
    const p = this.p;
    try {
      await loadScript('lib/ml5.min.js');
      this.video = p.createCapture({ video: { width: C.camW, height: C.camH, facingMode: 'user' }, audio: false });
      this.video.size(C.camW, C.camH);
      this.video.elt.width = C.camW;
      this.video.elt.height = C.camH;
      this.video.hide();
      this.status = '카메라 기다리는 중';
      await new Promise((ok, no) => {
        const el = this.video.elt;
        if (el.readyState >= 2) return ok();
        el.addEventListener('loadeddata', ok, { once: true });
        el.addEventListener('error', no, { once: true });
        setTimeout(() => (el.readyState >= 2 ? ok() : no(new Error('camera timeout'))), 15000);
      });
      this.status = '손 인식 모델 불러오는 중';
      this.model = await ml5.handPose({ maxHands: 2, flipped: true, modelType: C.handModel });
      this.status = '손 찾는 중';
      this.model.detectStart(this.video.elt, (r) => this.onHands(r));
      this.ready = true;
    } catch (e) {
      this.error = e;
      this.status = '오류: ' + (e && e.message ? e.message : e);
      console.warn('input', e);
    }
  }

  // 이름을 짓는 동안에는 손 인식을 잠깐 쉼 (글자 입력·화면이 버벅이지 않게)
  pause() {
    if (!this.model || this.paused) return;
    try { this.model.detectStop(); this.paused = true; } catch (e) { /* */ }
  }
  resume() {
    if (!this.model || !this.paused) return;
    this.paused = false;
    try { this.model.detectStart(this.video.elt, (r) => this.onHands(r)); } catch (e) { /* */ }
  }

  onHands(r) {
    if (!r || !r.length) return;
    this.feedAll(r.slice(0, 2).map((h) => h.keypoints.map((k) => [k.x / C.camW, k.y / C.camH])));
    this.status = r.length > 1 ? '두 손 인식됨' : '손 인식됨';
  }

  // 관절 묶음을 손 두 칸에 나눠 넣는다: 이전 손목과 가까운 칸으로 (손이 바뀌어 튀지 않게)
  feedAll(list) {
    const slots = this.hands;
    const cost = (h, k) => (h.wrist() ? Math.hypot(h.wrist()[0] - k[0][0], h.wrist()[1] - k[0][1]) : .5);
    if (list.length === 1) {
      slots[cost(slots[0], list[0]) <= cost(slots[1], list[0]) ? 0 : 1].feed(list[0]);
      return;
    }
    const [a, b] = list;
    if (cost(slots[0], a) + cost(slots[1], b) <= cost(slots[0], b) + cost(slots[1], a)) {
      slots[0].feed(a); slots[1].feed(b);
    } else {
      slots[0].feed(b); slots[1].feed(a);
    }
  }

  // 녹화 재생(?mock): 한 손 또는 두 손
  feed(kp, kp2) {
    this.feedAll(kp2 ? [kp, kp2] : [kp]);
  }

  // 손바닥을 폈는가 (주 손)
  openPalm() {
    const k = this.kp;
    if (!k) return false;
    const d = (a, b) => Math.hypot(k[a][0] - k[b][0], k[a][1] - k[b][1]);
    let ext = 0;
    for (const [tip, pip] of [[8, 6], [12, 10], [16, 14], [20, 18]]) if (d(tip, 0) > d(pip, 0) * 1.1) ext++;
    return ext >= 4 && d(4, 17) > d(0, 9) * .8;
  }

  update(dt) {
    for (const h of this.hands) h.update(dt);
  }
}
