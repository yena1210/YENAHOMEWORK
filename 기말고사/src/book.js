// 도감: 저장(localStorage)과 도감에 들어가는 그림들
// A 손 그림자 / A 동물 그림자 / B 레이스 실루엣 / C 도판(그 세계 속 동물)
import { config } from './config.js';
import { pose, G, WATER } from './motion.js';

const KEY = 'shadowBook';
const W = 1920;
const C = config.story;

export function loadBook() {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; }
}
export function saveBook(b) {
  try { localStorage.setItem(KEY, JSON.stringify(b)); } catch (e) { /* 저장이 막혀도 계속 */ }
}

// 동화를 다 읽으면 그 친구 쪽에 동화를 붙여 둠 (다시 보기용)
export function addStory(born, s) {
  const b = loadBook();
  const e = b.find((x) => x.born === born);
  if (!e) return;
  const { title, plot, world, hero, friend, friendName, event, move, cuts, traits, trait } = s;
  e.story = { title, plot, world, hero, friend, friendName, event, move, cuts, traits, trait };
  e.read = (e.read || 0) + 1;
  saveBook(b);
}

// ---------- 그림 ----------
const imgs = {};
export function img(src) {
  if (!imgs[src]) {
    imgs[src] = new Promise((ok) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => ok(null);
      i.src = src;
    });
  }
  return imgs[src];
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// A: 손 그림자 (저장된 관절로 손 모양을 다시 그림). 팔은 그림 밖으로 이어짐
export function handShadow(kps, size = 360, arm = 4) {
  const c = canvas(size, size);
  const g = c.getContext('2d');
  if (!kps || !kps.length) return c;
  const hands = kps.map((k) => k.map(([x, y]) => [x * 4 / 3, y]));   // 카메라 4:3
  const all = hands.flat();
  const xs = all.map((q) => q[0]), ys = all.map((q) => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const s = size * .72 / Math.max(x1 - x0, y1 - y0);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const P = (q) => [size / 2 + (q[0] - cx) * s, size / 2 + (q[1] - cy) * s];
  g.filter = `blur(${size * .006}px)`;
  g.fillStyle = g.strokeStyle = '#1c1b1a';
  g.lineCap = g.lineJoin = 'round';
  for (const h of hands) {
    const p = h.map(P);
    const hs = Math.hypot(p[9][0] - p[0][0], p[9][1] - p[0][1]);
    // 팔
    const ax = p[0][0] - p[9][0], ay = p[0][1] - p[9][1];
    g.lineWidth = hs * .62;
    g.beginPath(); g.moveTo(...p[0]); g.lineTo(p[0][0] + ax * arm, p[0][1] + ay * arm); g.stroke();
    // 손바닥
    g.beginPath();
    [0, 1, 2, 5, 9, 13, 17].forEach((i, j) => (j ? g.lineTo(...p[i]) : g.moveTo(...p[i])));
    g.closePath(); g.fill();
    g.lineWidth = hs * .3; g.stroke();
    // 손가락 (끝으로 갈수록 가늘게)
    for (const f of [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]]) {
      for (let i = 0; i < 3; i++) {
        g.lineWidth = hs * (f[0] === 1 ? .27 : .21) * (1 - i * .1);
        g.beginPath(); g.moveTo(...p[f[i]]); g.lineTo(...p[f[i + 1]]); g.stroke();
      }
    }
  }
  return c;
}

// C: 수채화 동물 (동화에 나오는 그 그림), 정사각 칸에 맞춤
export async function colorCut(id, size = 360) {
  const c = canvas(size, size);
  const im = await img(`assets/processed/story/animals/${id}.webp`);
  if (!im) return c;
  const k = size * .92 / Math.max(im.width, im.height);
  const w = im.width * k, h = im.height * k;
  c.getContext('2d').drawImage(im, (size - w) / 2, (size - h) / 2, w, h);
  return c;
}

// SDF 실루엣(assets/processed/animals) → 거리 값 (0~1, .5가 테두리)
async function sdf(id) {
  const im = await img(`assets/processed/animals/${id}.png`);
  if (!im) return null;
  const n = im.width, c = canvas(n, n), g = c.getContext('2d');
  g.drawImage(im, 0, 0);
  return { n, d: g.getImageData(0, 0, n, n).data };
}

// A: 동물 그림자 (흑백, 가장자리 살짝 번짐)
// B: 레이스 실루엣 (검정 + 흰 레이스 선)
export async function silhouette(id, lace, size = 360) {
  const f = await sdf(id);
  const c = canvas(size, size);
  if (!f) return c;
  const { n, d } = f;
  const g = c.getContext('2d');
  const out = g.createImageData(size, size);
  const k = n / size;
  const cell = 22;            // 레이스 무늬 칸 (512 기준 px)
  // 거리 값을 부드럽게 읽음 (계단 없이)
  const at = (X, Y) => {
    const x0 = Math.min(n - 2, Math.floor(X)), y0 = Math.min(n - 2, Math.floor(Y)), fx = X - x0, fy = Y - y0;
    const q = (i, j) => d[((y0 + j) * n + x0 + i) * 4];
    return ((q(0, 0) * (1 - fx) + q(1, 0) * fx) * (1 - fy) + (q(0, 1) * (1 - fx) + q(1, 1) * fx) * fy) / 255;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const v = at(x * k, y * k);
      const dist = (.5 - v) * 128 + (lace ? 0 : 2);   // 안쪽으로 몇 px (512 기준). 그림자는 2px 넓혀 가는 다리가 작게 그려도 보이게
      const a = ss(-1.2 * (lace ? .6 : 1.6), 1.2, dist);
      let white = 0;
      if (lace) {
        const X = x * k, Y = y * k;
        white = Math.max(white, 1 - ss(.9, 2, Math.abs(dist - 7)));                      // 안쪽 테두리 선
        // 테두리 안 점선 띠
        const dot = Math.hypot(((X + 3) % 11) - 5.5, ((Y + 3) % 11) - 5.5);
        if (dist > 13 && dist < 19) white = Math.max(white, 1 - ss(1.6, 2.8, dot));
        if (dist > 26) {
          // 육각 격자의 꽃 고리 + 가운데 점 (가장자리 쪽은 스며들듯 옅게)
          const row = Math.floor(Y / cell), ox = row % 2 ? cell / 2 : 0;
          const qx = ((X + ox) % cell) - cell / 2, qy = (Y % cell) - cell / 2;
          const r = Math.hypot(qx, qy), ang = Math.atan2(qy, qx);
          const pet = 6.5 + Math.cos(ang * 6) * 1.2;
          const ring = 1 - ss(.8, 1.7, Math.abs(r - pet));
          const ctr = 1 - ss(1.2, 2.2, r);
          white = Math.max(white, Math.max(ring, ctr) * ss(26, 34, dist));
        }
      }
      const i = (y * size + x) * 4;
      const ink = 28 + white * 215;
      out.data[i] = out.data[i + 1] = out.data[i + 2] = lace ? ink : 28;
      out.data[i + 3] = a * 255;
    }
  }
  g.putImageData(out, 0, 0);
  if (!lace) {
    // 그림자는 살짝 흐리게 (천 스크린에 비친 느낌)
    const b = canvas(size, size), bg = b.getContext('2d');
    bg.filter = `blur(${size * .005}px)`;
    bg.drawImage(c, 0, 0);
    return b;
  }
  return c;
}

// C: 도판. 동화 마지막 장소에서 친구와 나란히 있는 그림책 그림 (5:4)
// framed: 동화 화면과 같은 민속 문양 액자에 넣고, 아래 글 띠에 동화 제목 (16:9, 그날 밤 그 책의 한 장면)
export async function plate(s, w = 1000, h = 800, framed = false) {
  const c = canvas(w, h);
  const g = c.getContext('2d');
  const D = 'assets/processed/story/';
  const place = (s.cuts && s.cuts[s.cuts.length - 1].place) || s.world || 'meadow';
  const [back, front, hero, friend] = await Promise.all([
    img(`${D}worlds/${place}_back.webp`), img(`${D}worlds/${place}_front.webp`),
    img(`${D}animals/${s.hero}.webp`), img(`${D}animals/${s.friend}.webp`),
  ]);
  // 둘이 함께 있는 모습 (동화의 together 장면과 같은 자리)
  const big = (id) => (C.big.includes(id) ? 1.25 : C.small.includes(id) ? .72 : 1);
  const hs = C.heroSize * big(s.hero), fs = C.friendSize * big(s.friend);
  const hgt = (im, sz) => (im ? sz * im.height / Math.max(im.width, im.height) : sz);
  const base = { beat: 'together', world: place, t: 6, jumpAge: -1, arrive: false, traits: s.traits, seed: 11 };
  const F = pose({ ...base, id: s.friend, size: fs, h: hgt(friend, fs), who: 'f', otherX: null });
  // 뛰어오르는 동물(돌고래)은 물 위로 막 솟아오른 순간을 고름
  let Hh = null, best = 1e9;
  const wy = WATER[place] ? WATER[place].y : G;
  for (let t = 6; t < 10; t += .05) {
    const q = pose({ ...base, t, id: s.hero, size: hs, h: hgt(hero, hs), who: 'h', otherX: F.x });
    const err = Math.abs(q.y - (wy - 30));
    if (err < best) { best = err; Hh = q; }
    if (q.kind !== 'leap') break;
  }
  // 둘이 들어오게 자름
  const cw = framed ? W : 1300, ch = cw * h / w;
  const mid = (Hh.x + F.x) / 2;
  const x0 = framed ? 0 : Math.max(0, Math.min(W - cw, mid - cw / 2));
  const y0 = framed ? 0 : Math.max(0, Math.min(1080 - ch, G + 150 - ch));
  const sc = w / cw;
  g.save();
  g.scale(sc, sc);
  g.translate(-x0, -y0);
  if (back) g.drawImage(back, 0, 0, W, 1080);
  for (const [im, P, sz] of s.solo ? [[hero, Hh, hs]] : [[friend, F, fs], [hero, Hh, hs]]) {   // 혼자 떠난 날은 주인공만
    if (!im || !P.alpha) continue;
    // 발밑 그림자
    if (P.shadow) {
      const gr = g.createRadialGradient(P.x, G, 2, P.x, G, sz * .45);
      gr.addColorStop(0, 'rgba(60,48,32,.4)');
      gr.addColorStop(1, 'rgba(60,48,32,0)');
      g.save(); g.translate(0, G); g.scale(1, .16); g.translate(0, -G);
      g.fillStyle = gr; g.fillRect(P.x - sz, G - sz, sz * 2, sz * 2);
      g.restore();
    }
    actor(g, im, P, sz, WATER[place]);
  }
  if (front) g.drawImage(front, 0, 0, W, 1080);
  g.restore();
  if (framed) { await frameIt(g, w, h, s.title || ''); return c; }
  // 종이에 찍힌 그림처럼 살짝 바랜 가장자리
  const v = g.createRadialGradient(w / 2, h / 2, h * .35, w / 2, h / 2, w * .7);
  v.addColorStop(0, 'rgba(243,228,196,0)');
  v.addColorStop(1, 'rgba(243,228,196,.35)');
  g.fillStyle = v;
  g.fillRect(0, 0, w, h);
  return c;
}

// 동화와 같은 액자 + 아래 크림 띠에 글 (도판, 별자리)
export async function frameIt(g, w, h, text) {
  const fr = await img('assets/processed/story/worlds/frame.webp');
  if (fr) g.drawImage(fr, 0, 0, w, h);
  if (!text) return;
  try { await document.fonts.load('700 40px "Noto Serif KR"'); } catch (e) { /* */ }
  const k = w / W;
  g.fillStyle = '#3a2c22';
  g.font = `700 ${Math.round(30 * k * 1.5)}px "Noto Serif KR", serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if ('letterSpacing' in g) g.letterSpacing = `${Math.round(4 * k * 1.5)}px`;
  g.fillText(text, w / 2, (1080 - 64 - 44) * k);
}

// 동물 한 마리 (물에 잠긴 부분은 물빛으로 옅게)
function actor(g, im, P, size, water) {
  const s = size / Math.max(im.width, im.height);
  const w = im.width * s, h = im.height * s;
  const t = canvas(Math.ceil(w), Math.ceil(h)), tg = t.getContext('2d');
  tg.drawImage(im, 0, 0, w, h);
  if (P.waterY != null && water) {
    // 그림 안의 물 높이
    const wy = (P.waterY - P.y) / P.sy + h * .96;
    if (wy < h) {
      tg.globalCompositeOperation = 'source-atop';
      const gr = tg.createLinearGradient(0, wy, 0, wy + h * .14);
      gr.addColorStop(0, 'rgba(158,189,194,.55)');
      gr.addColorStop(1, 'rgba(158,189,194,.85)');
      tg.fillStyle = gr;
      tg.fillRect(0, Math.max(0, wy), w, h);
      tg.globalCompositeOperation = 'destination-out';
      const fade = tg.createLinearGradient(0, wy, 0, wy + h * .14);
      fade.addColorStop(0, 'rgba(0,0,0,.5)');
      fade.addColorStop(1, 'rgba(0,0,0,1)');
      tg.fillStyle = fade;
      tg.fillRect(0, Math.max(0, wy), w, h);
    }
  }
  g.save();
  g.translate(P.x, P.y);
  g.rotate(P.rot);
  g.scale((P.flip ? -1 : 1) * P.sx, P.sy);
  g.globalAlpha = P.alpha;
  g.drawImage(t, -w / 2, -h * .96);
  g.restore();
}

// 성격 표시 (글자 없이): 해(활발) 별(대담) 소용돌이(엉뚱) 하트(다정) 달(수줍음), 아래 점 다섯 개
const ICON = {
  active: '<circle cx="12" cy="12" r="4.2"/><g stroke-width="1.6" stroke-linecap="round" fill="none"><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/></g>',
  brave: '<path d="M12 2.8l2.7 5.9 6.4.7-4.8 4.3 1.4 6.3L12 16.8 6.3 20l1.4-6.3-4.8-4.3 6.4-.7z"/>',
  silly: '<path fill="none" stroke-width="1.8" stroke-linecap="round" d="M12.6 12.2c0-1-1.4-1.4-2-.4-.8 1.4.6 3.1 2.3 2.8 2.4-.4 3-3.3 1.6-5-1.9-2.3-5.8-1.6-6.8 1.2-1.3 3.4 1.6 6.8 5.1 6.6 4.3-.3 6.4-4.8 5-8.6"/>',
  kind: '<path d="M12 20.3s-7.6-4.6-7.6-10.2C4.4 7 6.6 5 9 5c1.4 0 2.4.7 3 1.8C12.6 5.7 13.6 5 15 5c2.4 0 4.6 2 4.6 5.1 0 5.6-7.6 10.2-7.6 10.2z"/>',
  shy: '<path d="M15.8 3.6A8.6 8.6 0 1 0 20.4 15 7 7 0 0 1 15.8 3.6z"/>',
};
// 성격 도장: 빨간 도장 잉크로 찍은 문양. 성격이 강할수록 진하고 크게, 도장마다 살짝 기울고 잉크가 고르지 않음
export function traitStamps(t, main, seed = 1) {
  const el = document.createElement('div');
  el.className = 'stamps';
  ['active', 'brave', 'silly', 'kind', 'shy'].forEach((k, i) => {
    const v = t ? t[k] : .5;
    const rot = ((seed * 13 + i * 37) % 24) - 12;
    const ink = .28 + .72 * v, size = .78 + .38 * v;
    el.insertAdjacentHTML('beforeend',
      `<div class="st ${k === main ? 'main' : ''}" style="--ink:${ink.toFixed(2)};--sz:${size.toFixed(2)};--rot:${rot}deg"><svg viewBox="0 0 24 24">${ICON[k]}</svg></div>`);
  });
  return el;
}

export function traitMarks(t, main) {
  const el = document.createElement('div');
  el.className = 'marks';
  for (const k of ['active', 'brave', 'silly', 'kind', 'shy']) {
    const v = t ? t[k] : .5;
    const n = Math.max(1, Math.round(v * 5));
    const dots = [0, 1, 2, 3, 4].map((i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
    el.insertAdjacentHTML('beforeend',
      `<div class="mark ${k === main ? 'main' : ''}"><svg viewBox="0 0 24 24">${ICON[k]}</svg><div class="dots">${dots}</div></div>`);
  }
  return el;
}
