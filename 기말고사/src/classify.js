// 손 모양(한 손 또는 두 손) → 동물. 기기 안에서만 한다. 실패 없음
// 1) 학습한 손 모양(가족이 녹화한 예시)과 가까우면 그 동물
// 2) 그 밖에는 손 모양 11가지 중 하나 (shapes.js) → config.poseMap의 동물. 같은 모양이면 늘 같은 동물
import { config } from './config.js';
import { shapeOf } from './shapes.js';

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// ---- 학습: 손 모양 벡터 (손목 기준, 손 크기로 나눔, 두 손이면 이어 붙임) ----
export function vector(kps) {
  const list = kps.slice().sort((p, q) => p[0][0] - q[0][0]);
  const v = [];
  for (const k of list) {
    const hs = dist(k[0], k[9]) || 1e-3;
    for (let i = 1; i < 21; i++) v.push((k[i][0] - k[0][0]) / hs, (k[i][1] - k[0][1]) / hs);
  }
  if (list.length === 2) {
    const hs = dist(list[0][0], list[0][9]) || 1e-3;
    v.push((list[1][0][0] - list[0][0][0]) / hs, (list[1][0][1] - list[0][0][1]) / hs);
  }
  return v;
}

let learned = null;   // { animalId: [vector, ...] }
export function loadLearned(fromFile) {
  learned = {};
  const add = (obj) => { for (const [id, list] of Object.entries(obj || {})) (learned[id] = learned[id] || []).push(...list); };
  add(fromFile);
  try { add(JSON.parse(localStorage.getItem('shadowPoses') || '{}')); } catch (e) { /* 막혀도 계속 */ }
  return learned;
}
export function getLearned() { return learned || loadLearned(); }

function nearest(v) {
  let best = null, bd = 1e9;
  for (const [id, list] of Object.entries(getLearned())) {
    for (const u of list) {
      if (u.length !== v.length) continue;
      let d = 0;
      for (let i = 0; i < v.length; i++) d += (v[i] - u[i]) ** 2;
      d = Math.sqrt(d / v.length);
      if (d < bd) { bd = d; best = id; }
    }
  }
  return { id: best, d: bd };
}

// 손 모양(들) → 동물. votes가 있으면 (버티는 동안 매 순간 본 모양의 수) 가장 많이 본 모양으로
export function classify(kps, available, opt = {}) {
  const has = (id) => !available || available[id];
  const seed = seedOf(kps[0]);
  const nn = nearest(vector(kps));
  if (nn.id && nn.d < config.learn.match && has(nn.id)) return { id: nn.id, pose: 'learned', seed, d: nn.d };
  let shape = shapeOf(kps);
  if (opt.votes) {
    const best = Object.entries(opt.votes).sort((x, y) => y[1] - x[1])[0];
    if (best) shape = best[0];
  }
  let id = config.poseMap[shape];
  if (!has(id)) id = Object.values(config.poseMap).find(has) || config.animals[0].id;
  return { id, pose: shape, seed };
}

export function animal(id) {
  return config.animals.find((a) => a.id === id) || config.animals[0];
}

// 받침에 맞는 조사: josa('토끼', '이', '가') → '토끼가'
export function josa(word, withB, withoutB) {
  const c = word.charCodeAt(word.length - 1);
  const b = c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0;
  return word + (b ? withB : withoutB);
}

// 시드: 손 모양 해시 + 날짜 (새벽 4시 기준). 같은 손이면 같은 날 같은 결과
export function seedOf(k) {
  let h = 2166136261;
  for (const [x, y] of k) {
    h ^= Math.round(x * 997) + Math.round(y * 991) * 31;
    h = Math.imul(h, 16777619) >>> 0;
  }
  const d = new Date(Date.now() - 4 * 3600e3);
  return (h ^ (d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate())) >>> 0;
}
