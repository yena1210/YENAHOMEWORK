// A 장면: 종이 위 손 그림자 (두 손까지) → 잠깐 버티면 동물로 탄생 → 이름 (친구는 동화 속에서 만듦)
import { config } from '../config.js';
import { loadShader } from '../gl.js';
import { Input } from '../input.js';
import { params } from '../params.js';
import { classify, animal, josa, vector, loadLearned, getLearned } from '../classify.js';
import { newStats, addStats, traitsOf } from '../traits.js';
import { sfx } from '../sound.js';
import { HINTS } from '../poses.js';
import { shapeOf } from '../shapes.js';

const SH = 'src/shaders/';
const C = config.sceneA;
const B = config.birth;
const W = 1920, H = 1080;
const NONE = { pts: new Array(21).fill([-9999, -9999]), hs: 100, arm: [0, 1] };

export class SceneA {
  constructor(p) {
    this.p = p;
    this.input = new Input(p);
    this.light = 1;   // 타이틀이 끝나면 종이가 이미 밝다
    this.mock = null;
    this.rec = null;
    this.state = 'mirror';   // mirror → born → naming → named
    this.hold = 0;
    this.holdK = 0;
    this.prev = null;
    this.breath = [W / 2, H / 2];
    this.character = null;
    this.frozen = null;
    this.caption = document.getElementById('caption');
    this.nameInput = document.getElementById('nameInput');
  }

  async load() {
    this.sh = await loadShader(this.p, SH + 'quad.vert', SH + 'sceneA.frag', [SH + 'lib.glsl']);
    this.cold = await this.p.loadImage(config.tex.cold);
    this.fiber = await this.p.loadImage(config.tex.fiber);
    // 동물 실루엣 거리장 (있는 것만)
    this.ani = {};
    try {
      this.aniMeta = await (await fetch('assets/processed/animals/animals.json')).json();
      await Promise.all(Object.keys(this.aniMeta).map(async (id) => { this.ani[id] = await this.p.loadImage(`assets/processed/animals/${id}.png`); }));
    } catch (e) { this.aniMeta = {}; }
    // 학습한 손 모양 (파일 + 이 브라우저에서 녹화한 것)
    let file = null;
    try { file = await (await fetch(config.learn.file)).json(); } catch (e) { /* 아직 없음 */ }
    loadLearned(file);
    if (params.train) this.makeTrainPanel();
    if (params.mock) {
      this.mock = await (await fetch(params.mockFile || C.mock)).json();
    } else {
      this.input.start();   // 기다리지 않음: 모델을 받는 동안에도 화면은 그린다
    }
  }

  // ---- 말 힌트: 손 그림자를 만들어 보라는 한 줄이 자막 자리에 천천히 바뀌며 (그림 견본 없이) ----
  updateHint(T) {
    if (params.train) return;
    const k = C.hint;
    if (this.t0 == null) this.t0 = T;
    if (this.state !== 'mirror') return;
    const e = T - this.t0 - k.delay;
    const el = this.caption;
    if (e < 0 || this.holdK > .1) { if (this.hintLine) { el.classList.remove('show'); this.hintLine = null; } return; }
    const line = k.lines[Math.floor(e / k.sec) % k.lines.length];
    if (this.hintLine !== line) { this.hintLine = line; this.say(line); }
  }

  update(dt, T) {
    this.updateHint(T);
    const inp = this.input;
    if (this.mock) {
      const f = this.mock.frames;
      const fr = f[(params.freeze !== null ? params.freeze : Math.floor(T * this.mock.fps)) % f.length];
      inp.feed(fr.kp, fr.kp2);
    }
    inp.update(dt);
    if (this.rec) this.recordFrame(T);
    if (params.train) { this.updateTrain(T); return; }   // 학습 모드: 탄생 없이 손 모양만
    if (this.state === 'mirror') {
      // 성격 읽기: 탄생 전 손을 어떻게 움직였는지 (빠르기, 크기, 방향 바꾸기, 가운데 머묾)
      if (!this.moveStats) this.moveStats = newStats();
      addStats(this.moveStats, inp.fade > .5 ? inp.kp : null, inp.size, dt);
      this.updateHold(dt, T);
    }
  }

  // ---- 학습 모드 (?train): 가족이 만드는 손 그림자 모양을 동물별로 녹화 ----
  makeTrainPanel() {
    const box = document.createElement('div');
    box.id = 'train';
    box.innerHTML = `<h3>손 그림자 학습</h3><p>동물을 고르고, 손 모양을 만든 채로 <b>녹화</b>를 누르세요 (${config.learn.sampleSec}초). 여러 번 할수록 정확해져요.</p>
      <div class="list"></div><div class="now"></div>
      <button data-act="export">poses.json 내려받기</button> <button data-act="clear">이 브라우저 학습 지우기</button>`;
    document.body.appendChild(box);
    const list = box.querySelector('.list');
    const classic = ['rabbit', 'fox', 'dog', 'duck', 'turtle', 'sparrow', 'deer', 'crab'];
    const ids = [...classic, ...config.animals.map((a) => a.id).filter((id) => !classic.includes(id))];
    for (const id of ids) {
      if (!this.ani[id]) continue;
      const b = document.createElement('button');
      b.dataset.id = id;
      b.textContent = animal(id).ko + (classic.includes(id) ? ' ★' : '');
      b.onclick = () => this.trainStart(id);
      list.appendChild(b);
    }
    box.querySelector('[data-act=export]').onclick = () => {
      const blob = new Blob([JSON.stringify(getLearned())], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'poses.json'; a.click();
    };
    box.querySelector('[data-act=clear]').onclick = () => { try { localStorage.removeItem('shadowPoses'); } catch (e) { /* */ } loadLearned(null); this.trainCount(); };
    this.trainBox = box;
    this.trainCount();
  }

  trainCount() {
    const L = getLearned();
    for (const b of this.trainBox.querySelectorAll('.list button')) {
      const n = (L[b.dataset.id] || []).length;
      b.dataset.n = n;
      b.title = n + '개';
      b.classList.toggle('has', n > 0);
    }
  }

  trainStart(id) { this.train = { id, t0: null, got: [] }; }

  updateTrain(T) {
    const vis = this.input.visible(.8);
    const now = this.trainBox.querySelector('.now');
    if (vis.length) {
      const r = classify(vis.map((h) => h.kp), this.aniMeta);
      now.textContent = `지금: ${animal(r.id).ko} (${r.pose}${r.d ? ' ' + r.d.toFixed(2) : ''}) · 손 ${vis.length}개`;
    } else now.textContent = '손을 보여 주세요';
    const t = this.train;
    if (!t) return;
    if (t.t0 === null) t.t0 = T;
    if (vis.length && (!t.last || T - t.last > .1)) { t.got.push(vector(vis.map((h) => h.kp))); t.last = T; }
    now.textContent = `녹화 중: ${animal(t.id).ko} ${t.got.length}`;
    if (T - t.t0 > config.learn.sampleSec) {
      try {
        const mine = JSON.parse(localStorage.getItem('shadowPoses') || '{}');
        (mine[t.id] = mine[t.id] || []).push(...t.got.map((v) => v.map((x) => +x.toFixed(3))));
        localStorage.setItem('shadowPoses', JSON.stringify(mine));
      } catch (e) { /* */ }
      let file = null;
      fetch(config.learn.file).then((r) => r.json()).then((j) => { file = j; }).catch(() => {}).finally(() => { loadLearned(file); this.trainCount(); });
      this.train = null;
    }
  }

  // 카메라 관절 → 화면 px (16:9 화면에 4:3 카메라: 가로를 맞추고 세로는 가운데 3/4). 가까울수록 조금 커짐
  screenHand(h) {
    if (!h || !h.kp) return null;
    const ys = (config.input.camW / config.input.camH) / (W / H);
    const pts = h.kp.map(([x, y]) => [x * W, (.5 + (y - .5) / ys) * H]);
    const c = this.center(pts);
    const s = 1 + (C.grow - 1) * h.near;
    const out = pts.map(([x, y]) => [c[0] + (x - c[0]) * s, c[1] + (y - c[1]) * s]);
    const hs = Math.hypot(out[9][0] - out[0][0], out[9][1] - out[0][1]) || 1;
    return { pts: out, hs, arm: [(out[0][0] - out[9][0]) / hs, (out[0][1] - out[9][1]) / hs], c, near: h.near, fade: h.fade };
  }

  center(P) {
    const ids = [0, 5, 9, 13, 17];
    return [ids.reduce((t, i) => t + P[i][0], 0) / 5, ids.reduce((t, i) => t + P[i][1], 0) / 5];
  }

  // ---- 탄생: 손 모양(한 손 또는 두 손)을 3초 버티면 동물이 된다 ----
  updateHold(dt, T) {
    const hands = this.input.visible(B.seen).map((h) => this.screenHand(h));
    if (!hands.length) { this.hold = Math.max(0, this.hold - dt * B.decay); this.prev = null; this.holdK = Math.min(1, this.hold / B.holdSec); return; }
    // 움직임: 모든 관절의 평균 이동 (손 크기/초)
    const all = hands.flatMap((h) => h.pts), hs = hands[0].hs;
    let v = 0;
    if (this.prev && this.prev.length === all.length) {
      for (let i = 0; i < all.length; i++) v += Math.hypot(all[i][0] - this.prev[i][0], all[i][1] - this.prev[i][1]);
      v = v / all.length / hs / Math.max(dt, 1e-3);
    } else v = 9;
    this.prev = all.map((q) => q.slice());
    const steady = v < B.steady && hands.every((h) => h.near < .7);
    this.hold = steady ? this.hold + dt : Math.max(0, this.hold - dt * B.decay);
    // 버티는 동안 매 순간 본 손 모양을 셈 → 가장 많이 본 모양으로 정함 (한순간 흔들려도 안 바뀜)
    if (!this.votes || this.hold === 0 || (!steady && this.hold < .3)) this.votes = {};
    if (steady) { const sh = shapeOf(this.input.visible(B.seen).map((h) => h.kp)); this.votes[sh] = (this.votes[sh] || 0) + dt; }
    this.holdK = Math.min(1, this.hold / B.holdSec);
    this.breath = [hands.reduce((t, h) => t + h.c[0], 0) / hands.length, hands.reduce((t, h) => t + h.c[1], 0) / hands.length];
    if (this.hold >= B.holdSec) this.birth(T, hands);
  }

  // 키보드(스페이스·엔터): 카메라가 안 되거나 인식이 어려울 때 부모가 대신. 손이 보이면 그 손, 없으면 대표 손 모양 하나로
  key(k) {
    if (this.state !== 'mirror' || params.train || (k !== ' ' && k !== 'Enter')) return;
    const T = this.p.millis() / 1000;
    let kps = this.input.visible(B.seen).map((h) => h.kp.map((q) => q.slice()));
    if (!kps.length) {
      kps = HINTS[Math.floor(T * 7) % HINTS.length].kps;   // 대표 손 모양 하나 (토끼·강아지·오리·새·사슴)
    }
    this.birth(T, kps.map((kp) => this.screenHand({ kp, near: 0, fade: 1 })), kps);
  }

  birth(T, hands, given = null) {
    const kps = given || this.input.visible(B.seen).map((h) => h.kp.map((q) => q.slice()));
    const r = classify(kps, this.aniMeta, given ? {} : { votes: this.votes });
    if (params.animal && this.ani[params.animal]) r.id = params.animal;
    const a = animal(r.id);
    // 손 모양을 그대로 멈춰 두고, 그 자리에서 동물로 변한다
    this.frozen = hands.map((h) => ({ pts: h.pts.map((q) => q.slice()), hs: h.hs, arm: h.arm.slice() }));
    const all = hands.flatMap((h) => h.pts);
    const xs = all.map((q) => q[0]), ys = all.map((q) => q[1]);
    this.breath = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
    this.aniSize = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * B.aniScale;
    this.bornT = T;
    this.holdK = 0;
    this.character = { animal: a.id, ko: a.ko, pose: r.pose, seed: r.seed, hands: kps.length, kp: kps, born: Date.now(),
      traits: traitsOf(a.id, this.moveStats, r.seed) };
    window.__character = this.character;
    if (this.onBorn) this.onBorn(a.id);   // 동화 재료를 미리 (이름 짓는 동안)
    setTimeout(() => sfx.bell(), B.morphSec * 850);
    this.state = 'born';
    const ms = B.morphSec * 1000;
    setTimeout(() => this.say(josa(a.ko, '이', '가') + ' 태어났어요'), ms * .85);
    setTimeout(() => this.askName(), ms * .85 + B.askSec * 1000);
  }

  askName() {
    this.state = 'naming';
    if (this.input) this.input.pause();
    this.caption.classList.remove('show');            // 자막 대신 입력창이 같은 자리에
    const el = this.nameInput;
    el.value = '';
    el.classList.add('on');
    el.focus();
    // 포커스를 놓쳐도 아무 키나 누르면 입력창으로
    this.keyGrab = () => { if (this.state === 'naming' && document.activeElement !== el) el.focus(); };
    window.addEventListener('keydown', this.keyGrab, true);
    el.onkeydown = (e) => {
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); this.setName(el.value.trim()); }
    };
  }

  setName(name) {
    const c = this.character, a = animal(c.animal);
    if (!name) name = a.names[c.seed % a.names.length];   // 비우면 시드로 임시 이름
    c.name = name;
    this.state = 'named';
    if (this.input) this.input.resume();
    sfx.name();
    this.nameInput.blur();
    this.nameInput.onkeydown = null;
    this.nameInput.classList.remove('on');
    window.removeEventListener('keydown', this.keyGrab, true);
    this.say(josa(name, '아', '야') + ', 반가워');
    try {
      const book = JSON.parse(localStorage.getItem('shadowBook') || '[]');
      book.push({ animal: c.animal, name, seed: c.seed, born: c.born, kp: c.kp, traits: c.traits });
      localStorage.setItem('shadowBook', JSON.stringify(book));
    } catch (e) { /* 저장이 막혀도 계속 */ }
    // 인사 뒤 동화로 (친구는 동화 속에서 그림자로 만듦)
    setTimeout(() => {
      this.caption.classList.remove('show');
      if (this.onNamed) this.onNamed({ animal: c.animal, name, seed: c.seed, traits: c.traits, born: c.born });
    }, B.greetSec * 1000);
  }

  say(text) {
    const el = this.caption;
    el.classList.remove('show');
    setTimeout(() => { el.textContent = text; el.classList.add('show'); }, 50);
  }

  draw(T) {
    const p = this.p, sh = this.sh, born = this.state !== 'mirror';
    let A = NONE, Bh = null, fadeA = 0, fadeB = 0, nearA = 0;
    if (born) {
      A = this.frozen[0]; Bh = this.frozen[1] || null; fadeA = 1; fadeB = 1;
    } else {
      const hs = this.input.hands.map((h) => this.screenHand(h));
      const vis = hs.filter(Boolean);
      if (vis[0]) { A = vis[0]; fadeA = vis[0].fade; nearA = vis[0].near; }
      if (vis[1]) { Bh = vis[1]; fadeB = vis[1].fade; }
    }
    p.shader(sh);
    sh.setUniform('uRes', [p.width * p.pixelDensity(), p.height * p.pixelDensity()]);
    sh.setUniform('uTime', T);
    sh.setUniform('uLight', this.light);
    sh.setUniform('uShadow', C.shadow);
    sh.setUniform('uCold', this.cold);
    sh.setUniform('uFiber', this.fiber);
    sh.setUniform('uColdS', [this.cold.width, this.cold.height]);
    sh.setUniform('uFiberS', [this.fiber.width, this.fiber.height]);
    sh.setUniform('uKp', A.pts.flat());
    sh.setUniform('uHand', [A.hs, nearA, fadeA, 0]);
    sh.setUniform('uArm', A.arm);
    const b = Bh || NONE;
    sh.setUniform('uKp2', b.pts.flat());
    sh.setUniform('uHand2', [b.hs, 0, fadeB, Bh ? 1 : 0]);
    sh.setUniform('uArm2', b.arm);
    sh.setUniform('uMode', born ? 2 : 0);
    sh.setUniform('uBreath', [this.breath[0], this.breath[1], born ? B.breath : 0]);
    sh.setUniform('uHold', born ? 0 : this.holdK);
    const id = this.character && this.character.animal;
    const tex = id && this.ani[id];
    sh.setUniform('uHasAni', tex ? 1 : 0);
    if (tex) {
      const m = this.aniMeta[id];
      sh.setUniform('uAni', tex);
      sh.setUniform('uAniRect', [this.breath[0], this.breath[1], this.aniSize / m.fill, m.range / m.n]);
    }
    sh.setUniform('uMorph', born ? Math.min(1, (T - this.bornT) / B.morphSec) : 0);
    p.rect(-p.width / 2, -p.height / 2, p.width, p.height);
  }

  // ---- 녹화 (?debug에서 R): 4초 동안 관절(두 손까지)을 JSON으로 → data/mock/에 넣으면 ?mock으로 재생 ----
  startRecord() {
    if (!this.input.ready) return;
    this.rec = { t0: null, frames: [], last: -1 };
  }

  recordFrame(T) {
    const r = this.rec;
    if (r.t0 === null) r.t0 = T;
    const k = Math.floor((T - r.t0) * 15);
    const vis = this.input.visible(.5);
    if (k !== r.last && vis.length) {
      r.last = k;
      const fix = (h) => h.raw.map((v) => [+v[0].toFixed(4), +v[1].toFixed(4)]);
      r.frames.push(vis[1] ? { kp: fix(vis[0]), kp2: fix(vis[1]) } : { kp: fix(vis[0]) });
    }
    if (T - r.t0 > 4) {
      const blob = new Blob([JSON.stringify({ fps: 15, frames: r.frames })], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'hand.json';
      a.click();
      this.rec = null;
    }
  }
}
