// 소리: 아주 작게. 실제 녹음한 CC0 소리(assets/sounds, 모노 AAC로 줄임 · 출처는 CREDITS.md)를 쓰고,
// 파일을 아직 못 읽었으면 브라우저에서 합성한 소리로 대신함.
// 첫 상호작용(키·클릭) 전에는 소리를 내지 않는다 (브라우저도 그 전에는 소리를 막음)
import { config } from './config.js';
import { params } from './params.js';

const S = config.sound;
let ctx = null, out = null, noiseBuf = null;
let amb = null;          // 지금 배경음
let lastPoke = 0;
const buf = {};        // 이름 → AudioBuffer
const FILES = ['page', 'page2', 'bell', 'glimmer', 'gleam', 'name', 'chime', 'tap', 'thump',
  'amb_meadow', 'amb_birds', 'amb_forest', 'amb_sea', 'amb_pond', 'amb_night', 'lullaby'];

function loadFiles() {
  for (const n of FILES) {
    fetch(`assets/sounds/${n}.m4a`).then((r) => r.arrayBuffer()).then((a) => ctx.decodeAudioData(a))
      .then((b) => { buf[n] = b; }).catch(() => { /* 없으면 합성 소리 */ });
  }
}

// 녹음 소리 한 번: 세기, 빠르기, 시작 위치, 길이
function play(name, v = .5, rate = 1, offset = 0, dur) {
  const b = buf[name];
  if (!b) return false;
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = b;
  s.playbackRate.value = rate;
  g.gain.value = v;
  s.connect(g); g.connect(out);
  const t = now();
  if (dur) { g.gain.setValueAtTime(v, t + dur - .15); g.gain.linearRampToValueAtTime(0, t + dur); }
  s.start(t, offset, dur);
  return true;
}

function init() {
  if (ctx || !S.on || params.mute) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  out = ctx.createGain();
  out.gain.value = S.volume;
  // 아주 옅은 울림 (짧은 딜레이 두 번)
  const d = ctx.createDelay(); d.delayTime.value = .19;
  const fb = ctx.createGain(); fb.gain.value = .28;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
  out.connect(ctx.destination);
  out.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(ctx.destination);
  // 흰 소음 2초 (종이·바람·물)
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const a = noiseBuf.getChannelData(0);
  for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
  loadFiles();
}

// 첫 키·클릭에서 소리를 켬
export function unlock() {
  const go = () => { init(); if (ctx && ctx.state === 'suspended') ctx.resume(); };
  ['keydown', 'pointerdown'].forEach((e) => window.addEventListener(e, go, { passive: true }));
}

const ready = () => ctx && ctx.state === 'running';
const now = () => ctx.currentTime;

// 사인 하나: 주파수, 시작, 길이, 세기 (부드럽게 올라갔다 사라짐)
function tone(f, t, len, v, type = 'sine', glide = 0) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (glide) o.frequency.exponentialRampToValueAtTime(f * glide, t + len * .6);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + .012);
  g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(g); g.connect(out);
  o.start(t); o.stop(t + len + .05);
}

// 걸러진 소음: 대역, 시작, 길이, 세기
function hiss(freq, q, t, len, v, attack = .02) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf;
  s.playbackRate.value = .8 + Math.random() * .4;
  f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + attack);
  g.gain.exponentialRampToValueAtTime(.0001, t + len);
  s.connect(f); f.connect(g); g.connect(out);
  s.start(t, Math.random()); s.stop(t + len + .05);
}

// ---------- 효과음 ----------
export const sfx = {
  // 빛 켜짐: 낮게 차오르는 숨
  light() {
    if (!ready() || play('chime', .3)) return;
    const t = now();
    hiss(500, .7, t, 2.2, .08, 1.1);
    tone(196, t, 2.4, .05); tone(294, t + .15, 2.2, .03);
  },
  // 탄생: 작은 종소리 (배음 셋)
  bell() {
    if (!ready() || play('bell', .45)) return;
    const t = now();
    [[1046.5, .09], [1568, .045], [2637, .02]].forEach(([f, v], i) => tone(f, t + i * .01, 2.6 - i * .5, v));
    tone(784, t + .22, 2, .05);
  },
  // 책장 넘김: 종이 스치는 소리 두 겹
  page() {
    if (!ready() || play(Math.random() < .5 ? 'page' : 'page2', .55, .95 + Math.random() * .1)) return;
    const t = now();
    hiss(2400, .9, t, .32, .12, .05);
    hiss(5200, 1.2, t + .12, .42, .07, .08);
    hiss(900, .8, t + .3, .25, .05, .02);
  },
  // 실루엣 → 수채화: 물감이 번지는 반짝임 (오음 음계로 천천히 올라감)
  bloom() {
    if (!ready() || play('glimmer', .4)) return;
    const t = now();
    hiss(1200, .5, t, 3.5, .05, 1.2);
    [523.3, 587.3, 659.3, 784, 880, 1046.5, 1174.7].forEach((f, i) => tone(f, t + .25 + i * .42, 2.2, .045));
  },
  // 참여 컷 성공: 통통 뛰는 소리
  hop() {
    if (!ready()) return;
    if (buf.tap) { play('tap', .45, 1); setTimeout(() => play('tap', .35, 1.35), 160); return; }
    const t = now();
    tone(392, t, .35, .08, 'sine', 2);
    tone(784, t + .16, .5, .05);
  },
  // 손이 다가와 동물이 돌아봄: 아주 작은 톡
  poke() {
    if (!ready() || ctx.currentTime - lastPoke < 1.2) return;
    lastPoke = ctx.currentTime;
    if (play('tap', .18, 1.7)) return;
    tone(1318.5, now(), .18, .03);
  },
  // 등불로 숨은 것을 찾음
  found() {
    if (!ready() || play('gleam', .35)) return;
    sfx.bell();
  },
  // 잘 자: 오르골 자장가 (천천히 사라짐)
  lullaby() {
    if (!ready()) return;
    play('lullaby', .3, 1, 0, 9);
  },
  // 도감 '새로 실림' 도장
  stamp() {
    if (!ready() || play('thump', .55)) return;
    const t = now();
    tone(110, t, .3, .14, 'sine', .6);
    hiss(300, .7, t, .15, .08, .005);
  },
  // 이름이 정해짐: 두 음
  name() {
    if (!ready() || play('name', .35)) return;
    const t = now();
    tone(659.3, t, 1, .05); tone(987.8, t + .14, 1.2, .04);
  },
};

// ---------- 세계별 배경음 (아주 작게, 바뀔 때 천천히 넘어감) ----------
const PAD = {
  meadow: [196, 246.9, 293.7], forest: [174.6, 220, 261.6], pond: [164.8, 207.7, 246.9], sea: [146.8, 185, 220],
  moon: [220, 277.2, 329.6, 415.3],   // 달나라: 녹음 대신 몽글몽글한 화음
  ice: [196, 293.7, 392, 493.9],     // 남극: 맑고 차가운 화음 + 바람 소리
};
// 장소마다 녹음한 배경 (풀밭은 바람 + 새소리 두 겹, 밤은 풀벌레)
const AMB = { meadow: [['amb_meadow', .5], ['amb_birds', .22]], forest: [['amb_forest', .55]], pond: [['amb_pond', .4]],
  sea: [['amb_sea', .45]], night: [['amb_night', .35]] };

export function ambient(world) {
  if (!ready()) return;
  const key = (world || '').replace('_b', '');
  if (amb && amb.key === key) return;
  const rec = AMB[key] && AMB[key].every(([n]) => buf[n]);
  if (!rec && amb && amb.key === key + ':synth') return;
  stopAmbient(2.5);
  if (rec) {
    const t = now(), g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(S.ambient, t + 3);
    g.connect(out);
    const nodes = AMB[key].map(([n, v]) => {
      const s = ctx.createBufferSource(), sg = ctx.createGain();
      s.buffer = buf[n]; s.loop = true;
      sg.gain.value = v;
      s.connect(sg); sg.connect(g);
      s.start(t, Math.random() * buf[n].duration * .5);
      return s;
    });
    amb = { key, g, nodes, timer: null };
    return;
  }
  if (!PAD[key]) return;
  const t = now(), g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(S.ambient, t + 3);
  g.connect(out);
  const nodes = [];
  // 화음 (살짝 어긋난 두 겹이 천천히 일렁임)
  for (const f of PAD[key]) {
    for (const det of [-3, 3]) {
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.frequency.value = f; o.detune.value = det;
      og.gain.value = .05;
      o.connect(og); og.connect(g); o.start();
      nodes.push(o);
    }
  }
  // 바람·물결: 걸러진 소음이 느리게 오르내림
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), ng = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
  s.buffer = noiseBuf; s.loop = true;
  f.type = key === 'sea' || key === 'pond' ? 'lowpass' : 'bandpass';
  f.frequency.value = key === 'sea' ? 500 : key === 'pond' ? 900 : key === 'ice' ? 700 : 1400; f.Q.value = .6;   // 남극: 낮게 부는 바람
  ng.gain.value = key === 'sea' ? .22 : key === 'ice' ? .2 : .1;
  lfo.frequency.value = key === 'sea' ? .12 : .07; lg.gain.value = ng.gain.value * .8;
  lfo.connect(lg); lg.connect(ng.gain);
  s.connect(f); f.connect(ng); ng.connect(g);
  s.start(); lfo.start();
  nodes.push(s, lfo);
  // 숲·풀밭은 가끔 새소리
  let timer = null;
  if (key === 'meadow' || key === 'forest') {
    const chirp = () => {
      if (!amb || amb.key !== key + ':synth') return;
      const t0 = now(), base = 2200 + Math.random() * 1400;
      for (let i = 0; i < 2 + Math.floor(Math.random() * 3); i++) tone(base * (1 + Math.random() * .15), t0 + i * .11, .09, .012, 'sine', 1.25);
      timer = setTimeout(chirp, 3500 + Math.random() * 6000);
      amb.timer = timer;
    };
    timer = setTimeout(chirp, 2000);
  }
  amb = { key: key + ':synth', g, nodes, timer };
}

export function stopAmbient(sec = 3) {
  if (!amb || !ctx) return;
  const a = amb;
  amb = null;
  clearTimeout(a.timer);
  const t = now();
  a.g.gain.cancelScheduledValues(t);
  a.g.gain.setValueAtTime(a.g.gain.value, t);
  a.g.gain.linearRampToValueAtTime(0, t + sec);
  setTimeout(() => a.nodes.forEach((n) => { try { n.stop(); } catch (e) { /* */ } }), sec * 1000 + 100);
}
