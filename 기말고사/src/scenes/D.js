// D 장면: 그림자 도감 (카드). 친구 하나 = 카드 한 장. 가운데 카드가 크게, 양옆 카드는 작고 흐리게.
// 앞면: 그 세계 빛깔 위에 오려 붙인 수채 동물 + 이름 / 뒷면: 그날 밤 동화 한 장면, 세 모습(손 그림자 → 그림자 → 수채), 성격
// 넘기기: 손을 옆으로 / ← → / 옆 카드 누르기 (뒤집기는 없앰: 뒷면에 앞면이 거울처럼 비치는 문제)
// 다시 보기: 두 손 모으기 / Enter. 맨 끝은 별자리 카드
import { Tuck, swipeOf, swipeHand } from '../gesture.js';
import { config } from '../config.js';
import { makeStory, WNAME } from '../story.js';
import { loadBook, plate, traitStamps } from '../book.js';
import { params } from '../params.js';
import { sfx } from '../sound.js';

const K = config.book;
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const roman = (n) => (n <= 10 ? ROMAN[n] : n >= 40 ? String(n) : 'X'.repeat(Math.floor(n / 10)) + ROMAN[n % 10]);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// 별자리: 별 조각 일곱 개로 하나 (점 자리 0~1, 이은 순서)
const SKY = [
  { name: '토끼자리', pts: [[.3, .16], [.37, .1], [.42, .3], [.5, .44], [.66, .5], [.76, .66], [.54, .72]], line: [[0, 2], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },
  { name: '여우자리', pts: [[.22, .3], [.32, .18], [.4, .34], [.56, .42], [.72, .4], [.84, .26], [.62, .66]], line: [[0, 2], [1, 2], [2, 3], [3, 4], [4, 5], [3, 6]] },
  { name: '고래자리', pts: [[.18, .52], [.3, .38], [.48, .34], [.64, .42], [.74, .56], [.86, .4], [.88, .66]], line: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [4, 6], [4, 0]] },
];
export class SceneD {
  constructor(p, input = null) {
    this.p = p;
    this.input = input;
    this.sh = true;          // main이 그릴 준비가 됐는지 보는 표시
    this.i = 0;
    this.busy = false;
    this.art = {};
    this.raise = 0;
    this.swipe = [];
    this.cool = 0;
    this.now = 0;
  }

  // at: 이 친구(born) 카드에서 시작. fresh면 '새로 실림' 도장
  async load(at = null, fresh = false) {
    const book = loadBook();
    this.list = book.map((e, k) => {
      // 성격 값이 비었거나 깨진 기록이어도 그림이 나오게 (비면 이야기 생성기가 시드로 정함)
      const ok = e.traits && ['active', 'brave', 'silly', 'kind', 'shy'].every((k) => Number.isFinite(e.traits[k]));
      const ch = { animal: e.animal, name: e.name, seed: e.seed, traits: ok ? e.traits : undefined };
      return { ...e, n: k + 1, story: e.story || makeStory(ch, { book: [], recent: [] }) };
    });
    let stars = 0;
    try { stars = +localStorage.getItem('shadowStars') || 0; } catch (e) { /* */ }
    this.stars = stars;
    this.cards = [...this.list.map((e) => ({ e })), { sky: true }];

    this.root = document.getElementById('dogam');
    this.root.innerHTML = `
      <div class="lamp"></div>
      <div class="deck"></div>
      <button class="home" aria-label="처음으로"><svg viewBox="0 0 40 40"><circle class="ring" cx="20" cy="20" r="18"/><circle class="fill" cx="20" cy="20" r="18"/></svg><span>처음으로</span></button>
`;
    this.homeEl = this.root.querySelector('.home');
    this.homeEl.addEventListener('click', (e) => { e.stopPropagation(); this.goHome(); });
    this.deck = this.root.querySelector('.deck');
    this.els = this.cards.map((c, k) => {
      const d = document.createElement('div');
      d.className = 'card' + (c.sky ? ' sky' : '');
      d.dataset.k = k;
      d.innerHTML = '<div class="inner"><div class="face front"></div></div>';
      this.deck.appendChild(d);
      return d;
    });

    if (params.fresh && at == null && this.list.length) { at = this.list[this.list.length - 1].born; fresh = true; }   // 검수용
    const k = at != null ? this.list.findIndex((e) => e.born === at) : -1;
    this.i = k >= 0 ? k : params.page ? Math.min(this.cards.length - 1, params.page) : Math.max(0, this.list.length - 1);
    this.fresh = fresh && k >= 0;
    this.fillNear();
    this.place();
    this.root.classList.remove('leaving');
    this.root.classList.add('on');
    if (this.fresh) { this.root.classList.add('fresh'); setTimeout(() => sfx.stamp(), 1650); this.idle = 0; }
    // 아래 안내: 넘기는 법 (손으로 한 번 넘기면 사라짐) + 새로 실린 날은 덮는 법
    this.root.insertAdjacentHTML('beforeend', `<p class="close-hint"><span class="nav">${K.navHint}</span>${this.fresh ? `<br>${K.closeHint}` : ''}</p>`);

    // 입력
    this.onKey = (e) => {
      if (e.key === ' ' || e.key.startsWith('Arrow')) e.preventDefault();
      if (e.key === 'ArrowRight') this.go(this.i + 1);
      if (e.key === 'ArrowLeft') this.go(this.i - 1);
      if (e.key === 'Enter') this.replay();
      if (e.key === 'Escape' || (e.key === 'ArrowDown' && this.fresh)) { if (this.fresh && !this.closing) this.closeBook(); else if (!this.closing) this.onExit && this.onExit(); }
      this.idle = 0;
    };
    window.addEventListener('keydown', this.onKey);
    this.onClick = (e) => {
      this.idle = 0;
      if (this.closing) return;
      const c = e.target.closest('.card');
      if (!c) return;
      const j = +c.dataset.k;
      if (j !== this.i) this.go(j);
    };
    this.deck.addEventListener('click', this.onClick);
    window.__book = this;
  }

  goHome() {
    if (this.leavingHome) return;
    this.leavingHome = true;
    sfx.page();
    this.root.classList.add('closing');
    setTimeout(() => this.onExit && this.onExit(), 1200);
  }

  // 오늘 밤 끝: 카드가 천천히 가라앉고 스탠드 불이 꺼지며 "잘 자요" → 깜깜한 화면 (아무 키나 누르면 처음으로)
  closeBook() {
    if (this.closing) return;
    this.closing = true;
    sfx.page();
    this.root.classList.add('closing');
    const night = document.createElement('div');
    night.className = 'night-end';
    night.innerHTML = '<p>잘 자요</p>';
    this.root.appendChild(night);
    setTimeout(() => night.classList.add('on'), 2200);
    setTimeout(() => night.classList.add('out'), 6200);
    setTimeout(() => {
      const back = () => { window.removeEventListener('keydown', back); window.removeEventListener('pointerdown', back); this.onExit && this.onExit(); };
      window.addEventListener('keydown', back);
      window.addEventListener('pointerdown', back);
    }, 7500);
  }

  dispose() {
    window.removeEventListener('keydown', this.onKey);
    this.deck.removeEventListener('click', this.onClick);
    this.root.classList.remove('on', 'fresh', 'leaving');
    setTimeout(() => { if (!this.root.classList.contains('on')) this.root.innerHTML = ''; }, 900);
  }

  // ---------- 그림 준비 (그 친구의 그림 창 장면). 실패하면 빈 그림으로 ----------
  prepare(e) {
    if (!this.art[e.n]) {
      const blank = () => { const c = document.createElement('canvas'); c.width = c.height = 2; return c; };
      this.art[e.n] = Promise.resolve().then(() => plate(e.story, 900, 720, false))
        .catch((err) => { console.warn('art', e.animal, err); return blank(); })
        .then((pl) => ({ plate: pl }));
    }
    return this.art[e.n];
  }

  pic(e, key) {
    const c = document.createElement('canvas');
    c.className = 'art-' + key;
    this.prepare(e).then((a) => {
      const src = a[key];
      c.width = src.width; c.height = src.height;
      c.getContext('2d').drawImage(src, 0, 0);
    });
    return c;
  }

  // 가운데 근처 카드만 그림을 채움 (멀리 있는 카드는 다가올 때)
  fillNear() {
    for (let k = this.i - 2; k <= this.i + 2; k++) {
      const c = this.cards[k];
      if (!c || c.filled) continue;
      c.filled = true;
      const front = this.els[k].querySelector('.face');
      if (c.sky) this.skyFront(front); else this.front(front, c.e);
    }
  }

  // ---------- 카드 면 ----------
  // 트레이딩 카드 조판: 위 한 줄(사는 곳 · 번호) / 크림 여백 안 그림 창 / 이름 막대(이름 · 성격) / 설명 상자 / 아래 한 줄(태어난 날)
  front(el, e) {
    const s = e.story;
    const w = (s.world || 'meadow').replace('_b', '');
    const d = new Date(e.born || Date.now());
    el.dataset.world = w;
    el.innerHTML = `
      <header class="hd"><span>${esc(WNAME[w] || '')}</span><span class="no">No. ${e.n}</span></header>
      <div class="win"></div>
      <div class="bar"><b>${esc(e.name)}</b><span class="tr"></span></div>
      <div class="info">
        <p><span>단짝</span>${s.solo ? '혼자 떠난 날' : esc(s.friendName || '')}</p>
        <p><span>동화</span>${esc(s.title)}</p>
      </div>
      <footer class="ft"><i></i>${d.getMonth() + 1}월 ${d.getDate()}일 밤에 태어났어요<i></i></footer>
      <div class="stamp">새로<br>실림</div>`;
    el.querySelector('.win').appendChild(this.pic(e, 'plate'));
    el.querySelector('.tr').appendChild(traitStamps(s.traits || e.traits, s.trait, e.seed));
  }

  // 별자리 카드: 동화마다 주운 별 조각 하나 = 별 하나. 일곱 개면 이어져 별자리가 됨 (숫자 없이)
  skyFront(el) {
    const n = this.stars;
    const idx = n ? Math.floor((n - 1) / 7) : 0, lit = n ? (n - 1) % 7 + 1 : 0;
    const sk = SKY[idx % SKY.length], done = lit === 7;
    el.dataset.world = 'night';
    el.innerHTML = `<header class="hd"><span>밤하늘</span><span class="no">✦</span></header><div class="win tall"></div><div class="bar"><b>${done ? sk.name : '별 조각'}</b></div>`;
    const w = 900, h = 1000, c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    const P = sk.pts.map(([x, y]) => [w * (.12 + .76 * x), h * (.12 + .7 * y)]);
    const glow = (x, y, r, a) => {
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(255,250,228,${a})`); gr.addColorStop(.25, `rgba(255,232,170,${a * .55})`); gr.addColorStop(1, 'rgba(255,220,150,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    };
    const draw = () => {
      if (done) {
        g.strokeStyle = 'rgba(255,240,205,.55)'; g.lineWidth = 2.4; g.lineCap = 'round';
        for (const [a, b] of sk.line) { g.beginPath(); g.moveTo(...P[a]); g.lineTo(...P[b]); g.stroke(); }
      }
      P.forEach(([x, y], i) => (i < lit ? glow(x, y, 52, .95) : glow(x, y, 12, .3)));
    };
    // 실제 밤하늘 사진(은하수)을 카드에 꽉 차게
    const sky = new Image();
    sky.onload = () => {
      const k = Math.max(w / sky.width, h / sky.height);
      g.drawImage(sky, (w - sky.width * k) / 2, (h - sky.height * k) / 2, sky.width * k, sky.height * k);
      g.fillStyle = 'rgba(10, 16, 40, .25)'; g.fillRect(0, 0, w, h);
      draw();
    };
    sky.onerror = () => { g.fillStyle = '#1b2346'; g.fillRect(0, 0, w, h); draw(); };
    sky.src = 'assets/processed/book/nightsky.jpg';
    el.querySelector('.win').appendChild(c);
  }

  // ---------- 넘기기 · 뒤집기 ----------
  // 카드 자리: 가운데에서 몇 번째인지에 따라 옆으로 비켜 서고 작아짐 (넘기는 중에도 다음 입력을 받음)
  place() {
    this.els.forEach((el, k) => {
      const d = k - this.i, ad = Math.abs(d);
      // 일자로 나란히: 가운데 카드(폭 25) 옆으로 작은 카드(폭 25×0.8 = 20)가 3씩 띄어 늘어섬 (양쪽 두 장까지)
      const x = ad === 0 ? 0 : Math.sign(d) * (12.5 + 3 + 10 + (Math.min(ad, 3) - 1) * 23);
      el.style.setProperty('--x', x);
      el.style.setProperty('--s', ad === 0 ? 1 : .8);
      el.style.setProperty('--dim', ad <= 1 ? .7 : .5);   // 멀수록 어둡게 (불투명)
      el.style.opacity = ad <= 2 ? 1 : 0;
      el.style.zIndex = 10 - ad;
      el.classList.toggle('center', ad === 0);
      el.style.pointerEvents = ad > 2 ? 'none' : 'auto';
    });
  }

  go(j) {
    if (this.closing || this.busy) return;
    j = Math.max(0, Math.min(this.cards.length - 1, j));
    if (j === this.i) return;
    this.root.classList.remove('fresh');
    this.i = j;
    this.fillNear();
    this.place();
    sfx.page();
  }

  replay() {
    const c = this.cards[this.i];
    if (!c || !c.e || this.busy || !this.onReplay) return;
    this.busy = true;
    this.root.classList.add('leaving');
    setTimeout(() => this.onReplay(c.e), 900);
  }

  // ---------- 손 ----------
  handInput(dt) {
    const inp = this.input;
    if (!inp || params.still) return;
    inp.update(dt);
    this.cool -= dt;
    const h = inp.main;
    // 손이 보이는 자리에 옅은 그림자 동그라미 (손이 잡혔는지 아이가 알 수 있게)
    if (!this.dot) { this.dot = document.createElement('div'); this.dot.className = 'hand-dot'; this.root.appendChild(this.dot); }
    if (!h || !h.kp || h.fade < .5) { this.swipe = []; this.raise = 0; this.dot.style.opacity = 0; return; }
    const w = h.kp[0];
    this.dot.style.opacity = (Math.min(1, h.fade) * .55).toFixed(2);
    this.dot.style.transform = `translate(${(h.kp[9][0] * 100).toFixed(2)}vw, ${(h.kp[9][1] * 100).toFixed(2)}vh) translate(-50%, -50%)`;
    // 손 그림자가 '처음으로' 위에 머물면 고리가 차오르고, 다 차면 타이틀로
    const hb = this.homeEl.getBoundingClientRect(), px = h.kp[9][0] * innerWidth, py = h.kp[9][1] * innerHeight;
    const over = px > hb.left - 20 && px < hb.right + 20 && py > hb.top - 20 && py < hb.bottom + 20;
    this.homeHold = over ? (this.homeHold || 0) + dt : Math.max(0, (this.homeHold || 0) - dt * 2);
    this.homeEl.style.setProperty('--hold', Math.min(1, this.homeHold / K.homeSec).toFixed(3));
    this.homeEl.classList.toggle('near', over);
    if (this.homeHold > K.homeSec) { this.homeHold = 0; this.goHome(); return; }
    if (over) { this.swipe = []; return; }
    // 두 손을 모아 잠깐 있으면 그 친구의 동화를 다시 (손 들기는 아이가 무심코 하기 쉬워서 안 씀)
    const vis = inp.visible(.5);
    let two = false;
    if (vis.length > 1) {
      const [a, b] = vis.map((q) => q.kp);
      const hs = (Math.hypot(a[9][0] - a[0][0], a[9][1] - a[0][1]) + Math.hypot(b[9][0] - b[0][0], b[9][1] - b[0][1])) / 2;
      two = Math.hypot(a[9][0] - b[9][0], a[9][1] - b[9][1]) < hs * config.gesture.twoK;
    }
    // 다시 보기는 두 손을 모은 채 가만히 있을 때만 (이불 덮듯 손을 내리는 중이거나, 화면 아래쪽에 모인 손은 아님)
    if (two) {
      const [a, b] = vis.map((q) => q.kp);
      const mid = [(a[0][0] + b[0][0]) / 2, (a[0][1] + b[0][1]) / 2];
      // 0.3초 동안 얼마나 움직였나 (카메라는 1초에 15번쯤만 새 위치를 주므로 프레임 사이가 아니라 시간으로)
      this.mids = (this.mids || []).filter((q) => this.now - q[0] < .3);
      this.mids.push([this.now, ...mid]);
      const moved = Math.hypot(mid[0] - this.mids[0][1], mid[1] - this.mids[0][2]);
      const tucking = this.fresh && this.tk && this.tk.got > .04;
      if (moved > .04 || mid[1] > .72 || tucking) this.raise = 0; else this.raise += dt;
    } else { this.raise = 0; this.mids = []; }
    if (this.raise > K.raiseSec) { this.raise = 0; this.replay(); }
    if (two) { this.swipe = []; return; }
    // 넘기기: 한 손이 한 방향으로 이어서 크게. 손을 왼쪽으로 → 다음 카드, 오른쪽으로 → 앞 카드
    const sw = swipeOf(this.swipe, this.now, swipeHand(vis, this.swipe, h).kp[0], K.swipeSec, K.swipeDist, .8);
    if (this.cool > 0) return;
    if (sw) {
      const dir = sw < 0 ? 1 : -1;
      this.swipe = [];
      // 넘긴 손이 제자리로 돌아오는 움직임은 반대쪽 넘기기로 세지 않음
      if (dir !== this.lastDir && this.now - (this.lastAt || -9) < K.backSec) return;
      this.cool = K.swipeCool; this.lastDir = dir; this.lastAt = this.now;
      const nav = this.root.querySelector('.close-hint .nav'); if (nav) nav.classList.add('gone');   // 넘기는 법을 알았으니 안내를 감춤
      this.go(this.i + dir);
      this.idle = 0;
    }
  }

  update(dt, T) {
    this.now = T;
    this.handInput(dt);
    // 새로 실린 날: 손을 위에서 아래로 한 번에 쭉 내리면(이불 덮듯) 도감을 덮음
    if (this.fresh && !this.closing && this.input) {
      const h = this.input.main;
      if (!this.tk) this.tk = new Tuck(config.story.tuckDist);
      const ok = h && h.kp && h.fade > .5;
      this.tuck = (this.tuck || 0) + this.tk.update(ok ? [(h.kp[0][0] + h.kp[9][0]) / 2, (h.kp[0][1] + h.kp[9][1]) / 2] : null);
      if (this.tuck >= K.closeTuck) this.closeBook();   // 한 번 쭉 내리면 (화면 높이의 약 19%)
      else if (this.tk.got === 0) this.tuck = 0;
    }
    // 새로 실린 날: 손대지 않고 한참 있으면 덮음
    if (this.fresh && !this.closing && !this.busy) {
      this.idle = (this.idle || 0) + dt;
      if (this.idle > K.closeSec) this.closeBook();
    }
  }

  draw() {
    this.p.background(20, 22, 20);
  }
}
