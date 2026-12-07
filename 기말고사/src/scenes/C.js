// C 장면: 랜덤 동화 6컷 그림책. 책장 넘기기(손짓·방향키·클릭), 참여 컷(줄거리마다 다른 손짓·스페이스)
// 첫 쪽은 그림자 극(하늘만 색, 풍경과 동물은 실루엣). 아이가 손바닥을 펴면 손 자리부터 수채 색이 번지고(딱 한 번),
// 그 뒤로는 모든 쪽이 수채화 동화. 둘째 쪽에서 아이가 책 위에 손 그림자로 친구를 만들고, 그 친구로 이야기가 이어짐
import { config } from '../config.js';
import { params } from '../params.js';
import { loadShader } from '../gl.js';
import { makeStory, remember, HOME, prologue, SEA_ONLY, attach } from '../story.js';
import { classify } from '../classify.js';
import { addStory, loadBook, saveBook } from '../book.js';
import { LEGS, WINGS } from '../legs.js';
import { WATER, swimming } from '../motion.js';
import { shapeOf } from '../shapes.js';
import { traitsOf } from '../traits.js';
import { pose, rigOf, G } from '../motion.js';
import { Gesture, Tuck, swipeOf, swipeHand } from '../gesture.js';
import { Input } from '../input.js';
import { Ghost } from '../ghost.js';
import { sfx, ambient, stopAmbient } from '../sound.js';

const SH = 'src/shaders/';
const DIR = 'assets/processed/story/';
const W = 1920, H = 1080;
const C = config.story;
const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
let handTurns = 0;   // 이번에 손으로 책장을 넘긴 횟수 (넘기기 안내를 언제까지 보여 줄지)
const step12 = (t) => Math.floor(t * 12) / 12;    // 캐릭터는 12fps 스톱모션
const ANIM = params.anim || config.story.anim || 'puppet';   // 동물 움직임: rig(다리·고개를 사진에서 돌림) | puppet(종이 인형)
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

// ---- 미리 불러오기: 탄생·이름 짓는 동안 그림과 셰이더를 준비해 두어 동화로 넘어갈 때 끊기지 않게 ----
const cache = {};
const get = (p, u) => cache[u] || (cache[u] = p.loadImage(u));
let shaders = null;
function getShaders(p) {
  if (!shaders) {
    shaders = Promise.all([
      loadShader(p, SH + 'quad.vert', SH + 'sceneC.frag', [SH + 'lib.glsl']),
      loadShader(p, SH + 'actor.vert', SH + 'actor.frag'),
      loadShader(p, SH + 'actor.vert', SH + 'mono.frag'),
    ]);
  }
  return shaders;
}
// 그림을 GPU에 한 번 올려 두고 셰이더도 한 번 써 둠 (처음 그릴 때 멈칫하지 않게)
let warmFb = null;
function warm(p, imgs, shs = []) {
  if (!warmFb) warmFb = p.createFramebuffer({ width: 8, height: 8, density: 1 });
  warmFb.begin();
  p.push();
  for (const im of imgs) if (im) p.image(im, -4, -4, 8, 8);
  for (const sh of shs) { p.shader(sh); p.rect(-4, -4, 8, 8); p.resetShader(); }
  p.pop();
  warmFb.end();
}
// 천천히 올리기: 한 프레임에 하나씩 (이름 짓는 동안 화면·글자 입력이 끊기지 않게)
const warmQ = [];
let warmOn = false;
function warmSlow(p, items) {
  warmQ.push(...items);
  if (warmOn) return;
  warmOn = true;
  const step = () => {
    const it = warmQ.shift();
    if (!it) { warmOn = false; return; }
    try { if (it.isShader) warm(p, [], [it.sh]); else warm(p, [it]); } catch (e) { /* */ }
    setTimeout(() => requestAnimationFrame(step), 50);
  };
  requestAnimationFrame(step);
}
const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
// ---- 글 자리: 동화책처럼 그림 속 빈 곳(하늘, 트인 곳)에 글을 놓음 ----
// 후보 (화면 0~1: x, y, 폭, 높이, 정렬, 덜 좋아하는 정도)
// 가운데는 피하고 양옆 위주
const SPOTS = [
  [.06, .08, .34, .24, 'left', 0], [.6, .08, .34, .24, 'right', .03],
  [.06, .3, .3, .22, 'left', .12], [.64, .3, .3, .22, 'right', .14],
  [.06, .68, .32, .2, 'left', .35], [.62, .68, .32, .2, 'right', .37],
];
// 그림을 작게 읽어 둠 (빈 곳·밝기 판단용)
function small(img) {
  const c = document.createElement('canvas');
  c.width = 96; c.height = 54;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img.canvas || img.elt || img, 0, 0, 96, 54);
  return g.getImageData(0, 0, 96, 54).data;
}
// 한 줄에 너무 길지 않게, 띄어쓰기에서 나눔 (문장이 끝나면 새 줄)
function lines(text, max) {
  const out = [];
  for (const sent of text.split(/(?<=[.!?…"])\s+/)) {
    let cur = '';
    for (const w of sent.split(' ')) {
      if (cur && (cur + ' ' + w).length > max) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w;
    }
    if (cur) {
      // 마지막 줄이 너무 짧으면(한두 단어) 앞줄에 붙임
      if (out.length && cur.length <= 6 && !/[.!?…"]$/.test(out[out.length - 1])) out[out.length - 1] += ' ' + cur;
      else out.push(cur);
    }
  }
  return out;
}

const placesOf = (id) => Object.keys(HOME).filter((w) => HOME[w].includes(id)).flatMap((w) => [w, w + '_b']);
const placeFiles = (k) => [`${DIR}worlds/${k}_back.webp`, `${DIR}worlds/${k}_front.webp`, `${DIR}worlds/${k}_depth.webp`];
const COMMON = [`${DIR}worlds/frame.webp`, `${DIR}rose_a.webp`, `${DIR}rose_b.webp`, ...[0, 1, 2, 3].map((i) => `${DIR}leaf_0${i}.webp`)];

// 동물이 태어나면 부름: 그 동물 그림, 공통 재료, 셰이더, 사는 세계(기본 장소만).
// 한 장씩 조금 쉬어 가며 읽고, GPU에도 한 프레임에 하나씩 올림 → 이름 짓는 동안 버벅이지 않게.
// (나머지 장소는 동화가 시작될 때 loadArt가 읽음)
export async function preloadStory(p, id) {
  try {
    const homes = Object.keys(HOME).filter((w) => HOME[w].includes(id) && w !== 'moon');
    const urls = [...COMMON, `${DIR}animals/${id}.webp`, ...homes.flatMap(placeFiles)];
    const shs = await getShaders(p);
    warmSlow(p, shs.map((sh) => ({ isShader: true, sh })));
    for (const u of urls) {
      const im = await get(p, u);
      warmSlow(p, [im]);
      await pause(120);
    }
  } catch (e) { /* 미리 못 불러도 동화 때 다시 불러옴 */ }
}

export class SceneC {
  constructor(p, input = null) {
    this.p = p;
    this.input = input;
    this.img = {};
    this.page = 0;
    this.turn = 0;         // 0이면 멈춤, 0~1 넘기는 중
    this.t0 = 0;           // 이 쪽이 열린 시각
    this.jumpAt = -9;      // 참여 컷에서 뛰어오른 시각
    this.jumped = false;
    this.reveal = 0;
    this.fade = 1;
    this.done = false;
    this.swipe = [];
    this.cool = 0;
    this.gest = new Gesture();
    this.bloom = null;     // 색이 번지기 시작한 자리와 시각
    this.glim = 0;         // 손 둘레에 색이 비치는 세기
    this.hand = null;      // 손 위치 (화면 0~1)
    this.prevPage = 0;
    this.mode = this.newMode();
  }

  newMode() { return { done: false, pick: null, k: { fist: 0, open: 0 }, tuck: 0, found: new Set(), dwell: {}, fx: [], lamp: null, targets: null }; }

  // ch: { animal, name, seed, born }. o.story가 있으면 그 동화를 다시 (도감에서)
  async load(ch, o = {}) {
    const p = this.p;
    this.ch = ch || { animal: params.animal || 'rabbit', name: params.name || '보리', seed: params.seed || 7 };
    let book = [];
    try { book = JSON.parse(localStorage.getItem('shadowBook') || '[]'); } catch (e) { /* 없음 */ }
    // 개발용 주소(?seed)에서는 최근 기록을 쓰지 않아 같은 주소면 늘 같은 이야기
    const dev = params.seed != null;
    this.opts = { book, world: params.world, plot: params.plot, recent: dev ? [] : undefined };
    this.story = o.story || makeStory(this.ch, { ...this.opts, friend: this.ch.friend });
    this.dev = dev;
    this.replay = !!o.story;
    const s = this.story;
    // 처음 읽는 동화: 머리말(사는 곳) → 친구 만들기 쪽 → (친구가 생기면) 제목과 6컷
    this.pre = !o.story && config.friend.make && !params.nofriend;
    if (this.pre) {
      this.s0 = s;
      this.pro = prologue(this.ch, s);
      this.pages = [
        { pro: 'open', beat: 'wait', place: s.world, light: 'morning', text: this.pro.open },
        { pro: 'friend', beat: 'together', place: s.world, light: 'day', text: this.pro.wish },
      ];
      this.made = null;      // 아이가 만든 친구 { animal, seed, t }
      this.fpi = 1;          // 친구가 나타나는 쪽 번호
      this.fhold = 0;        // 친구 그림자를 버틴 시간
    } else {
      this.pages = this.storyPages(s);
    }
    try { this.aniMeta = await (await fetch('assets/processed/animals/animals.json')).json(); } catch (e) { this.aniMeta = {}; }
    // 동화는 1배 해상도로 (그림 재료가 1920이라 화질 차이 없이 레티나에서 4배 가벼움)
    p.pixelDensity(C.dpr);
    const [sh, ash, msh] = await getShaders(p);
    this.sh = sh; this.ash = ash; this.msh = msh;
    this.J = 0;   // 실루엣 → 수채화 전환이 일어나는 쪽 (첫 쪽)
    // ?mock: 녹화된 손으로 (카메라 없이). 장면만 띄운 개발용이면 입력을 따로 만듦
    if (params.mock) {
      if (!this.input) this.input = new Input(p);
      try { this.mock = await (await fetch(params.mockFile || config.sceneA.mock)).json(); } catch (e) { this.mock = null; }
    }
    this.places = {};
    await this.loadArt(s);
    const extra = await Promise.all([`${DIR}rose_a.webp`, `${DIR}rose_b.webp`, ...[0, 1, 2, 3].map((i) => `${DIR}leaf_0${i}.webp`)].map((u) => get(p, u)));
    this.img.petals = extra.slice(0, 2);
    this.img.leaves = extra.slice(2);
    // 발밑 그림자 (부드러운 타원 텍스처)
    const g = p.createGraphics(256, 64);
    const ctx = g.drawingContext;
    const grd = ctx.createRadialGradient(128, 32, 4, 128, 32, 120);
    grd.addColorStop(0, 'rgba(60,48,32,.55)');
    grd.addColorStop(1, 'rgba(60,48,32,0)');
    ctx.setTransform(1, 0, 0, .25, 0, 24);
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 256, 256);
    this.img.shadow = g;
    // 부드러운 흰 점 (먼지·물보라·반짝이)
    const d = p.createGraphics(64, 64);
    const dc = d.drawingContext;
    const dg = dc.createRadialGradient(32, 32, 2, 32, 32, 30);
    dg.addColorStop(0, 'rgba(255,255,255,1)');
    dg.addColorStop(1, 'rgba(255,255,255,0)');
    dc.fillStyle = dg;
    dc.fillRect(0, 0, 64, 64);
    this.img.dot = d;
    const opt = { format: p.UNSIGNED_BYTE, depth: false, antialias: true };
    this.fbA = p.createFramebuffer(opt);
    this.fbB = p.createFramebuffer(opt);
    this.cur = this.fbA;
    this.prev = this.fbB;
    // 깊이 그림 (실루엣용), 손 그림자
    this.curS = p.createFramebuffer({ ...opt, density: C.dpr * .5 });   // 깊이는 반 해상도면 충분
    this.prevS = p.createFramebuffer({ ...opt, density: C.dpr * .5 });
    this.fbH = p.createFramebuffer({ ...opt, width: 960, height: 540, density: 1 });
    this.text = document.getElementById('storyText');
    this.ghost = new Ghost(this.text.parentElement);   // 머뭇거리면 그림자 손이 먼저 해 보임
    this.page = Math.min(this.pages.length - 1, params.page || 0);
    this.t0 = -1;
    if (params.still) this.reveal = 1;
    if (!this.dev && !this.replay && !this.pre) remember(s.plot, s.event);
    this.onKey = (e) => { if (e.key === ' ' || e.key.startsWith('Arrow')) e.preventDefault(); this.key(e.key); };
    this.onClick = () => {
      if (this.pages[this.page].join && !this.jumped) this.jump();
      else this.next();
    };
    window.addEventListener('keydown', this.onKey);
    p.canvas.addEventListener('click', this.onClick);
    window.__story = s;
  }

  storyPages(s) {
    const last = s.cuts.length - 1;
    const list = [{ ...s.cuts[0], title: true, beat: 'wait' }];
    s.cuts.forEach((c, i) => {
      list.push({ ...c, blanket: C.blanket && i === last && c.beat === 'sleep', forkOpts: c.fork ? s.fork : null });
      // 갈림길: 둘째 컷 뒤에
      if (i === 1 && s.choice) {
        const q = s.choice;
        list.push({ choice: q, beat: 'wait', place: q.place, light: q.light, mirror: q.mirror, text: q.ask, giant: !!q.giant });
      }
    });
    // 손 놀이 한두 개: 장소·시간에 맞는 것 중 이야기마다 다르게 (반딧불·비눗방울·안개·쓰다듬기)
    if (C.plays.on) {
      let sd = ((this.ch.seed >>> 0) ^ (Date.now() / 1000 | 0)) >>> 0;
      const rnd = () => { sd = (Math.imul(sd, 1103515245) + 12345) >>> 0; return sd / 4294967296; };
      const free = list.map((q, i) => i).filter((i) => i > 1 && i < list.length - 1 && !list[i].title && !this.modeOf(list[i]) && !list[i].join && !list[i].giant && !list[i].pro);
      const fit = (q) => {
        const pl = q.place || '', lt = q.light || 'day';
        const k = [];
        if ((lt === 'night' || lt === 'dusk') && !/^(ice|moon)/.test(pl)) k.push('fireflies');   // 남극·달나라엔 반딧불 없음
        if (/^(pond|sea)/.test(pl)) k.push('bubbles');
        if (!/^moon/.test(pl) && lt !== 'night' && /^(forest|meadow)/.test(pl)) k.push('fog');
        if (['together', 'ready', 'meet', 'look', 'roam'].includes(q.beat)) k.push('pat');   // 길이 막힌 쪽(wait)에선 쓰다듬지 않음
        return k;
      };
      const n = rnd() < C.plays.two ? 2 : 1, used = new Set();
      for (let c = 0; c < n && free.length; c++) {
        const i = free.splice(Math.floor(rnd() * free.length), 1)[0];
        const ks = fit(list[i]).filter((k) => !used.has(k));
        if (!ks.length) { c--; if (!free.length) break; continue; }
        const k = ks[Math.floor(rnd() * ks.length)];
        used.add(k);
        list[i].play = k;
      }
    }
    for (const q of list) if (q.play) q.mirror = false;
    { const ig = list.findIndex((q) => q.play === 'igloo'); if (ig >= 0) for (const q of list.slice(ig + 1)) if (q.place === list[ig].place) { q.iglooDone = true; q.mirror = false; } }
    if (params.play) for (const q of list.slice(1)) if (!q.choice && !q.lamp && !q.blanket && !q.join) q.play = params.play;   // 검수용: 손 놀이를 모든 쪽에
    // 별 조각: 손 놀이가 없는 쪽 하나에 숨김 (다시 보기에서는 없음)
    if (C.stars && !this.replay) {
      const ok = list.map((q, i) => i).filter((i) => i > 0 && !list[i].title && !this.modeOf(list[i]) && !list[i].join && !list[i].giant);
      if (ok.length) {
        const sd = (this.ch.seed >>> 0) % 997;
        const q = list[ok[sd % ok.length]];
        q.star = { x: W * (.16 + .68 * ((sd * 37) % 100) / 100), y: G - 140 - 260 * ((sd * 61) % 100) / 100 };
      }
    }
    return list;
  }

  // 보물 상자에서 별 조각 하나 (액자 모퉁이로)
  giveStar(at) {
    if (!this.dev) { try { localStorage.setItem('shadowStars', String((+localStorage.getItem('shadowStars') || 0) + 1)); } catch (e) { /* */ } }
    const v = this.view;
    if (!v) return;
    const fly = document.createElement('div');
    fly.className = 'star-fly';
    fly.style.left = (((at.x - W / 2) * v.z + v.cam.x + W / 2) / W) * 100 + '%';
    fly.style.top = (((at.y - 120 - H / 2) * v.z + v.cam.y + H / 2) / H) * 100 + '%';
    document.getElementById('book').appendChild(fly);
    requestAnimationFrame(() => requestAnimationFrame(() => fly.classList.add('go')));
    setTimeout(() => fly.remove(), 2600);
  }

  // 별 조각 줍기: 액자 모퉁이로 날아가 쏙 (모은 수는 이 브라우저에 쌓임 → 도감 별자리)
  collectStar() {
    if (this.starGot || !this.starAt) return;
    this.starGot = { t: this.now };
    sfx.found();
    if (!this.dev) {
      try { localStorage.setItem('shadowStars', String((+localStorage.getItem('shadowStars') || 0) + 1)); } catch (e) { /* */ }
    }
    const fly = document.createElement('div');
    fly.className = 'star-fly';
    fly.style.left = this.starAt[0] * 100 + '%';
    fly.style.top = this.starAt[1] * 100 + '%';
    document.getElementById('book').appendChild(fly);
    requestAnimationFrame(() => requestAnimationFrame(() => fly.classList.add('go')));
    setTimeout(() => fly.remove(), 2600);
  }

  // 이 쪽에서 하는 손 놀이 (한 쪽에 하나만): 갈림길 / 등불 / 이불 덮기
  modeOf(pg) { return pg.forkOpts && pg.forked == null ? 'fork' : pg.choice ? 'choice' : pg.lamp ? 'lamp' : pg.blanket ? 'blanket' : pg.play || null; }

  // ---------- 손 놀이 ----------
  // 갈림길: 주먹이면 숨어서 지켜보고, 손바닥이면 인사 (0.6초 쥐거나 펴고 있어야 정해짐)
  choose(which) {
    const pg = this.pages[this.page], m = this.mode;
    if (!pg.choice || m.done) return;
    m.pick = which;
    m.done = true;
    m.t = this.now;
    pg.text = pg.choice[which];
    this.setText(true);
    if (which === 'open') sfx.hop(); else sfx.poke();
    sfx.name();
  }

  // 등불: 숨은 것을 다 찾으면 어둠이 걷힘
  lampFound(i) {
    const m = this.mode;
    if (m.found.has(i)) return;
    m.found.add(i);
    m.fx.push({ type: 'sparkle', key: i, t: this.now });
    sfx.found();
    if (m.found.size >= (m.targets || []).length && (m.targets || []).length) {
      m.done = true;
      m.t = this.now;
      const pg = this.pages[this.page];
      if (pg.found) pg.text = pg.found;
      this.setText(true);   // 안내 줄 지움
      setTimeout(() => sfx.bloom(), 400);
    }
  }

  // 갈림길에서 길을 고름 → 그 길의 장면을 다음 쪽으로 끼워 넣고 넘어감
  async pickFork(i) {
    const pg = this.pages[this.page], m = this.mode;
    if (!pg.forkOpts || pg.forked != null || m.done) return;
    m.done = true; m.t = this.now; m.pick = i;
    pg.forked = i;
    const r = pg.forkOpts[i];
    sfx.bell();
    pg.text = `${attach(this.ch.name, '은')} ${attach(r.name, '으로')} 가기로 했어요!`;
    this.setText(true);
    this.pages.splice(this.page + 1, 0, { ...r });
    await this.loadArt(this.story);
    const at = this.page;
    setTimeout(() => { if (this.page === at && this.turn === 0) this.flip(1); }, 1800);
  }

  // 부모가 넘기면(→·클릭) 그 쪽 놀이를 마저 끝냄
  finishMode(md) {
    const m = this.mode;
    if (md === 'fork') { this.pickFork(Math.random() < .5 ? 0 : 1); return; }
    if (md === 'choice') this.choose('open');
    if (md === 'lamp') (m.targets || []).forEach((t, i) => this.lampFound(i));
    if (md === 'blanket') m.auto = true;
    if (md === 'treasure') {   // 부모가 넘기면: 상자가 나와 열린 채로
      if (!m.spot) m.spot = { x: W * .5, y: G - 20 };
      if (!m.items) m.items = [];
      if (!m.tFound) m.tFound = this.now - 1.2;
      if (!m.opened) { m.opened = this.now; this.giveStar(m.spot); }
    }
    if (md === 'storm') { if (!m.items) m.items = []; if (!m.cloud) m.cloud = { x0: W * .5 }; m.push = 1; }
    if (C.plays[md]) this.playDone();
  }

  // 손 놀이 끝: 마무리 한 줄 + 반짝
  playDone() {
    const m = this.mode, pg = this.pages[this.page];
    if (m.ig) this.iglooAt = m.ig.x;
    if (m.done) return;
    m.done = true; m.t = this.now;
    const line = C.plays[pg.play].done;
    if (line && !pg.text.includes(line.slice(0, 6))) pg.text = `${pg.text} ${line.replace('{name}', attach(this.ch.name, '이'))}`.trim();
    this.setText(true);
    setTimeout(() => sfx.bloom(), 300);
  }

  // 손(화면 0~1) → 그림 좌표
  toWorld(h) {
    const v = this.view;
    if (!h || !v) return null;
    return [(h[0] * W - W / 2 - v.cam.x) / v.z + W / 2, (h[1] * H - H / 2 - v.cam.y) / v.z + H / 2];
  }

  playMode(md, dt) {
    const m = this.mode, hold = this.gest.hold, hand = this.hand;
    if (md === 'fork') {
      // 갈림길: 손을 화면 왼쪽이나 오른쪽에 잠깐 대면 그 길로. 아무도 안 고르면 한참 뒤 무작위로
      m.ft = (m.ft || 0) + dt;
      const side = hand ? (hand[0] < .42 ? 0 : hand[0] > .58 ? 1 : null) : null;
      m.fhold = side != null && side === m.side ? (m.fhold || 0) + dt : 0;
      m.side = side;
      if (side != null && m.fhold > C.forkHold) this.pickFork(side);
      else if (!hand && m.ft > C.forkWait) this.pickFork(Math.random() < .5 ? 0 : 1);
    }
    if (md === 'choice') {
      m.k = { fist: Math.min(1, hold.fist / C.choiceSec), open: Math.min(1, hold.open / C.choiceSec) };
      if (hold.fist >= C.choiceSec) this.choose('fist');
      else if (hold.open >= C.choiceSec) this.choose('open');
    }
    if (md === 'lamp') {
      m.lamp = hand;
      if (hand && m.targets) {
        m.targets.forEach((t, i) => {
          if (m.found.has(i)) return;
          const d = Math.hypot((hand[0] - t[0]) * 1.78, hand[1] - t[1]);
          m.dwell[i] = d < C.lampR * .9 ? (m.dwell[i] || 0) + dt : 0;
          if (m.dwell[i] > .35) this.lampFound(i);
        });
      }
    }
    if (C.plays[md] && this.view) this.playStep(md, dt);
    if (md === 'blanket') {
      // 손을 위에서 아래로 내리는 만큼 (옆으로 크게 움직이면 안 셈 → 책장 넘기기와 구분)
      if (!m.tk) m.tk = new Tuck(C.tuckDist);
      m.tuck += m.tk.update(hand);
      if (!m.auto && m.tuck > C.tuckGo) m.auto = 'hand';   // 한 번 분명하게 내리면 나머지는 저절로 끝까지 덮임
    }
  }

  // ---- 새 손 놀이 ----
  // 반딧불 잡기: 떠다니는 반딧불에 손을 대면 주인공 곁으로 모임 / 비눗방울 터뜨리기: 물에서 올라오는 방울을 톡
  // 안개 걷기: 손으로 문질러 안개를 닦음 / 쓰다듬기: 펴진 손바닥을 주인공 위에 올려 두면 하트가 하나씩, 네 개면 기뻐 깡충
  playStep(md, dt) {
    const m = this.mode, P = C.plays[md], hw = this.toWorld(this.hand), T = this.now, pg = this.pages[this.page];
    const pts = (this.handPts || []).map((q) => this.toWorld(q));
    const near = (x, y, r) => pts.some((q) => Math.hypot(q[0] - x, q[1] - y) < r);          // 손 어디든 닿으면
    const nearK = (x, y, r) => Math.max(0, ...pts.map((q) => 1 - Math.hypot(q[0] - x, q[1] - y) / r));
    const R = (i) => ((Math.sin((this.ch.seed + this.page * 7 + i) * 91.7) * 43758.5) % 1 + 1) % 1;
    if (!m.items) this.initPlay(md);
    if (md === 'fireflies') {
      for (const f of m.items) {
        if (f.got >= 0) continue;
        f.x += Math.sin(T * .7 + f.ph) * 40 * dt; f.y += Math.cos(T * .9 + f.ph * 1.3) * 30 * dt;
        if (near(f.x, f.y, P.r)) { f.got = T; m.count++; sfx.poke(); }
      }
      if (m.count >= P.n) this.playDone();
    }
    if (md === 'bubbles') {
      m.spawn = (m.spawn || 0) - dt;
      if (m.spawn <= 0 && m.items.filter((b) => !b.pop).length < 5) {
        m.spawn = .7 + R(m.items.length) * .6;
        m.items.push({ x: W * (.2 + .6 * R(m.items.length + 11)), y: G - 20, s: 100 + 60 * R(m.items.length + 5), ph: R(m.items.length) * 6, t0: T, pop: 0 });
      }
      for (const b of m.items) {
        if (b.pop) continue;
        b.y -= 55 * dt; b.x += Math.sin(T * 1.6 + b.ph) * 30 * dt;
        if (b.y < 120) b.pop = -T;                 // 너무 높이 가면 그냥 사라짐
        else if (near(b.x, b.y, b.s * .5 + P.r)) { b.pop = T; m.count++; sfx.poke(); }
      }
      m.items = m.items.filter((b) => !b.pop || T - Math.abs(b.pop) < 1);
      if (m.count >= P.n) this.playDone();
    }
    if (md === 'fog') {
      for (const f of m.items) { const k = nearK(f.x, f.y, P.r); if (k > 0) f.a = Math.max(0, f.a - dt * 2.2 * k); }
      const left = m.items.reduce((s, f) => s + f.a, 0) / m.items.length;
      m.count = 1 - left;
      if (left < 1 - P.n) { this.playDone(); }
    }
    if (md === 'treasure') {
      // 손이 보물에 가까울수록 반짝임이 커짐 → 가까이 머물면 상자가 쑥 → 주먹 쥐었다 펴면(또는 손바닥을 한참 펴면) 열림
      if (!m.spot && !this.settled()) return;
      if (!m.spot) {   // 보물 자리: 주인공·친구와 떨어진 곳 (동물 뒤에 가려지지 않게)
        const busy = [this.heroPat && this.heroPat.x, this.friendAt].filter((v) => v != null);
        const cand = [.26, .36, .46, .56, .66, .76].map((f) => W * f);
        cand.sort((a2, b2) => Math.min(...busy.map((v) => Math.abs(v - b2)), 1e9) - Math.min(...busy.map((v) => Math.abs(v - a2)), 1e9));
        m.spot = { x: cand[Math.floor(R(1) * 2)], y: G - 20 };
      }
      m.heat = hw ? Math.max(0, 1 - Math.hypot(hw[0] - m.spot.x, (hw[1] - m.spot.y) * 1.4) / 760) : Math.max(0, (m.heat || 0) - dt);
      if (!m.tFound) {
        m.tDwell = m.heat > .82 ? (m.tDwell || 0) + dt : Math.max(0, (m.tDwell || 0) - dt * .5);
        if (m.tDwell > .5) { m.tFound = T; sfx.found(); this.setText(true); }
      } else if (!m.opened && T - m.tFound > 1.2) {
        const acts = this.gestActs || new Set();
        if (acts.has('fistopen') || this.gest.hold.open > 1.6) { m.opened = T; sfx.bell(); this.giveStar(m.spot); this.playDone(); }
      }
    }
    if (md === 'storm') {
      // 손을 좌우로 흔들 때마다 바람이 '휘익' → 먹구름이 밀려나며 작아짐
      if (!m.cloud) { m.cloud = { x0: this.heroPat ? this.heroPat.x + 80 : W * .5 }; m.push = 0; m.dir = 0; m.ext = null; }
      if (this.hand) {
        const x = this.hand[0];
        if (m.ext == null) m.ext = x;
        const d = x - m.ext;
        if (Math.abs(d) > .06) {
          const s = Math.sign(d);
          if (m.dir && s !== m.dir) { m.push = Math.min(1, m.push + 1 / P.n); m.gust = T; sfx.page(); }
          m.dir = s; m.ext = x;
        } else if (m.dir && (x - m.ext) * m.dir > 0) m.ext = x;
      }
      m.count = m.push;
      if (m.push >= 1) this.playDone();
    }
    if (md === 'stones') {
      // 반짝이는 자리에 손을 잠깐 대면 연잎이 퐁 → 주인공이 그 연잎으로 깡충
      if (!m.stones) {
        const wt = WATER[pg.place] || { y: G - 100, x0: 300, x1: 1600 };
        m.stones = [...Array(P.n)].map((_, i) => ({ x: wt.x0 + 120 + (wt.x1 - wt.x0 - 240) * (i + .5) / P.n, y: wt.y + 40 + (i % 2) * 26, at: -1 }));
        m.k = 0; m.dw = 0;
      }
      const s = m.stones[m.k];
      if (s) {
        m.dw = near(s.x, s.y, P.r) ? m.dw + dt : 0;
        if (m.dw > .3) { s.at = T; m.k++; m.dw = 0; sfx.hop(); }
      }
      m.count = m.k;
      if (m.k >= P.n && T - m.stones[P.n - 1].at > .8) this.playDone();
    }
    if (md === 'igloo') {
      // 반짝이는 자리에 손을 잠깐 대면 얼음 블록 한 줄이 쌓임 (아래 줄부터) → 다 쌓으면 이글루
      if (!m.ig && !this.settled()) return;   // 동물들이 이 쪽에서 자리를 잡은 뒤에 고름 (걸어 들어오는 중이면 겹침)
      if (!m.ig) {
        const busy = [this.heroPat && this.heroPat.x, this.friendAt].filter((v) => v != null);
        // 화면에 다 보이는 자리 중에서 (카메라가 확대·이동해도 이글루가 잘리지 않게) 동물과 가장 먼 곳
        const v = this.view, sx = (x) => v ? ((x - W / 2) * v.z + v.cam.x + W / 2) / W : x / W;
        let cand = [.24, .3, .36, .43, .5, .57, .64, .7, .76].map((f) => W * f).filter((x) => sx(x) > .24 && sx(x) < .76);
        if (!cand.length) cand = [W * .5];
        cand.sort((a2, b2) => Math.min(...busy.map((q) => Math.abs(q - b2)), 1e9) - Math.min(...busy.map((q) => Math.abs(q - a2)), 1e9));
        m.ig = { x: cand[0], y: G - 6, w: 560, k: 0, at: [], dw: 0 };
      }
      const ig = m.ig, h = ig.w * .76, n = P.n;
      if (ig.k < n) {
        const sy = ig.y - h * (ig.k + .5) / n, sx = ig.x + (ig.k % 2 ? 1 : -1) * ig.w * (.22 - .12 * ig.k / n);
        ig.spot = [sx, sy];
        ig.dw = near(sx, sy, P.r) ? ig.dw + dt : 0;
        if (ig.dw > .3) { ig.at.push(T); ig.k++; ig.dw = 0; sfx.poke(); }
      }
      m.count = ig.k;
      if (ig.k >= n && T - ig.at[n - 1] > .6) this.playDone();
    }
    if (md === 'pat') {
      // 손을 주인공 위(넉넉하게)에 올려 두면: 0.5초마다 하트 하나, 네 개면 끝
      // 손바닥을 앞으로 기울이면 손가락이 짧아 보여 '펴짐'이 잘 안 잡혀서, 주먹만 아니면 됨. 손바닥이나 손끝 어디든 닿으면
      const h = this.heroPat;
      const fist = this.gest && this.gest.hold.fist > .1;
      const inside = (q) => h && Math.abs(q[0] - h.x) < h.w * P.reach && q[1] > h.y - h.h * P.above && q[1] < h.y + 140;
      const on = !!(!fist && h && pts.some(inside));
      m.on = on;
      m.rub += ((on ? 1 : 0) - m.rub) * Math.min(1, dt * (on ? 5 : 2));   // 손이 닿아 있는 정도 (주인공 반응)
      if (on) {
        m.warm += dt;
        if (m.warm >= P.sec) { m.warm = 0; m.n++; m.hearts.push({ x: h.x + (m.n % 2 ? -1 : 1) * 30, y: h.y - h.h * 1.05, t: T, s: 1.3 }); sfx.hop(); }
      } else m.warm = Math.max(0, m.warm - dt * .5);
      m.count = m.n;
      if (m.n >= P.n) this.playDone();
    }
  }

  // 갈림길: 왼쪽·오른쪽 가장자리에 따뜻한 빛. 손을 댄 쪽이 차오르고, 고르면 그쪽만 남음
  drawFork(pg) {
    const p = this.p, dot = this.img.dot, m = this.mode, T = this.now;
    if (!dot) return;
    for (const i of [0, 1]) {
      const picked = pg.forked != null;
      if (picked && pg.forked !== i) continue;
      const on = picked ? 1 : m.side === i ? Math.min(1, (m.fhold || 0) / C.forkHold) : 0;
      const pl = .5 + .5 * Math.sin(T * 2.4 + i * 3);
      const a = picked ? 200 * Math.max(0, 1 - (T - m.t) / 1.8) : 60 + 30 * pl + 150 * on;
      const x = i ? W * .9 : W * .1, sz = 760 + 160 * on;
      p.tint(255, 226, 170, a); p.image(dot, x - sz / 2, G - 300 - sz / 2, sz, sz);
    }
    p.noTint();
  }

  // 밤하늘 별: 나무·언덕이 없는 하늘 자리에만 (깊이 그림이 비어 있는 곳), 크기 제각각, 천천히 반짝
  nightStars(place, seed) {
    const p = this.p, dot = this.img.dot, T = this.now;
    if (!dot) return;
    if (!place.stars) {
      const R = (i) => ((Math.sin((i + 1) * 127.1 + 3.7) * 43758.5) % 1 + 1) % 1;
      place.stars = [];
      for (let i = 0; i < 220 && place.stars.length < 34; i++) {
        const x = W * (.03 + .94 * R(i)), y = H * (.04 + .5 * R(i + 400) ** 1.3);
        const k = (Math.floor(y / H * 54) * 96 + Math.floor(x / W * 96)) * 4;
        if (place.sd && (place.sd[k] > 12 || (place.sf && place.sf[k + 3] > 12))) continue;   // 나무·언덕·앞 풀 위는 건너뜀
        place.stars.push({ x, y, s: 16 + 22 * R(i + 900) ** 2, ph: R(i + 77) * 6.28, sp: .6 + 1.4 * R(i + 33) });
      }
    }
    // 수채 그림책의 밤하늘은 옅어서, 흰 별 대신 따뜻한 금빛 별 + 은은한 빛무리 (옅은 하늘에서도 보이게)
    for (const st of place.stars) {
      const tw = .6 + .4 * Math.sin(T * st.sp + st.ph);
      p.tint(255, 214, 120, 95 * tw); p.image(dot, st.x - st.s * 1.8, st.y - st.s * 1.8, st.s * 3.6, st.s * 3.6);
      p.tint(255, 226, 140, 200 + 55 * tw); p.image(dot, st.x - st.s / 2, st.y - st.s / 2, st.s, st.s);
      p.tint(255, 252, 232, 255); p.image(dot, st.x - st.s * .25, st.y - st.s * .25, st.s * .5, st.s * .5);
    }
    p.noTint();
  }

  // 동물들이 이 쪽에서 자리를 잡았나 (주인공이 걸어 들어와 멈춘 뒤)
  settled() { return this.heroPat && this.heroPat.page === this.page && this.turn === 0 && this.now - (this.heroMoveAt || 0) > C.settleSec; }

  // 손 놀이 준비 (안개 조각·반딧불 자리 등). 그 쪽이 그려지는 순간 바로 → 배경과 같이 나타남
  initPlay(md) {
    const m = this.mode, P = C.plays[md];
    if (!P || m.items) return;
    const R = (i) => ((Math.sin((this.ch.seed + this.page * 7 + i) * 91.7) * 43758.5) % 1 + 1) % 1;
    if (md === 'fireflies') m.items = [...Array(P.n + 2)].map((_, i) => ({ x: W * (.15 + .7 * R(i)), y: G - 150 - 330 * R(i + 9), ph: R(i + 3) * 6, got: -1 }));
    if (md === 'bubbles') m.items = [];
    if (md === 'fog') m.items = [...Array(28)].map((_, i) => ({ x: W * (.08 + .84 * (i % 7) / 6) + (R(i) - .5) * 80, y: G - 60 - 360 * Math.floor(i / 7) / 3 + (R(i + 5) - .5) * 60, a: 1, s: 330 + 120 * R(i + 2) }));
    if (md === 'pat') { m.items = []; m.hearts = []; m.n = 0; m.warm = 0; m.rub = 0; }
    if (md === 'treasure' || md === 'storm' || md === 'stones' || md === 'igloo') m.items = [];
    m.count = 0;
  }

  // 손 놀이 그림 (그림 좌표, 색 그림에만)
  drawPlay(md, pg, layer = 'front') {
    const p = this.p, m = this.mode, dot = this.img.dot, T = this.now, P = C.plays[md];
    if (!m.items) this.initPlay(md);
    if (!m.items) return;
    if (md === 'fireflies') {
      const hp = this.heroPat;
      m.items.forEach((f, i) => {
        let x = f.x, y = f.y;
        if (f.got >= 0 && hp) {   // 잡히면 주인공 둘레로 날아가 빙글
          const k = ease((T - f.got) / 1.2), ang = T * .8 + i * 1.3;
          const tx = hp.x + Math.cos(ang) * hp.w * .6, ty = hp.y - hp.h * .7 + Math.sin(ang) * 50;
          x = f.x + (tx - f.x) * k; y = f.y + (ty - f.y) * k;
        }
        const blink = .6 + .4 * Math.sin(T * 4 + f.ph * 3);
        const sz = (f.got >= 0 ? 150 : 120) * (.8 + .4 * blink);
        p.tint(200, 236, 110, 150 * blink); p.image(dot, x - sz / 2, y - sz / 2, sz, sz);          // 번지는 빛
        p.tint(236, 250, 150, 230 * blink); p.image(dot, x - sz * .2, y - sz * .2, sz * .4, sz * .4);
        p.tint(255, 255, 235, 255); p.image(dot, x - 9, y - 9, 18, 18);                              // 빛나는 꽁무니
      });
    }
    if (md === 'bubbles') {
      for (const b of m.items) {
        if (b.pop) {
          const a = T - Math.abs(b.pop);
          if (b.pop > 0) this.effects([{ type: 'sparkle', age: a, x: b.x, y: b.y }]);
          continue;
        }
        const s = b.s * (1 + Math.sin(T * 3 + b.ph) * .04);
        p.tint(200, 225, 245, 60); p.image(dot, b.x - s / 2, b.y - s / 2, s, s);                    // 속이 비치는 막
        p.noTint(); p.noFill();
        p.stroke(255, 255, 255, 170); p.strokeWeight(2.5); p.ellipse(b.x, b.y, s * .82, s * .82);      // 얇은 테두리
        p.stroke(190, 160, 230, 90); p.strokeWeight(2); p.arc(b.x, b.y, s * .74, s * .74, .3, 1.6); // 무지갯빛 가장자리
        p.stroke(150, 210, 230, 90); p.arc(b.x, b.y, s * .74, s * .74, 3.4, 4.4);
        p.noStroke();
        p.tint(255, 255, 255, 220); p.image(dot, b.x - s * .3, b.y - s * .32, s * .2, s * .2);       // 반짝 하이라이트
      }
    }
    if (md === 'fog') {
      for (const f of m.items) {
        if (f.a <= .01) continue;
        const drift = Math.sin(T * .3 + f.x * .01) * 20;
        p.tint(236, 232, 226, 210 * f.a); p.image(dot, f.x - f.s / 2 + drift, f.y - f.s / 2, f.s, f.s * .8);
      }
    }
    if (md === 'treasure' && m.spot) {
      const sp = m.spot, hw = this.toWorld(this.hand);
      // 손 둘레 반짝임: 보물에 가까울수록 크고 따뜻한 빛 (동물 앞)
      if (layer === 'front' && hw && !m.tFound) {
        const k = m.heat || 0, sz = 90 + 300 * k;
        p.tint(255, 200 + 40 * k, 120, 90 + 165 * k); p.image(dot, hw[0] - sz / 2, hw[1] - sz / 2, sz, sz);
        if (k > .6) { p.tint(255, 245, 200, 200 * (k - .6) / .4); p.image(dot, sp.x - 60, sp.y - 40, 120, 60); }
      }
      if (m.tFound) {
        const a = ease((T - m.tFound) / 1), im = this.img.chest;
        const w = 300, h = w * im.height / im.width;
        if (layer === 'back') {   // 상자와 금빛은 동물 뒤 (땅 위)
        p.tint(255, 230, 160, 200 * (m.opened ? 1 : .5 + .5 * Math.sin(T * 3)));
        const gs = (m.opened ? 520 : 300) * (m.opened ? ease((T - m.opened) / .6) : 1);
        p.image(dot, sp.x - gs / 2, sp.y - h * .6 - gs / 2, gs, gs);                 // 상자 둘레 금빛
        p.tint(255, 255 * a);
        const io = this.img.chestOpen;
        if (m.opened && io) {                                                            // 열리면 뚜껑이 열린 상자 그림으로 (같은 사진에서 뚜껑을 세움)
          const ho = w * io.height / io.width;
          p.image(io, sp.x - w / 2, sp.y + 4 - ho, w, ho);
        } else p.image(im, sp.x - w / 2, sp.y - h * a + 4, w, h * a);                   // 땅에서 쑥 올라옴
        }
        if (layer === 'front' && m.opened) {                                             // 솟는 반짝이는 동물 앞
          const o = T - m.opened;
          for (let i = 0; i < 7; i++) {   // 뚜껑 틈에서 반짝이가 솟음
            const ang = -Math.PI / 2 + (i - 3) * .32, r = 40 + o * 260;
            if (o > 2.2) break;
            p.tint(255, 236, 150, 255 * Math.max(0, 1 - o / 2.2));
            p.image(dot, sp.x + Math.cos(ang) * r - 14, sp.y - h + Math.sin(ang) * r - 14, 28, 28);
          }
        }
      }
    }
    if (md === 'storm' && m.cloud && this.img.storm) {
      const k = ease(m.push || 0), g = m.gust ? Math.max(0, 1 - (T - m.gust) / .5) : 0;
      const side = m.cloud.x0 > W / 2 ? 1 : -1;
      [0, 1].forEach((i) => {
        const im = this.img.storm[i], w = (i ? 520 : 720) * (1 - k * .45), h = w * im.height / im.width;
        const x = m.cloud.x0 + (i ? -260 : 120) + side * (k * 1100 + g * 40) + Math.sin(T * .8 + i) * 18;
        const y = 360 + i * 50 - k * 80 + Math.sin(T * 1.1 + i * 2) * 8;
        p.tint(255, 255 * (1 - Math.max(0, k - .7) / .3));
        p.image(im, x - w / 2, y - h / 2, w, h);
      });
      if (g > 0) for (let i = 0; i < 6; i++) { p.tint(255, 255, 255, 120 * g); const yy = 380 + i * 40; p.image(dot, m.cloud.x0 - 400 + (1 - g) * 500 + i * 30, yy, 160, 14); }   // 바람 줄기
    }
    if (md === 'stones' && m.stones) {
      const im = this.img.lily;
      m.stones.forEach((s, i) => {
        if (s.at >= 0 && im) {
          const a = ease((T - s.at) / .35), w = 230 * (.6 + .4 * a), h = w * im.height / im.width;
          p.tint(255, 255 * a); p.image(im, s.x - w / 2, s.y - h / 2, w, h);
        } else if (i === m.k) {   // 다음 자리: 반짝반짝
          const pl = .7 + .3 * Math.sin(T * 4);
          p.tint(255, 240, 190, 200 * pl); p.image(dot, s.x - 70 * pl, s.y - 40 * pl, 140 * pl, 80 * pl);
        }
      });
    }
    if (md === 'igloo' && m.ig && this.img.igloo) {
      const ig = m.ig, im = this.img.igloo, w = ig.w, h = w * im.height / im.width, n = P.n;
      if (layer === 'back') {
        const f = Math.min(1, ig.k / n + (ig.at.length ? Math.min(1, (T - ig.at[ig.at.length - 1]) / .35) - 1 : 0) / n);   // 새 줄이 쑥 올라옴
        p.noTint();
        if (f > 0) p.image(im, ig.x - w / 2, ig.y - h * f, w, h * f, 0, im.height * (1 - f), im.width, im.height * f);
      } else if (ig.k < n && ig.spot) {
        const pl = .7 + .3 * Math.sin(T * 4);
        // 눈 위에서도 보이게: 따뜻한 금빛 + 맥박처럼 퍼지는 고리
        const [sx, sy] = ig.spot, rr = (T * .8) % 1;
        p.tint(70, 50, 30, 55); p.image(dot, sx - 110, sy - 72, 220, 144);   // 흰 눈 위에서도 또렷하게: 옅은 그늘 한 겹
        p.tint(255, 206, 110, 150 * (1 - rr)); p.image(dot, sx - 120 * (.5 + rr), sy - 80 * (.5 + rr), 240 * (.5 + rr), 160 * (.5 + rr));
        p.tint(255, 214, 130, 170 + 60 * pl); p.image(dot, sx - 70, sy - 46, 140, 92);
        p.tint(255, 248, 215, 230); p.image(dot, sx - 22, sy - 15, 44, 30);
      }
    }
    if (md === 'pat' && m.hearts) {
      const hp = this.heroPat, hi = this.img.heart;
      if (hp && hi && !m.done && !m.on && m.n === 0) {   // 아직 안 만졌으면 등 위에 하트 하나가 둥실 (여기 쓰다듬어요)
        const pl = .5 + .5 * Math.sin(T * 3), s = 58 + 10 * pl;
        p.tint(255, 255, 255, 150 + 90 * pl); p.image(hi, hp.x - s / 2, hp.y - hp.h * 1.15 - 14 * pl - s / 2, s, s);
      }
      if (hi) for (const h of m.hearts) {
        const a = T - h.t, L = h.s > 1 ? 1.8 : 1.1;
        if (a > L) continue;
        const k = a / L, s = 64 * h.s * (.6 + .4 * Math.min(1, a * 5)) * (1 - .3 * k);
        const x = h.x + Math.sin(a * 5 + h.x) * 12 * h.s, y = h.y - a * (h.s > 1 ? 90 : 60);
        p.tint(255, 255, 255, 255 * (1 - k * k)); p.image(hi, x - s / 2, y - s / 2, s, s);
      }
    }
    p.noTint();
  }

  // 이 동화에 나오는 장소·동물 그림 (이미 불러온 건 그대로)
  async loadArt(s) {
    const p = this.p;
    const keys = [...new Set(this.pages.map((q) => q.place))].filter((k) => !this.places[k]);
    const [frame, hero, friend, ...rest] = await Promise.all([
      get(p, `${DIR}worlds/frame.webp`), get(p, `${DIR}animals/${s.hero}.webp`), get(p, `${DIR}animals/${s.friend}.webp`),
      ...keys.flatMap((k) => placeFiles(k).map((u) => get(p, u))),
    ]);
    Object.assign(this.img, { frame, hero, friend });
    // 모험 소품 (보물 상자·먹구름·연잎)
    const need = new Set(this.pages.map((q) => q.play));
    if (need.has('treasure') && !this.img.chest) [this.img.chest, this.img.chestOpen] = await Promise.all([get(p, `${DIR}props/chest.webp`), get(p, `${DIR}props/chest_open.webp`)]);
    if (need.has('storm') && !this.img.storm) this.img.storm = await Promise.all([0, 1].map((i) => get(p, `${DIR}props/stormcloud_${i}.webp`)));
    if (need.has('stones') && !this.img.lily) this.img.lily = await get(p, `${DIR}props/lilypad.webp`);
    if (need.has('pat') && !this.img.heart) this.img.heart = await get(p, `${DIR}props/heart.webp`);
    if (need.has('igloo') && !this.img.igloo) this.img.igloo = await get(p, `${DIR}props/igloo.webp`);
    if (s.choice && s.choice.critter) this.img.critter = await get(p, `${DIR}animals/${s.choice.critter}.webp`);
    if (s.baby) this.img.baby = await get(p, `${DIR}animals/${s.baby}.webp`);
    keys.forEach((k, i) => {
      const pl = { back: rest[i * 3], front: rest[i * 3 + 1], depth: rest[i * 3 + 2] };
      try { pl.sd = small(pl.depth); pl.sb = small(pl.back); pl.sf = small(pl.front); } catch (e) { /* 못 읽으면 기본 자리 */ }
      this.places[k] = pl;
    });
    warm(p, [frame, hero, friend, ...rest], [this.sh, this.ash, this.msh]);
  }

  // ---------- 친구 만들기 (둘째 쪽) ----------
  // 책 위에 손 그림자를 비추고 잠깐 버티면 그 모양의 동물이 친구로 태어남
  friendHold(dt) {
    const pg = this.pages[this.page];
    if (pg.pro !== 'friend' || this.made || this.turn > 0 || !this.input) return;
    const B = config.birth;
    const hands = this.input.visible(B.seen);
    // 손이 안 보인 채로 한참 있으면 (오늘은 친구를 만들고 싶지 않은 날) 혼자 떠남
    this.fwait = hands.length ? 0 : (this.fwait || 0) + dt;
    if (this.fwait > C.friendWait) { this.fwait = 0; this.skipFriend(); return; }
    if (!hands.length) { this.fhold = Math.max(0, this.fhold - dt * B.decay); this.fprev = null; return; }
    const pts = hands.flatMap((h) => h.kp);
    const hs = Math.hypot(hands[0].kp[9][0] - hands[0].kp[0][0], hands[0].kp[9][1] - hands[0].kp[0][1]) || .1;
    let v = 9;
    if (this.fprev && this.fprev.length === pts.length) {
      v = 0;
      for (let i = 0; i < pts.length; i++) v += Math.hypot(pts[i][0] - this.fprev[i][0], pts[i][1] - this.fprev[i][1]);
      v = v / pts.length / hs / Math.max(dt, 1e-3);
    }
    this.fprev = pts.map((q) => q.slice());
    const steady = v < B.steady;
    this.fhold = steady ? this.fhold + dt : Math.max(0, this.fhold - dt * B.decay);
    // 버티는 동안 본 손 모양을 셈 (가장 많이 본 모양으로)
    if (!this.fvotes || this.fhold === 0 || (!steady && this.fhold < .3)) this.fvotes = {};
    if (steady) { const sh = shapeOf(hands.map((h) => h.kp)); this.fvotes[sh] = (this.fvotes[sh] || 0) + dt; }
    if (this.fhold >= B.holdSec) {
      this.friendKp = hands.map((h) => h.kp.map((q) => q.slice()));
      const r = classify(this.friendKp, this.aniMeta, { votes: this.fvotes });
      this.bornFriend(params.friendAnimal || r.id, r.seed);
    }
  }

  async bornFriend(id, seed, auto = false) {
    if (this.made) return;
    this.made = { animal: id, seed: seed || 1, t: this.now, auto };
    sfx.bell();
    preloadStory(this.p, id);
    this.img.friend = await get(this.p, `${DIR}animals/${id}.webp`);
    this.story.friend = id;                 // 이 쪽에서 그릴 친구
    // 물에서만 사는 친구인데 여기가 물가가 아니면: 책장을 넘겨 물가로 가서 만남
    const here = this.pages[this.page].place || '';
    if (SEA_ONLY.includes(id) && !/^(pond|sea)/.test(here)) {
      const wet = id === 'dolphin' ? 'sea' : (HOME.pond.includes(id) ? 'pond' : 'sea');
      this.pages.splice(this.page + 1, 0, { ...this.pages[this.page], place: wet, text: this.pro.water });
      await this.loadArt(this.story);
      this.flip(1);
      this.fpi = this.page;
      await new Promise((ok) => setTimeout(ok, C.turnSec * 1000 + 300));
    }
    this.made.shown = this.now;
    this.setText(true);
    if (auto) { this.nameFriend(this.s0.friendName); return; }
    setTimeout(() => this.askFriendName(), 1800);
  }

  // 부모가 친구 이름을 적음 (글 띠 자리에 입력창)
  askFriendName() {
    if (this.input && this.input.pause) this.input.pause();   // 이름 짓는 동안 손 인식 쉼
    const el = document.getElementById('nameInput');
    this.text.innerHTML = '';
    el.value = '';
    el.placeholder = '친구 이름을 지어 주세요';
    el.classList.add('on', 'inbook');
    // 그 쪽 글 자리에 입력창
    const sp = this.spotNow || { x: .08, y: .859 + .041 - .035, w: .84, h: .07, align: 'center' };
    Object.assign(el.style, { left: sp.x * 100 + '%', top: (this.spotNow ? sp.y + sp.h / 2 - .035 : sp.y) * 100 + '%', width: sp.w * 100 + '%', height: '7%', textAlign: sp.align });
    document.getElementById('book').appendChild(el);
    el.focus();
    this.keyGrab = () => { if (document.activeElement !== el) el.focus(); };
    window.addEventListener('keydown', this.keyGrab, true);
    this.naming = true;
    el.onkeydown = (e) => {
      if (e.key !== 'Enter' || e.isComposing) return;
      e.preventDefault();
      e.stopPropagation();
      const names = (config.animals.find((a) => a.id === this.made.animal) || { names: ['친구'] }).names;
      let n = el.value.trim() || names[this.made.seed % names.length];
      if (n === this.ch.name) n = names[(this.made.seed + 1) % names.length];
      el.onkeydown = null;
      el.blur();
      el.classList.remove('on', 'inbook');
      el.removeAttribute('style');
      el.placeholder = '이름을 지어 주세요';
      document.body.appendChild(el);
      window.removeEventListener('keydown', this.keyGrab, true);
      this.naming = false;
      this.nameFriend(n);
    };
  }

  // 친구가 정해지면 그 친구로 이야기를 짓고, 제목 쪽으로 넘어감
  async nameFriend(name) {
    if (this.input && this.input.resume) this.input.resume();
    const m = this.made;
    sfx.name();
    const s = m.auto ? this.s0 : makeStory(this.ch, { ...this.opts, friend: { animal: m.animal, name, seed: m.seed } });
    // 아이가 그림자로 만든 친구는 도감에도 한 장 (이야기가 정한 친구는 안 넣음)
    if (!m.auto && !this.dev) {
      const b = loadBook();
      this.friendBorn = Date.now();
      b.push({ animal: m.animal, name, seed: m.seed, born: this.friendBorn, kp: this.friendKp || null,
        traits: traitsOf(m.animal, null, m.seed), friendOf: this.ch.born });
      saveBook(b);
    }
    this.story = s;
    window.__story = s;
    const fp = this.fpi;
    this.pages[fp].text = this.pro.made(name);
    this.setText(true);
    this.pages = [...this.pages.slice(0, fp + 1), ...this.storyPages(s)];
    await this.loadArt(s);
    if (!this.dev) remember(s.plot, s.event);
    this.final = true;
    setTimeout(() => { if (this.page === fp && this.turn === 0) this.flip(1); }, 2600);
  }

  // 친구 그림자를 건너뜀 (부모: →·스페이스) → 이야기가 정한 친구
  // 친구를 만들지 않음 (손 없이 기다리거나 부모가 넘김) → 주인공 혼자 떠나는 이야기
  skipFriend() {
    if (this.made) return;
    this.goSolo();
  }

  async goSolo() {
    if (this.made) return;
    this.made = { solo: true, t: this.now, shown: this.now, auto: true };
    sfx.name();
    const s = makeStory(this.ch, { ...this.opts, solo: true });
    this.story = s;
    window.__story = s;
    this.img.friend = this.img.hero;
    const fp = this.fpi;
    this.pages[fp].text = `"오늘은 혼자 가 볼래!" ${attach(this.ch.name, '은')} 씩씩하게 길을 나섰어요.`;
    this.setText(true);
    this.pages = [...this.pages.slice(0, fp + 1), ...this.storyPages(s)];
    await this.loadArt(s);
    if (!this.dev) remember(s.plot);
    this.final = true;
    setTimeout(() => { if (this.page === fp && this.turn === 0) this.flip(1); }, 2600);
  }

  // ---------- 진행 ----------
  next() {
    const pg = this.pages[this.page];
    if (this.turn > 0 || this.done) return;
    if (this.page === this.J && !this.bloom) { this.paint(null); return; }   // 첫 쪽: 넘기려 하면 먼저 색이 번짐
    if (this.page === this.J && this.colorOf(this.J) < 1) return;             // 번지는 중에는 기다림
    if (pg.pro === 'friend' && !this.made) { this.skipFriend(); return; }   // 친구 쪽: 부모가 넘기면 이야기가 친구를 정함
    if (pg.pro === 'friend' && !this.final) return;                         // 이름을 짓는 중
    const md = this.modeOf(pg);
    if (md && !this.mode.done) { this.finishMode(md); return; }    // 손 놀이 쪽: 부모가 넘기면 먼저 마무리
    if (pg.join && !this.jumped) {                               // 참여 컷: 손을 들어야 넘어감
      if (this.nudged) this.jump(null);                          // 부모가 한 번 더 넘기면 대신 뛰어오름 (막히지 않게)
      else { this.nudged = true; this.nudge(); }
      return;
    }
    if (this.page >= this.pages.length - 1) { this.finish(); return; }
    this.flip(1);
  }

  back() {
    if (this.turn > 0 || this.page === 0 || this.done) return;
    if (this.pre && this.page <= (this.fpi || 1) + 1) return;   // 친구를 만든 뒤로는 머리말로 돌아가지 않음
    this.flip(-1);
  }

  flip(d) {
    // 지금 쪽을 얼려 두고(prev), 새 쪽을 cur에 그림
    [this.cur, this.prev] = [this.prev, this.cur];
    [this.curS, this.prevS] = [this.prevS, this.curS];
    this.prevPage = this.page;
    this.page += d;
    sfx.page();
    this.turn = .0001;
    this.t0 = this.now;
    this.jumped = false;
    this.nudged = false;
    this.jumpAt = -9;
    this.cam = null;
    this.mode = this.newMode();
    this.starDwell = 0;
    this.setText(false);
  }

  // 참여 컷 성공: 동물이 뛰고, 손 자리(없으면 주인공)부터 색이 번짐
  jump(at = null) {
    const pg = this.pages[this.page];
    if (!pg.join || this.now - this.jumpAt < 1.2) return;
    this.jumpAt = this.now;
    this.jumped = true;
    this.cool = 2.5;
    sfx.hop();
  }

  // 실루엣 → 수채화: 손 자리(없으면 주인공)부터 물감이 번짐. 동화에서 딱 한 번
  paint(at = null) {
    if (this.bloom || this.page !== this.J) return;
    const o = at || this.heroAt || [.4, .6];
    this.bloom = { x: o[0], y: o[1], t0: this.now };
    sfx.bloom();
    this.cool = 2.5;
    if (this.text && this.text.classList.contains('show')) this.setText(true);   // 안내 줄을 지움
  }

  // 이 쪽에 색이 든 정도 (번지는 중이면 0, 번짐은 uBloom이 맡음)
  colorOf(i) {
    if (i !== this.J) return 1;
    return this.bloom && this.now - this.bloom.t0 > C.bloomSec ? 1 : 0;
  }

  nudge() { this.jumpHint = this.now; }

  finish() {
    if (this.done) return;
    this.done = true;
    this.doneAt = this.now;
    stopAmbient(C.nightSec);
    sfx.lullaby();
    // "잘 자, ○○야" 한 줄과 함께 화면이 천천히 어두워짐
    const el = this.text;
    el.className = '';
    el.innerHTML = `<span class="tx">잘 자, ${attach(this.ch.name, '아')}.</span>`;
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), C.nightSec * 650);
    // 처음 읽은 동화는 그 친구의 도감 쪽에 붙여 둠
    if (!this.replay && this.ch.born) addStory(this.ch.born, this.story);
    if (!this.replay && this.friendBorn) addStory(this.friendBorn, this.story);
  }

  // 그림자 손 시범: 이 쪽에서 할 손짓을 정하고, 한동안 진행이 없으면 반투명한 손이 해 보임
  ghostStep(dt) {
    const pg = this.pages[this.page], m = this.mode, md = this.modeOf(pg), v = this.view;
    const scr = (x, y) => v ? [((x - W / 2) * v.z + v.cam.x + W / 2) / W, ((y - H / 2) * v.z + v.cam.y + H / 2) / H] : [x / W, y / H];
    let kind = null, aim = null;
    if (!this.done && this.turn === 0 && !params.still && this.text.classList.contains('show')) {
      if (this.page === this.J && !this.bloom) kind = this.now - this.start > C.revealSec + 1 ? 'open' : null;
      else if (pg.pro === 'friend') kind = null;                 // 친구 만들기는 손 모양 견본이 따로 있음
      else if (pg.join && !this.jumped) kind = pg.act || 'raise';
      else if (md && !m.done) {
        kind = { choice: 'choice', blanket: 'blanket', storm: 'storm', fog: 'fog' }[md] || 'touch';
        if (md === 'treasure' && m.tFound) kind = 'fistopen';
        if (md === 'fork') aim = [.28, .5];
        if (md === 'lamp' && m.targets) aim = m.targets.find((t, i) => !m.found.has(i)) || null;
        const it = md === 'fireflies' ? (m.items || []).find((f) => !f.got) : md === 'bubbles' ? (m.items || []).find((b) => !b.pop) : null;
        if (it) aim = scr(it.x, it.y);
        if (md === 'stones' && m.stones && m.stones[m.k]) aim = scr(m.stones[m.k].x, m.stones[m.k].y);
        if (md === 'igloo' && m.ig && m.ig.spot) aim = scr(...m.ig.spot);
        if (md === 'treasure' && m.spot) aim = scr(m.spot.x, m.spot.y);
        if (md === 'pat' && this.heroPat) aim = scr(this.heroPat.x, this.heroPat.y - this.heroPat.h * .6);
      } else kind = 'turn';
    }
    if (!aim && kind !== 'turn') aim = [this.heroAt && this.heroAt[0] < .5 ? .7 : .3, .45];   // 주인공 반대쪽
    // 진행이 생기면(하나 잡음, 이불 조금 등) 기다림을 다시 셈
    const sig = [kind, m.count, m.found && m.found.size, Math.round((m.tuck || 0) * 5), Math.round((m.push || 0) * 5), m.k && m.k.fist != null ? '' : m.k].join();
    if (sig !== this.gSig) { this.gSig = sig; this.gAt = this.now; }
    const wait = kind === 'turn' ? C.ghostTurnWait * (handTurns < C.turnHintUntil ? 1 : 2) : C.ghostWait;
    const on = kind && this.now - this.gAt > wait;
    const dark = !!(pg.lamp || (pg.light === 'night' && !pg.blanket));   // 어두운 쪽은 빛 손
    this.ghost.draw(on ? kind : null, this.now - this.gAt - wait, aim, dark, dt);
  }

  // 다른 장면으로 갈 때 입력을 거둠
  dispose() {
    window.removeEventListener('keydown', this.onKey);
    this.p.canvas.removeEventListener('click', this.onClick);
    this.setText(false);
    this.ghost.cv.remove();
  }

  setText(show) {
    const el = this.text;
    if (!el) return;
    if (!show) { el.classList.remove('show'); return; }
    const pg = this.pages[this.page];
    el.classList.toggle('title', !!pg.title);
    const md = this.modeOf(pg), open = md && !this.mode.done;
    const hint = this.page === this.J && !this.bloom ? `<small>${C.paintHint}</small>`
      : pg.pro === 'friend' && !this.made ? `<small>${C.friendHint}${C.friendHintSolo}</small>`
      : open ? `<small>${md === 'treasure' && this.mode.tFound ? C.hints.treasureOpen : C.hints[md]}</small>`
      : !pg.join && this.page >= this.J && handTurns < C.turnHintUntil ? `<small>${C.turnHint}</small>` : '';   // 아직 손으로 넘겨 본 적이 없으면: 넘기는 법
    // 아래 글 띠 (기본)
    if (!C.floatText) {
      el.className = pg.title ? 'title' : '';
      el.removeAttribute('style');
      el.innerHTML = `<span class="tx">${pg.title ? `<b>${this.story.title}</b>` : pg.text}</span>${hint}`;
      this.spotNow = null;
      this.fitText(el);
      void el.offsetWidth;
      el.classList.add('show');
      return;
    }
    // 그림 속 빈 자리 (floatText)
    const spot = this.spot(pg);
    const raw = pg.title ? this.story.title : pg.text;
    let body = lines(raw, pg.title ? 14 : C.lineChars).map((l) => `<span class="ln">${l}</span>`).join('');
    el.innerHTML = body + hint;
    el.className = `float ${pg.title ? 'title' : ''} ${spot.dark ? 'dark' : ''} a-${spot.align}`;
    Object.assign(el.style, { left: spot.x * 100 + '%', top: spot.y * 100 + '%', width: spot.w * 100 + '%', height: spot.h * 100 + '%' });
    this.spotNow = spot;
    void el.offsetWidth;
    el.classList.add('show');
  }

  // 글 띠는 두 줄까지: 안내 줄이 있으면 본문을 한 줄에, 없으면 두 줄에 맞춤 (글씨를 조금씩 줄임, 그래도 넘치면 안내 줄을 뺌)
  fitText(el) {
    const tx = el.querySelector('.tx'), hint = el.querySelector('small');
    if (!tx) return;
    const lines = () => Math.round(tx.getBoundingClientRect().height / parseFloat(getComputedStyle(tx).lineHeight));
    const fit = (max) => {
      for (let k = 1.5; k >= 1.2; k -= .05) {
        el.style.fontSize = `calc(var(--u) * ${k.toFixed(2)})`;
        if (lines() <= max) return true;
      }
      return false;
    };
    el.style.fontSize = '';
    if (hint && !fit(1)) { hint.remove(); el.style.fontSize = ''; fit(2); }
    else if (!hint) fit(2);
  }

  // 이 쪽의 글 자리: 그림에서 비어 있고(하늘·물·트인 곳) 동물과 겹치지 않는 곳. 밝기를 보고 글씨 색도 정함
  spot(pg) {
    const pl = this.places[pg.place];
    const v = this.view;
    if (!pl || !pl.sd || !v) return { x: .07, y: .09, w: .38, h: .24, align: 'left', dark: pg.light === 'night' };
    // 화면 자리 → 그림 속 자리 (카메라·거울 반영)
    const at = (u, y) => {
      let x = (u * W - W / 2 - v.cam.x) / v.z + W / 2;
      const yy = (y * H - H / 2 - v.cam.y) / v.z + H / 2;
      if (v.mirror) x = W - x;
      const i = Math.max(0, Math.min(95, Math.floor(x / W * 96))), j = Math.max(0, Math.min(53, Math.floor(yy / H * 54)));
      return (j * 96 + i) * 4;
    };
    const sil = this.colorOf(this.page) < 1;
    const boxes = [v.hero, v.friend].filter(Boolean).map(([top, foot, r]) => [foot[0] - r * .6, top[1] - .04, foot[0] + r * .6, foot[1]]);
    let best = null;
    for (const [x, y, w, h, align, pref] of SPOTS) {
      let busy = 0, lum = 0, n = 0;
      for (let a = 0; a < 8; a++) {
        for (let b = 0; b < 5; b++) {
          const k = at(x + w * (a + .5) / 8, y + h * (b + .5) / 5);
          busy += (pl.sd[k] > 20 ? 1 : 0) + pl.sf[k + 3] / 255;
          // 그림자 극 쪽이면 실루엣 자리는 검정, 하늘은 밝음
          lum += sil ? (pl.sd[k] > 20 ? .05 : .8) : (pl.sb[k] * .3 + pl.sb[k + 1] * .55 + pl.sb[k + 2] * .15) / 255;
          n++;
        }
      }
      // 동물과 겹치는 만큼 벌점
      let hit = 0;
      for (const [x0, y0, x1, y1] of boxes) {
        const ox = Math.max(0, Math.min(x + w, x1) - Math.max(x, x0)), oy = Math.max(0, Math.min(y + h, y1) - Math.max(y, y0));
        hit += ox * oy / (w * h);
      }
      const score = busy / n + hit * 3 + pref;
      if (!best || score < best.score) best = { x, y, w, h, align, score, lum: lum / n };
    }
    // 밤이나 어두운 곳이면 밝은 글씨
    const dark = sil || pg.end || pg.light === 'night' || pg.light === 'dusk' && best.lum < .6 || best.lum < .42;
    return { ...best, dark };
  }

  // ---------- 입력 ----------
  key(k) {
    if (this.naming) return;   // 친구 이름을 적는 중
    const pf = this.pages[this.page];
    if (this.modeOf(pf) === 'fork' && this.turn === 0 && (k === 'ArrowLeft' || k === 'ArrowRight')) { this.pickFork(k === 'ArrowLeft' ? 0 : 1); return; }
    if (k === 'ArrowRight' || k === 'Enter') this.next();
    if (k === 'ArrowLeft') this.back();
    const pgk = this.pages[this.page], mdk = this.modeOf(pgk);
    if (mdk === 'choice' && (k === '1' || k === '2')) { this.choose(k === '1' ? 'fist' : 'open'); return; }   // 1 주먹, 2 손바닥
    if (k === ' ' && mdk && !this.mode.done) {
      if (mdk === 'choice') this.choose('open');
      if (mdk === 'lamp') { const n = (this.mode.targets || []).findIndex((t, i) => !this.mode.found.has(i)); if (n >= 0) this.lampFound(n); }
      if (mdk === 'blanket') this.mode.auto = true;
      return;
    }
    if (k === ' ' && pgk.star && !this.starGot && !mdk && !pgk.join) { this.collectStar(); return; }
    if (k === ' ') {   // 키보드: 손짓 대신
      const pg = this.pages[this.page];
      if (this.page === this.J) this.paint();
      else if (pg.pro === 'friend') this.skipFriend();
      else this.jump();
    }
  }

  handInput(dt) {
    const inp = this.input;
    if (!inp || params.still) return;
    if (this.mock) {
      const f = this.mock.frames;
      const fr = f[(params.freeze !== null ? params.freeze : Math.floor(this.now * this.mock.fps)) % f.length];
      inp.feed(fr.kp, fr.kp2);
    }
    inp.update(dt);
    this.cool -= dt;
    const pg = this.pages[this.page];
    const ys = (config.input.camW / config.input.camH) / (W / H);
    const toScr = (q) => [q[0], .5 + (q[1] - .5) / ys];
    // 손짓: 그 컷에 정해진 손짓이면 성공
    const g = this.gest.update(inp, dt, this.now);
    this.gestActs = g.acts;
    this.friendHold(dt);
    const md = this.modeOf(pg);
    const h0 = inp.main;
    this.hand = h0 && h0.kp && h0.fade > .5 ? toScr([(h0.kp[0][0] + h0.kp[9][0]) / 2, (h0.kp[0][1] + h0.kp[9][1]) / 2]) : null;
    if (md && !this.mode.done && this.turn === 0) this.playMode(md, dt);
    const busy = md && !this.mode.done;
    if (pg.star && !this.starGot && !md && this.turn === 0 && this.hand && this.starAt) {
      const d = Math.hypot((this.hand[0] - this.starAt[0]) * 1.78, this.hand[1] - this.starAt[1]);
      this.starDwell = d < .1 ? (this.starDwell || 0) + dt : 0;
      if (this.starDwell > .4) this.collectStar();
    }
    this.gestLabel = `${md || pg.join && 'join:' + (pg.act || 'raise') || '-'} | 펴기 ${this.gest.hold.open.toFixed(1)} 주먹 ${this.gest.hold.fist.toFixed(1)} 들기 ${this.gest.hold.raise.toFixed(1)} 두손 ${this.gest.hold.two.toFixed(1)} | ${[...g.acts].join(',')}`;
    if (pg.join && !this.jumped && g.acts.has(pg.act || 'raise')) this.jump(g.at ? toScr(g.at) : null);
    // 같은 손짓이 연달아 잘못 읽히지 않게: 다른 놀이 쪽에서는 첫 쪽 색 번짐을 안 들음
    // 그림책이 다 나타난 뒤(1초 더)에만: 이름 짓던 손이 펴진 채 남아 있어도 바로 칠해지지 않게
    const ready = this.now - this.start > C.revealSec + 1;
    if (ready && this.page === this.J && !this.bloom && C.paintActs.some((a) => g.acts.has(a))) this.paint(g.at ? toScr(g.at) : null);
    const h = inp.main;
    this.hand = h && h.kp && h.fade > .5 ? toScr([(h.kp[0][0] + h.kp[9][0]) / 2, (h.kp[0][1] + h.kp[9][1]) / 2]) : null;
    // 손 놀이용: 보이는 손마다 손바닥 가운데 + 손가락 끝 다섯 (손끝으로 톡 건드려도 닿게)
    this.handPts = inp.visible ? inp.visible(.5).flatMap((v) => [[(v.kp[0][0] + v.kp[9][0]) / 2, (v.kp[0][1] + v.kp[9][1]) / 2], ...[4, 8, 12, 16, 20].map((i) => v.kp[i])].map(toScr)) : [];
    if (!h || !h.kp || h.fade < .5 || pg.pro === 'friend' || busy) { this.swipe = []; return; }
    // 넘기기에 쓸 손: 두 손이 보이면 직전에 따라가던 손 (주된 손이 바뀌어도 같은 손을 따라감)
    const w = swipeHand(inp.visible(.5), this.swipe, h).kp[0];
    // 책장 넘기기: 한 손이 한 방향으로 이어서, 옆으로 빠르고 크게 (세로로는 거의 안 움직임: 이불 덮기·손 들기와 구분)
    const sw = swipeOf(this.swipe, this.now, w, C.swipeSec, C.swipeDist, C.swipeFlat);
    if (this.cool > 0) return;
    if (sw) {
      this.cool = 2.2;
      this.swipe = [];
      handTurns++;   // 손으로 넘겨 봤으면 넘기기 안내를 줄여 감
      this.next();   // 손이 돌아오는 움직임에 뒤로 넘어가지 않게, 손짓은 늘 다음 쪽
    }
  }

  update(dt, T) {
    this.now = T;
    this.dt = dt;
    if (this.t0 < 0) { this.t0 = T; this.start = T; }
    this.reveal = params.still ? 1 : ease((T - this.start) / C.revealSec);
    if (this.turn > 0) {
      this.turn += dt / C.turnSec;
      if (this.turn >= 1) { this.turn = 0; }
    }
    // 글은 그림이 자리 잡은 뒤에
    const since = T - this.t0;
    if (!this.done && this.turn === 0 && since > (this.page === 0 ? C.revealSec * .7 : .3) && !this.text.classList.contains('show')) this.setText(true);
    if (this.done) this.fade = 1 - ease((T - this.doneAt - .8) / C.nightSec);
    if (this.done && T - this.doneAt > C.nightSec + 1.4 && !this.left && this.onDone) { this.left = true; this.onDone(); }
    this.handInput(dt);
    this.ghostStep(dt);
    const pgm = this.pages[this.page];
    if (pgm.blanket && !this.mode.done && this.turn === 0) {
      if (this.mode.auto) this.mode.tuck += dt / (this.mode.auto === 'hand' ? C.tuckFinish : 3);
      if (this.mode.tuck >= 1) {
        this.mode.tuck = 1; this.mode.done = true; this.mode.t = T;
        if (this.page === this.pages.length - 1) setTimeout(() => this.finish(), 1200);   // 다 덮으면 바로 잘 자
        else { sfx.name(); this.setText(true); }
      }
    }
    if (!this.done && this.turn === 0) ambient(this.pages[this.page].light === 'night' ? 'night' : this.pages[this.page].place);   // 세계별 배경음 (장소가 바뀌면 천천히 넘어감)
    // 그림자 극에서 손이 보이면 그 둘레에 색이 잠깐 비침
    const want = this.hand && this.colorOf(this.page) < 1 && this.turn === 0 ? 1 : 0;
    this.glim += (want - this.glim) * Math.min(1, dt * (want ? 2.5 : 1.2));
    if (this.hand) this.handAt = this.hand;
  }

  // ---------- 그리기 ----------
  drawPage(fb, fbS, pg, t) {
    const p = this.p, img = this.img, s = this.story;
    const place = this.places[pg.place] || Object.values(this.places)[0];
    const beat = pg.beat || 'enter';
    const prevPg = this.pages[this.page - 1];
    const arrive = this.page > 1 && prevPg && prevPg.place !== pg.place && !['enter', 'roam', 'seek', 'away', 'follow'].includes(beat);
    const base = { beat, world: pg.place, t, jumpAge: pg.join ? this.now - this.jumpAt : -1, arrive, traits: s.traits };
    const big = (id) => (C.big.includes(id) ? 1.25 : C.small.includes(id) ? .72 : 1);
    const hs = C.heroSize * big(s.hero), fs = C.friendSize * big(s.friend);
    const tq = step12(t);   // 캐릭터는 12fps
    const hgt = (im, sz) => sz * im.height / Math.max(im.width, im.height);
    const hh = hgt(img.hero, hs), fh = hgt(img.friend, fs);
    const seed = this.ch.seed + this.page * 17;
    // 자리(이동·높이·기울기)는 매끄러운 시간으로, 몸짓(다리·고개·꼬리)은 12fps로 → 걸음은 그림책처럼, 이동은 부드럽게
    const ps = (a0) => {
      const a = params.loopwalk ? { ...a0, t: window.__gaitT != null ? window.__gaitT : 1.6 + a0.t % 2.2 } : a0;   // 검수용: 걷기를 되풀이 (__gaitT로 시각 고정)
      if (ANIM === 'puppet') {
        // 종이 인형: 사진을 휘지 않음 (다리·고개·꼬리 고정). 몸 전체만 매끄럽게 움직이고,
        // 걸을 땐 간 거리에 맞춰 앞뒤로 살짝 흔들리며 콩콩 (오린 종이를 막대로 움직이는 그림자극처럼)
        const ts = Math.floor(a.t * C.puppetFps) / C.puppetFps;   // 스톱모션: 자리까지 1초에 몇 번만 바뀜
        const m = pose({ ...a, t: ts }), b = pose({ ...a, t: ts - .05 });
        const v = Math.abs(m.x - b.x) / .05, sz = a.size;
        m.nod = 0; m.wag = 0; m.legs = 0; m.legA = null; m.legL = null; m.waveA = 0;
        if (Math.abs(m.sy - 1) < .03) { m.sy = 1; m.sx = 1; }   // 숨쉬기 같은 작은 늘었다 줄었다는 없앰 (착지 찌그러짐만 남김)
        const go = Math.min(1, v / 40);
        if (go > 0 && Math.abs(m.y - G) < 2) {
          if (C.hoppers.includes(a.id)) {
            // 폴짝폴짝은 motion.js의 깡충 걸음이 함 (config.story.hop)
          } else {
            const ph = m.x / (sz * .28) * Math.PI;
            m.rot += Math.sin(ph) * .05 * go;
            m.y -= Math.abs(Math.sin(ph)) * sz * .03 * go;
          }
        }
        m.rot = Math.max(-.07, Math.min(.07, m.rot));   // 몸을 크게 흔들지 않게
        return m;
      }
      const tq2 = params.loopwalk ? step12(a.t) : tq;
      const q = pose({ ...a, t: tq2 }), m = pose({ ...a, t: a.t });
      Object.assign(q, { x: m.x, y: m.y, rot: m.rot, sx: m.sx, sy: m.sy, alpha: m.alpha, waterY: m.waterY });
      q.nod *= C.motionK; q.wag *= C.motionK; q.legs *= C.motionK; q.waveA *= C.motionK;
      return q;
    };
    const H0 = ps({ ...base, id: s.hero, size: hs, h: hh, who: 'h', seed, otherX: null });
    const F0 = ps({ ...base, id: s.friend, size: fs, h: fh, who: 'f', seed: seed + 5, otherX: H0.x });
    // 친구 쪽: 아이가 만든 친구가 까만 그림자로 나타났다가 색을 입음
    if (pg.pro === 'friend') {
      const m = this.made;
      if (!m || !m.shown) F0.alpha = 0;
      else {
        const a = this.now - m.shown;
        F0.alpha = ease(a / .7);
        F0.ink = 1 - ease((a - 1) / 1.2);
        if (a < 1.4) F0.fx.push({ type: 'sparkle', age: a, x: F0.x, y: F0.y - fh * .7 });
      }
    }
    if (s.solo || (this.made && this.made.solo)) F0.alpha = 0;   // 혼자 떠나는 이야기
    const H1 = ps({ ...base, id: s.hero, size: hs, h: hh, who: 'h', seed, otherX: F0.alpha ? F0.x : null });

    // 카메라: 연출마다 구도(넓게/둘/가까이), 인물을 부드럽게 따라감
    const shot = C.shots[beat] || [1, 1.05];
    const z = shot[0] + (shot[1] - shot[0]) * ease(t / 12);
    const xs = [H1, F0].filter((q) => q.alpha).map((q) => q.x);
    let fx = xs.reduce((a, b) => a + b, 0) / xs.length;
    if (pg.mirror) fx = W - fx;
    const lim = (z - 1) * W / 2, limY = (z - 1) * H / 2;
    const tx = Math.max(-lim, Math.min(lim, (W / 2 - fx) * z));
    const ty = Math.max(-limY, Math.min(limY, (H / 2 - (G - 240)) * z + (shot[2] || 0)));
    if (!this.cam || t < .05) this.cam = { x: tx, y: ty };
    const k = Math.min(1, (this.dt || .016) * 1.2);
    this.cam.x += (tx - this.cam.x) * k;
    this.cam.y += (ty - this.cam.y) * k;

    // 인물은 뒤집힌 장소 위에서도 같은 좌표계 (거울이면 x를 뒤집음)
    const list = [[img.friend, s.friend, F0, fs], [img.hero, s.hero, H1, hs]];
    if (pg.mirror) for (const [, , P] of list) { P.x = W - P.x; P.flip = !P.flip; for (const e of P.fx) e.x = W - e.x; }
    // 화면(0~1) ↔ 그림 좌표
    const toScr = (x, y) => [((x - W / 2) * z + this.cam.x + W / 2) / W, ((y - H / 2) * z + this.cam.y + H / 2) / H];
    this.heroAt = toScr(H1.x, H1.y - hh * .5);
    this.heroP = H1;   // 검수용
    this.view = { z, cam: { ...this.cam }, mirror: pg.mirror, hero: [toScr(H1.x, H1.y - hh), toScr(H1.x, H1.y), hs * z / W],
      friend: F0.alpha ? [toScr(F0.x, F0.y - fh), toScr(F0.x, F0.y), fs * z / W] : null };
    const m = this.mode;
    // 그림자 괴물: 아기 동물 그림이 크게 늘어나 일렁이는 그림자. 등불이 다가갈수록 작아지고, 찾으면 진짜 모습
    this.giant = null;
    if ((pg.giant || pg.baby) && this.img.baby) {
      const bs = C.friendSize * .62, bh = hgt(this.img.baby, bs);
      const gx = W * .74;
      let reveal = pg.baby ? 1 : 0;
      // 갈림길에서 용기 내 물으면 그림자가 흠칫 작게 움츠림
      if (pg.choice && m.done && m.pick === 'open') reveal = .28 * ease((this.now - m.t) / 1);
      if (pg.lamp) {
        if (m.done) reveal = ease((this.now - m.t) / 1.2);
        else if (m.lamp && this.view) {
          const bx = toScr(pg.mirror ? W - gx : gx, G - bh * .5);
          const d = Math.hypot((m.lamp[0] - bx[0]) * 1.78, m.lamp[1] - bx[1]);
          reveal = Math.max(0, 1 - d / .5) * .35;   // 가까이 비출수록 그림자가 줄어듦
        }
        const bx = toScr(pg.mirror ? W - gx : gx, G - bh * .5);
        m.targets = [bx];
      }
      this.giant = { reveal, bs, bh, x: gx };
      // 아기 동물 (드러난 만큼, 또는 함께 가는 쪽에서)
      if (reveal > .5 || pg.baby) {
        const Q = pose({ ...base, t: tq, id: s.baby, size: bs, h: bh, who: 'f', beat: 'ready', seed: seed + 13, otherX: H1.x });
        Q.x = pg.baby ? F0.x + (F0.x > H1.x ? 190 : -190) : gx;
        Q.alpha *= pg.baby ? 1 : ease((reveal - .5) * 2);
        if (pg.mirror && !pg.baby) Q.x = W - Q.x;
        Q.flip = Q.x > H1.x;
        list.splice(1, 0, [this.img.baby, s.baby, Q, bs]);
      }
    }
    if (pg.play === 'stones' && m.stones) {
      const st = m.stones, k = m.done ? st.length : m.k;
      const bank = (st[0].x - 160);
      let x = bank, y = G, j = -1;
      for (let i = 0; i < k; i++) if (st[i].at >= 0 || m.done) j = i;
      if (j >= 0) {
        const s = st[j], from = j ? st[j - 1] : { x: bank, y: G }, u = m.done && st[j].at < 0 ? 1 : Math.min(1, (this.now - s.at) / .5);
        x = from.x + (s.x - from.x) * u; y = from.y + (s.y + 10 - from.y) * u - Math.sin(Math.PI * u) * 120;
        if (m.done && j === st.length - 1) {   // 마지막 연잎에서 건너편 땅으로: 친구 바로 앞에 멈춤 (겹치지 않게)
          const v = Math.min(1, (this.now - m.t) / .6), tx = F0.alpha ? F0.x - (hs + fs) * .45 : st[j].x + 220;
          x += (tx - x) * v; y += (G - y) * v;
        }
      }
      H1.x = x; H1.y = y; H1.flip = false;
    }
    if (!this.heroPat || this.heroPat.page !== this.page || Math.abs(H1.x - this.heroPat.x) > 1.5) this.heroMoveAt = this.now;   // 주인공이 마지막으로 움직인 때
    this.heroPat = { x: H1.x, y: H1.y, w: hs, h: hh, page: this.page };
    this.friendAt = F0.alpha ? F0.x : null;
    // 쓰다듬기가 끝나면 주인공이 기뻐서 깡충
    // 손바닥이 닿아 있는 동안: 눈을 감듯 고개를 숙이고 살짝 몸을 기댐
    if (pg.play === 'pat' && !m.done && m.rub > .02) { const r = m.rub; H1.y -= Math.abs(Math.sin(this.now * 7)) * 10 * r; }   // 손바닥이 닿아 있는 동안 기분 좋아 통통
    if (pg.play === 'pat' && m.done) { const a = this.now - m.t; if (a < 1.6) { H1.y -= Math.abs(Math.sin(a * 7)) * 40 * (1 - a / 1.6); H1.fx.push({ type: 'sparkle', age: a % 1.4, x: H1.x, y: H1.y - hh * .8 }); } }
    // 별 조각 (화면 자리를 기억해 손과 비교)
    this.starAt = pg.star && !this.starGot ? toScr(pg.star.x, pg.star.y) : null;
    // 갈림길: 쥐는 만큼 웅크리고, 펴는 만큼 고개를 듦. 정해지면 작은 동물이 쏙 나옴
    if (pg.choice) {
      // (그림자 괴물 갈림길에는 작은 동물이 나오지 않음)
      const kf = m.done ? (m.pick === 'fist' ? 1 : 0) : m.k.fist, ko = m.done ? (m.pick === 'open' ? 1 : 0) : m.k.open;
      H1.sy *= 1 - .13 * kf; H1.sx *= 1 + .05 * kf; H1.nod += .18 * kf;
      if (ANIM === 'puppet') H1.y += 10 * kf;   // 종이 인형: 웅크리는 대신 살짝 내려앉음
      H1.nod -= .25 * ko;
      if (m.done && m.pick === 'open') H1.y -= Math.abs(Math.sin((this.now - m.t) * 6)) * 18 * Math.max(0, 1 - (this.now - m.t) / 2);
      if (m.done && this.img.critter && pg.choice.critter) {
        const cs = C.friendSize * .8 * big(pg.choice.critter);
        const Q = pose({ ...base, t: tq, id: pg.choice.critter, size: cs, h: hgt(this.img.critter, cs), who: 'f', beat: 'ready', seed: seed + 9, otherX: H1.x });
        Q.alpha *= ease((this.now - m.t) / .6);
        if (pg.mirror) { Q.x = W - Q.x; Q.flip = !Q.flip; }
        Q.flip = Q.x > H1.x;
        list.splice(1, 0, [this.img.critter, pg.choice.critter, Q, cs]);
      }
    }
    // 등불: 숨은 것들 (친구 + 반짝이는 것 둘). 화면 자리를 기억해 손과 비교
    if (pg.lamp && !pg.giant) {
      if (!m.orbs) {
        const r = (i) => ((Math.sin((seed + i) * 91.7) * 43758.5) % 1 + 1) % 1;
        m.orbs = [0, 1].map((i) => ({ x: W * (.18 + .64 * r(i * 2 + 1)), y: G - 180 - 260 * r(i * 2 + 2) }));
      }
      const tg = m.orbs.map((o) => toScr(pg.mirror ? W - o.x : o.x, o.y));
      if (F0.alpha) tg.push(toScr(F0.x, F0.y - fh * .5));
      m.targets = tg;
    }
    // 손이 가까이 오면 동물이 돌아보고 깡총 (그림자 극에서도)
    if (this.hand && this.turn === 0) {
      const hx = (this.hand[0] * W - W / 2 - this.cam.x) / z + W / 2, hy = (this.hand[1] * H - H / 2 - this.cam.y) / z + H / 2;
      for (const [im, , P, sz] of list) {
        if (!P.alpha) continue;
        const cy = P.y - hgt(im, sz) * .5;
        const k = Math.max(0, 1 - Math.hypot(hx - P.x, hy - cy) / C.poke);
        if (k <= 0) continue;
        P.flip = hx < P.x;
        if (k > .4) sfx.poke();
        P.nod -= .22 * k;
        P.wag += Math.sin(tq * 14) * .3 * k;
        P.y -= Math.abs(Math.sin(tq * 7)) * 16 * k;
      }
    }

    // 색 그림, 그다음 같은 구도의 깊이 그림
    // 깊이 그림은 실루엣이 보일 때만 (색이 다 든 뒤로는 안 그림)
    const needS = this.colorOf(this.page) < 1 || (this.turn > 0 && this.colorOf(this.prevPage) < 1);
    for (const [target, sil] of needS ? [[fb, false], [fbS, true]] : [[fb, false]]) {
      target.begin();
      p.clear();
      p.push();
      p.resetShader();
      p.scale(p.width / W);
      p.translate(this.cam.x, this.cam.y);
      p.scale(z);
      p.translate(-W / 2, -H / 2);
      const mir = (fn) => { p.push(); if (pg.mirror) { p.translate(W, 0); p.scale(-1, 1); } fn(); p.pop(); };
      mir(() => p.image(sil ? place.depth : place.back, 0, 0, W, H));
      if (!sil && pg.light === 'night' && !pg.nostars) mir(() => this.nightStars(place, seed));   // 밤하늘 별 (글에 '별'이 나오면 실제로 보이게)
      if (this.giant && this.giant.reveal < 1) this.drawGiant(pg, sil, base, seed);
      if (!sil && pg.play === 'stones') this.drawPlay('stones', pg);   // 연잎은 물 위, 동물 발밑에 (동물보다 먼저)
      if (!sil && pg.play === 'treasure') this.drawPlay('treasure', pg, 'back');   // 보물 상자도 동물 뒤
      if (!sil && pg.play === 'igloo') this.drawPlay('igloo', pg, 'back');         // 쌓이는 이글루도 동물 뒤
      if (!sil && pg.iglooDone && this.img.igloo && this.iglooAt) {                // 다 지은 이글루는 뒤 쪽들에도
        const im = this.img.igloo, w = 560, h = w * im.height / im.width;
        p.noTint();
        p.image(im, this.iglooAt - w / 2, G - 6 - h, w, h);
      }
      if (!sil) for (const [im, id, P] of list) if (P.alpha && P.shadow) this.shadowOf(im, P, id === s.hero ? hs : fs);
      for (const [im, id, P, sz] of list) if (P.alpha) this.actor(im, id, P, sz, sil);
      if (!sil) for (const [, , P] of list) this.effects(P.fx);
      if (!sil && pg.lamp && m.orbs && !pg.giant) this.orbs(m, pg);
      if (!sil && pg.play && C.plays[pg.play] && pg.play !== 'fog' && pg.play !== 'stones') this.drawPlay(pg.play, pg);

      if (!sil && m.fx.length && m.targets) this.foundFx(m, toScr);
      mir(() => (sil ? this.mono(place.front, 0, 0, W, H, 1) : p.image(place.front, 0, 0, W, H)));
      // 앞 풀숲이 발을 덮지 않게: 동물의 아래쪽(다리·발)만 풀 위에 한 번 더 (몸은 풀 사이에 그대로)
      if (!sil) for (const [im, id, P, sz] of list) if (P.alpha && !P.ink && !swimming(P.kind)) this.actor(im, id, P, sz, false, C.feetClip);
      if (!sil && pg.play === 'fog') this.drawPlay('fog', pg);   // 안개는 앞 풀숲 위에
      if (!sil && pg.forkOpts) this.drawFork(pg);
      this.weatherSprites(pg, t, sil);
      p.pop();
      target.end();
    }
  }

  // 큰 그림자: 아기 동물을 3배 넘게 늘려 짙은 남보라 그림자로, 천천히 일렁임 (날카로운 모양 없이)
  drawGiant(pg, sil, base, seed) {
    const g = this.giant, im = this.img.baby, p = this.p;
    const k = 3.3 - 2.3 * ease(g.reveal);                 // 비출수록 작아짐
    const P = pose({ ...base, t: step12(this.now), id: this.story.baby, size: g.bs, h: g.bh, who: 'f', beat: 'wait', seed: seed + 13, otherX: null });
    P.x = pg.mirror ? W - g.x : g.x;
    P.y = G - 30;
    P.flip = !pg.mirror;
    P.rot = Math.sin(this.now * .7) * .035;
    P.sx = k * (1 + Math.sin(this.now * 1.1) * .025);
    P.sy = k * (1 + Math.sin(this.now * .9 + 1) * .02);
    P.ink = 1;
    P.alpha = .62 * (1 - ease(g.reveal));
    P.nod = Math.sin(this.now * .8) * .05; P.wag = 0; P.legs = 0;
    this.actor(im, this.story.baby, P, g.bs, sil);
  }

  // 등불 쪽: 어둠 속 작은 반딧불 병 같은 빛 (찾으면 커지고 밝아짐)
  orbs(m, pg) {
    const p = this.p, dot = this.img.dot;
    m.orbs.forEach((o, i) => {
      const x = pg.mirror ? W - o.x : o.x, f = m.found.has(i);
      const pulse = .8 + .2 * Math.sin(this.now * 3 + i * 2);
      const sz = (f ? 150 : 70) * pulse;
      p.tint(255, 214, 130, f ? 230 : 170);
      p.image(dot, x - sz / 2, o.y - sz / 2, sz, sz);
      p.tint(255, 246, 210, 255);
      p.image(dot, x - sz * .15, o.y - sz * .15, sz * .3, sz * .3);
    });
    p.noTint();
  }

  // 찾았을 때 반짝 (화면 자리 → 그림 자리)
  foundFx(m, toScr) {
    const v = this.view;
    const fx = m.fx.filter((e) => this.now - e.t < 1.4).map((e) => {
      const t = m.targets[e.key];
      const x = (t[0] * W - W / 2 - v.cam.x) / v.z + W / 2, y = (t[1] * H - H / 2 - v.cam.y) / v.z + H / 2;
      return { type: 'sparkle', age: this.now - e.t, x, y };
    });
    this.effects(fx);
  }

  // 그림을 모양만 한 밝기로 (깊이 그림용)
  mono(im, x, y, w, h, v) {
    const p = this.p, sh = this.msh;
    p.push();
    p.shader(sh);
    sh.setUniform('uImg', im);
    sh.setUniform('uVal', v);
    p.noStroke();
    p.rect(x, y, w, h);
    p.resetShader();
    p.pop();
  }

  // 손 그림자: 관절로 손 모양을 그려 작은 판에 (셰이더가 번지게 얹음)
  drawHand() {
    const p = this.p, fb = this.fbH, inp = this.input;
    const hands = inp && !params.still ? inp.visible(.3) : [];
    fb.begin();
    p.clear();
    if (hands.length) {
      const ys = (config.input.camW / config.input.camH) / (W / H);
      p.push();
      p.resetShader();
      p.scale(fb.width / W);
      p.translate(-W / 2, -H / 2);
      p.stroke(0, 255);
      p.fill(0, 255);
      for (const h of hands) {
        const q = h.kp.map(([x, y]) => [x * W, (.5 + (y - .5) / ys) * H]);
        const hs = Math.hypot(q[9][0] - q[0][0], q[9][1] - q[0][1]);
        p.strokeWeight(hs * .62);
        p.line(q[0][0], q[0][1], q[0][0] + (q[0][0] - q[9][0]) * 4, q[0][1] + (q[0][1] - q[9][1]) * 4);
        p.strokeWeight(hs * .3);
        p.beginShape();
        for (const i of [0, 1, 2, 5, 9, 13, 17]) p.vertex(q[i][0], q[i][1]);
        p.endShape(p.CLOSE);
        for (const f of [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]]) {
          p.strokeWeight(hs * (f[0] === 1 ? .26 : .2));
          for (let i = 0; i < 3; i++) p.line(q[f[i]][0], q[f[i]][1], q[f[i + 1]][0], q[f[i + 1]][1]);
        }
      }
      p.pop();
    }
    fb.end();
    return hands.length ? Math.max(...hands.map((h) => h.fade)) : 0;
  }

  // 꽃잎·낙엽이 바람에 날림 (그림 재료 조각)
  weatherSprites(pg, t, sil = false) {
    const p = this.p;
    if (pg.weather === 'snow' && !sil && this.img.dot) {      // 눈송이: 천천히 흔들리며 내림
      for (let i = 0; i < 70; i++) {
        const h1 = ((i * 73.1) % 1 + (i * .618)) % 1, h2 = ((i * 31.7) % 1 + i * .414) % 1;
        const sp = 30 + h2 * 40, sz = 14 + h1 * 20;
        const y = ((h1 * (H + 100) + t * sp) % (H + 100)) - 50;
        const x = ((h2 * W + Math.sin(t * (.6 + h1) + i) * 40 + t * 12) % (W + 60)) - 30;
        p.tint(255, 255, 255, 235 * (.7 + .3 * h2)); p.image(this.img.dot, x - sz / 2, y - sz / 2, sz, sz);
      }
      p.noTint();
      return;
    }
    const w = pg.weather === 'petals' && !(pg.place || '').startsWith('sea') ? 'petals' : (pg.place || '').startsWith('forest') && pg.weather !== 'rain' ? 'leaves' : null;
    if (!w) return;
    const ims = w === 'petals' ? this.img.petals : this.img.leaves;
    const n = w === 'petals' ? 16 : 10;
    for (let i = 0; i < n; i++) {
      const h1 = ((i * 73.1) % 1 + (i * .618)) % 1, h2 = ((i * 31.7) % 1 + i * .414) % 1;
      const sp = 40 + h2 * 50;
      const y = ((h1 * (H + 200) + t * sp) % (H + 200)) - 100;
      const x = ((h2 * W + t * (30 + h1 * 40) + Math.sin(t * (.8 + h1) + i) * 60) % (W + 100)) - 50;
      const im = ims[i % ims.length], sz = w === 'petals' ? 26 + h1 * 18 : 34 + h1 * 20;
      p.push();
      p.translate(x, y);
      p.rotate(t * (.6 + h2) + i);
      p.scale(1, .55 + .45 * Math.sin(t * 2 + i));     // 뒤집히며 떨어짐
      if (sil) this.mono(im, -sz / 2, -sz / 2, sz, sz * im.height / im.width, .95);
      else { p.tint(255, 220); p.image(im, -sz / 2, -sz / 2, sz, sz * im.height / im.width); }
      p.pop();
    }
    p.noTint();
  }

  shadowOf(im, P, size) {
    const p = this.p;
    const s = size / Math.max(im.width, im.height), w = im.width * s;
    const lift = Math.max(0, G - P.y), k = Math.max(.25, 1 - lift / 500);
    p.tint(255, 255 * P.shadow * k);
    p.image(this.img.shadow, P.x - w * .45 * k, G - 16, w * .9 * k, 32);
    p.noTint();
  }

  // 동물 하나: 종이 인형처럼 부위를 구부려 그림 (actor 셰이더)
  actor(im, id, P, size, sil = false, clip = 0) {
    const p = this.p, sh = this.ash, pad = .18;
    const s = size / Math.max(im.width, im.height);
    const w = im.width * s, h = im.height * s;
    p.push();
    p.translate(P.x, P.y);
    p.rotate(P.rot);
    // 종이 인형: 사진을 늘이거나 휘지 않음 (자리·기울기·뒤집기만). 몸짓 값이 어디서 들어와도 여기서 막음
    const rigid = ANIM === 'puppet';
    const sx = rigid ? 1 : P.sx, sy = rigid ? 1 : P.sy;
    p.scale((P.flip ? -1 : 1) * sx, sy);
    p.shader(sh);
    sh.setUniform('uImg', im);
    sh.setUniform('uPad', pad);
    sh.setUniform('uRig', rigOf(id));
    sh.setUniform('uNod', rigid ? 0 : P.nod);
    sh.setUniform('uWag', rigid ? 0 : P.wag);
    sh.setUniform('uLegs', rigid ? 0 : P.legs);
    sh.setUniform('uLegPh', P.legPh);
    sh.setUniform('uWaveA', rigid ? 0 : P.waveA);
    sh.setUniform('uWavePh', P.wavePh);
    sh.setUniform('uFlap', P.flap);
    // 다리 관절: 그림 좌표 → 셰이더 좌표(여백 포함은 셰이더가 q로 바꿔 줌)
    const lg = ANIM === 'puppet' ? [] : LEGS[id] || [];   // 종이 인형: 다리를 자르지 않음
    sh.setUniform('uNLeg', lg.length);
    const far = [0, 0, 0, 0];
    for (let i = 0; i < 4; i++) {
      const l = lg[i] || [0, 0, 0, 0, 2, 2, 0];
      sh.setUniform('uLB' + i, [l[0], l[1], l[4], l[5]]);
      sh.setUniform('uLP' + i, [l[2], l[3], (P.legA && P.legA[i]) || 0, (P.legL && P.legL[i]) || 0]);
      far[i] = l[6] === 1 || l[6] === 3 ? 1 : 0;
    }
    sh.setUniform('uLR', far);
    sh.setUniform('uAsp', im.width / im.height);
    const wg = WINGS[id];
    sh.setUniform('uNWing', wg ? 2 : 0);
    sh.setUniform('uW0', wg ? wg[0] : [0, 0, 1, 0]);
    sh.setUniform('uW1', wg ? wg[1] : [0, 0, 1, 0]);
    sh.setUniform('uWA', P.wing || [0, 0]);
    // 물 높이(화면) → 그림 안 높이 (회전은 무시)
    let wv = -1;
    if (P.waterY != null) wv = ((P.waterY - P.y) / sy + h * .96) / h;
    sh.setUniform('uWater', wv < -.5 ? -1 : (wv - .5) / (1 + 2 * pad) + .5);
    sh.setUniform('uTime', this.now);
    sh.setUniform('uAlpha', P.alpha);
    sh.setUniform('uWaterC', [.62, .74, .76]);
    sh.setUniform('uMono', sil ? 1 : 0);
    sh.setUniform('uInk', P.ink || 0);
    sh.setUniform('uClip', clip);
    // 콜라주 흰 종이 테두리: 화면에서 일정한 두께(px) → 그림 좌표로. 그림자극(실루엣)·깊이 그림에는 없음
    sh.setUniform('uRim', sil ? 0 : C.rim.on * (1 - (P.ink || 0)));
    sh.setUniform('uRimR', [C.rim.px / w, C.rim.px / h]);   // 셰이더의 q는 그림 좌표 (0~1 = w, h)
    sh.setUniform('uShOff', [C.rim.shadow[0] / w * (P.flip ? -1 : 1), C.rim.shadow[1] / h]);
    p.noStroke();
    p.rect(-w / 2 - w * pad, -h * .96 - h * pad, w * (1 + 2 * pad), h * (1 + 2 * pad));
    p.resetShader();
    p.pop();
  }

  // 먼지, 물결, 물보라, 반짝이 (부드러운 물감 점)
  effects(fx) {
    const p = this.p, dot = this.img.dot;
    for (const e of fx) {
      const a = e.age;
      if (e.type === 'dust' && a < .6) {
        for (let i = 0; i < 6; i++) {
          const ang = Math.PI * (i / 5), r = 18 + a * 90;
          p.tint(222, 206, 172, 150 * (1 - a / .6));
          const sz = 22 + a * 30;
          p.image(dot, e.x + Math.cos(ang) * r * (i % 2 ? 1 : -1) - sz / 2, e.y - Math.sin(ang) * r * .35 - sz / 2 - 6, sz, sz);
        }
      } else if (e.type === 'ring' || e.type === 'wake') {
        const k = e.type === 'ring' ? a / 1.8 : a / 1.2;
        p.noFill();
        p.stroke(238, 244, 240, 120 * (1 - k));
        p.strokeWeight(2);
        p.ellipse(e.x, e.y + 4, 60 + k * 160, (60 + k * 160) * .18);
        p.noStroke();
      } else if (e.type === 'splash' && a < .5) {
        for (let i = 0; i < 9; i++) {
          const vx = (i - 4) * 38, vy = 260 + (i % 3) * 60;
          const x = e.x + vx * a, y = e.y - vy * a + 520 * a * a;
          p.tint(240, 246, 244, 210 * (1 - a / .5));
          p.image(dot, x - 9, y - 9, 18, 18);
        }
      } else if (e.type === 'sparkle' && a < 1.4) {
        const k = a / 1.4;
        for (let i = 0; i < 3; i++) {
          p.tint(250, 226, 150, 220 * Math.sin(Math.PI * k));
          const sz = 10 + i * 4;
          p.image(dot, e.x + (i - 1) * 26 - sz / 2, e.y - k * 40 - i * 12 - sz / 2, sz, sz);
        }
      }
    }
    p.noTint();
  }

  draw(T) {
    const p = this.p, sh = this.sh;
    const pg = this.pages[this.page];
    const t = T - this.t0;
    this.drawPage(this.cur, this.curS, pg, t);
    // 손 그림자는 친구를 만드는 쪽에서만 (다른 쪽에서는 비추지 않음)
    const fp = pg.pro === 'friend' && !this.made && this.turn === 0;
    const handA = fp ? this.drawHand() : 0;
    const lt = (q) => C.light[q.end ? 'night' : q.light] || C.light.day;
    let L = lt(pg);
    if (pg.clear && this.jumped) { const k = ease((this.now - this.jumpAt) / 1.5); L = L.map((v, i) => v + (C.light.gold[i] - v) * k); }
    // 이불 덮기: 손을 내리는 만큼 노을 → 밤, 별이 하나씩
    if (pg.blanket) { const k = ease(this.mode.tuck); L = C.light.dusk.map((v, i) => v + (C.light.night[i] - v) * k); }
    if (this.turn === 0) this.prevL = L;
    p.shader(sh);
    sh.setUniform('uRes', [p.width * p.pixelDensity(), p.height * p.pixelDensity()]);
    sh.setUniform('uTime', T);
    sh.setUniform('uCur', this.cur);
    sh.setUniform('uPrev', this.prev);
    sh.setUniform('uFrame', this.img.frame);
    sh.setUniform('uTurn', this.turn);
    sh.setUniform('uReveal', this.reveal);
    sh.setUniform('uFade', this.fade);
    sh.setUniform('uLight', L);
    sh.setUniform('uLightP', this.prevL || L);
    sh.setUniform('uPaperC', C.paper);
    // 날씨: 비, 안개, 반딧불이 (참여 컷에서 손을 들면 비가 그치고 반딧불이가 늘어남)
    const wv = (q, jumpedAt) => {
      const after = q.join && this.jumped ? ease((this.now - this.jumpAt) / 1.5) : 0;
      return [q.weather === 'rain' ? (q.play === 'storm' ? (q === this.pages[this.page] ? 1 - ease(this.mode.push || 0) : (this.mode.done ? 0 : 1)) : 1 - (q.clear ? after : 0)) : 0, q.weather === 'mist' ? 1 : 0,
        q.weather === 'fireflies' ? 1 + after : 0, 0];
    };
    const W0 = wv(pg);
    if (this.turn === 0) this.prevW = W0;
    sh.setUniform('uWeather', W0);
    sh.setUniform('uWeatherP', this.prevW || W0);
    // 실루엣 동화
    sh.setUniform('uCurS', this.curS);
    sh.setUniform('uPrevS', this.prevS);
    sh.setUniform('uColA', this.colorOf(this.page));
    sh.setUniform('uColP', this.colorOf(this.prevPage));
    // 색 번짐: 첫 쪽에서 손 자리부터 (한 번)
    let bl = [0, 0, -1];
    if (this.bloom && this.page === this.J) {
      bl = [this.bloom.x, this.bloom.y, params.bloom != null ? params.bloom : Math.min(1, (this.now - this.bloom.t0) / C.bloomSec)];
    }
    sh.setUniform('uBloom', bl);
    const hp = this.handAt || [.5, .5];
    sh.setUniform('uHand', [hp[0], hp[1], this.glim * .9, C.glimpse]);
    sh.setUniform('uHandTex', this.fbH);
    // 등불: 어둠 세기(찾으면 걷힘), 손 자리, 찾은 것들의 빛
    const mo = this.mode;
    const lampK = pg.lamp && this.turn === 0 ? (mo.done ? 1 - ease((this.now - mo.t) / 1.6) : 1) : 0;   // 쪽이 열릴 때부터 어둡게 (밝았다 어두워지지 않게)
    const lh = mo.lamp || [-2, -2];
    sh.setUniform('uLamp', [lh[0], lh[1], lampK, C.lampR]);
    sh.setUniform('uStar', this.starAt && this.turn === 0 ? [this.starAt[0], this.starAt[1], 1] : [0, 0, 0]);
    for (let i = 0; i < 3; i++) {
      const t = mo.targets && mo.targets[i];
      sh.setUniform('uF' + i, t && mo.found.has(i) ? [t[0], t[1], 1] : [-2, -2, 0]);
    }
    const FK = config.friend.shadowK;
    sh.setUniform('uHandK', fp ? (FK[0] + (FK[1] - FK[0]) * Math.min(1, this.fhold / config.birth.holdSec)) * handA : 0);
    const sky = (q) => (C.silSky[q.end ? 'night' : q.light] || C.silSky.day).map(hex);
    const [s0, s1, s2] = sky(pg), [p0, p1, p2] = sky(this.pages[this.prevPage] || pg);
    sh.setUniform('uSkyTintK', this.page === this.J && this.bloom && bl[2] < 1 ? .28 * (1 - bl[2]) : 0);
    sh.setUniform('uSkyT', s0); sh.setUniform('uSkyM', s1); sh.setUniform('uSkyB', s2);
    sh.setUniform('uSkyTP', p0); sh.setUniform('uSkyMP', p1); sh.setUniform('uSkyBP', p2);
    p.rect(-p.width / 2, -p.height / 2, p.width, p.height);
  }
}
