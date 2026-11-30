import { config } from './config.js';
import { params } from './params.js';
import { SceneA } from './scenes/A.js';
import { SceneB } from './scenes/B.js';
import { SceneT } from './scenes/T.js';
import { SceneC, preloadStory } from './scenes/C.js';
import { SceneD } from './scenes/D.js';
import { loadBook } from './book.js';
import { unlock, sfx } from './sound.js';
import { HINTS } from './poses.js';

// 스크린샷 도구가 기다리는 신호
window.__ready = false;

// 상태 → 장면. 지금은 A(손 그림자)와 B(숲)
const SCENES = { A: SceneA, B: SceneB, T: SceneT, C: SceneC, D: SceneD };

const TC = config.title;
const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

// 도감 데이터 버전: config.dataVersion이 바뀌면 (이 브라우저에서 한 번만) 도감·별 조각을 비우고 처음부터. 손 모양 학습은 남김
try {
  if (localStorage.getItem('shadowVer') !== String(config.dataVersion)) {
    ['shadowBook', 'shadowStars', 'shadowNight', 'storyRecent'].forEach((k) => localStorage.removeItem(k));
    localStorage.setItem('shadowVer', String(config.dataVersion));
  }
} catch (e) { /* 저장소를 못 쓰면 그냥 넘어감 */ }

// ?reset : 도감을 처음부터 (친구들, 별 조각). 지운 뒤 주소에서 ?reset을 떼어 새로고침해도 다시 안 지워지게
if (params.reset) {
  try { ['shadowBook', 'shadowStars', 'shadowNight'].forEach((k) => localStorage.removeItem(k)); } catch (e) { /* */ }
  const u = new URL(location.href); u.searchParams.delete('reset');
  history.replaceState(null, '', u.pathname + u.search);
}

// 도감(이 브라우저)에서 빼고 싶은 이름을 지움: config.forgetNames + ?forget=이름
{
  const names = [...(config.forgetNames || []), ...(params.forget ? [params.forget] : [])];
  try {
    const book = JSON.parse(localStorage.getItem('shadowBook') || '[]');
    const left = book.filter((b) => !names.includes((b.name || '').trim()));
    if (left.length !== book.length) localStorage.setItem('shadowBook', JSON.stringify(left));
  } catch (e) { /* 저장소를 못 쓰면 그냥 넘어감 */ }
}

// ?demo: 발표용. 기다리는 시간을 줄이고, 도감이 비어 있으면 예시 친구 셋을 넣음 (demo 표시).
// ?demo 없이 열면 예시 친구는 빠짐 → 가족의 진짜 도감에는 섞이지 않음
{
  let book = [];
  try { book = JSON.parse(localStorage.getItem('shadowBook') || '[]'); } catch (e) { /* */ }
  if (params.demo) {
    const D = config.demo;
    Object.assign(config.title, D.title);
    Object.assign(config.birth, D.birth);
    Object.assign(config.story, D.story);
    config.sceneA.hint.delay = D.hintDelay;
    if (book.filter((b) => !b.demo).length < 2 && !book.some((b) => b.demo)) {
      const kp = (id) => (HINTS.find((h) => h.id === id) || HINTS[0]).kps;
      const day = Date.now() - 3 * 86400000;
      const t = (a, b, c, d, e) => ({ active: a, brave: b, silly: c, kind: d, shy: e });
      book = [
        { demo: true, animal: 'rabbit', name: '보리', seed: 7, born: day, kp: kp('rabbit'), traits: t(.8, .4, .5, .7, .3) },
        { demo: true, animal: 'deer', name: '별뿔이', seed: 21, born: day + 86400000, kp: kp('deer'), traits: t(.4, .8, .3, .6, .2) },
        { demo: true, animal: 'duck', name: '뒤뚱이', seed: 5, born: day + 2 * 86400000, kp: kp('duck'), traits: t(.6, .3, .8, .5, .4) },
        ...book,
      ];
      try { localStorage.setItem('shadowBook', JSON.stringify(book)); } catch (e) { /* */ }
    }
  } else if (book.some((b) => b.demo)) {
    try { localStorage.setItem('shadowBook', JSON.stringify(book.filter((b) => !b.demo))); } catch (e) { /* */ }
  }
}

unlock();   // 첫 키·클릭에서 소리가 켜짐

new p5((p) => {
  let scene, last = 0;
  let title = null, sceneA = null, t0 = 0, outAt = -1, sel = 0, palm = 0, bye = -1, toBook = false;
  const ui = document.getElementById('title');
  const items = [...document.querySelectorAll('#menu li')];
  const toast = document.getElementById('toast');

  p.setup = async () => {
    const dpr = Math.min(window.devicePixelRatio || 1, config.maxDpr);
    p.pixelDensity(dpr * config.scale);
    p.createCanvas(config.w, config.h, p.WEBGL).parent('stage');
    p.frameRate(config.fps);
    p.noStroke();

    const pick = params.still || params.scene || (params.train ? 'A' : null);
    if (SCENES[pick] && pick !== 'T') {
      // 장면 하나만 (검수, 개발용)
      scene = new SCENES[pick](p);
      window.__scene = scene;
      wire(scene, null);
      await scene.load();
      if (params.still && !params.mock) p.noLoop();
    } else {
      // 처음부터: 타이틀(종이 무대 + 메뉴) → Begin → 무대가 종이로 녹음 → A(손 그림자)
      title = new SceneT(p);
      sceneA = new SceneA(p);
      window.__scene = sceneA;
      await Promise.all([title.load(), sceneA.load()]);   // 카메라와 손 모델은 타이틀 동안 준비
      // 이름을 지으면 → 그 동물이 주인공인 동화
      sceneA.onNamed = (ch) => play(ch, {}, true);
      sceneA.onBorn = (id) => preloadStory(p, id);
      scene = title;
      t0 = p.millis() / 1000;
      if (params.still === 'T') { t0 = -10; p.noLoop(); }
      items.forEach((li, i) => {
        li.addEventListener('mouseenter', () => select(i));
        li.addEventListener('click', () => choose(i));
      });
      select(0);
    }
  };

  // 동화 → (끝나면) 도감. 도감에서 손을 들면 그 동화를 다시
  async function play(ch, o, first) {
    const c = new SceneC(p, sceneA && sceneA.input);
    wire(c, ch, first);
    await c.load(ch, o);
    scene = c;
    window.__scene = c;
  }

  async function openBook(at, fresh) {
    const d = new SceneD(p, sceneA && sceneA.input);
    wire(d);
    await d.load(at, fresh);
    if (scene && scene.dispose) scene.dispose();
    scene = d;
    window.__scene = d;
  }

  function wire(s, ch, first) {
    if (s instanceof SceneC) s.onDone = () => openBook(s.ch.born, !!first);
    if (s instanceof SceneD) {
      s.onReplay = (e) => { s.dispose(); play({ animal: e.animal, name: e.name, seed: e.seed, traits: e.traits, born: e.born }, { story: e.story }, false); };
      s.onExit = () => { location.href = location.pathname; };   // 처음(타이틀)으로
    }
  }

  p.draw = () => {
    if (!scene || !scene.sh) return;
    // ?still이면 t(0~1)를 0~20초로
    const T = params.still && !params.mock ? params.t * 20 : p.millis() / 1000;
    const dt = Math.min(.1, (p.millis() - last) / 1000);
    last = p.millis();

    if (title) runTitle(T, dt);
    scene.update(dt, T);
    scene.draw(T);

    const inp = (sceneA || scene).input;
    if (inp) showCameraError(inp.error);
    if (params.debug) debugInfo(sceneA || scene);
    window.__ready = true;
    window.__fps = p.frameRate();
  };

  function runTitle(T, dt) {
    if (scene !== title) return;
    const e = T - t0;
    title.show = ease(e / TC.fadeIn);
    sceneA.input.update(dt);
    if (outAt < 0) {
      ui.style.opacity = ease((e - .3) / .8).toFixed(3);
      // 손바닥을 펴서 잠깐 보여 주면 고른 메뉴 실행
      const inp = sceneA.input;
      palm = inp.fade > .5 && inp.openPalm() ? palm + dt : 0;
      document.documentElement.style.setProperty('--palm', Math.min(1, palm / TC.palmHold).toFixed(3));
      if (palm > TC.palmHold) { palm = 0; choose(sel); }
    } else {
      const k = (T - outAt) / TC.outro;
      ui.style.opacity = (1 - ease(k * 3)).toFixed(3);
      title.out = ease(k);
      if (k >= 1) {
        ui.style.display = 'none';   // 메뉴 층은 치워 클릭을 막지 않게
        if (toBook) { title = null; openBook(null, false); }   // 도감으로
        else scene = sceneA;         // 종이만 남은 화면 = A의 첫 화면
      }
    }
    if (bye >= 0) title.show = 1 - ease((T - bye) / 2.5);
  }

  function select(i) {
    sel = (i + items.length) % items.length;
    items.forEach((li, j) => li.classList.toggle('on', j === sel));
  }

  function choose(i) {
    select(i);
    const id = items[sel].dataset.id;
    if (id === 'begin' && outAt < 0) { outAt = p.millis() / 1000; sfx.light(); }
    if (id === 'book' && outAt < 0) {
      if (loadBook().length) { toBook = true; outAt = p.millis() / 1000; }
      else say('도감은 첫 이야기가 끝나면 열려요');
    }
    if (id === 'bye' && bye < 0) { bye = p.millis() / 1000; say('잘 자요'); ui.style.transition = 'opacity 1.5s'; ui.style.opacity = 0; }
  }

  function say(text) {
    toast.textContent = text;
    toast.classList.remove('show');
    void toast.offsetWidth;
    toast.classList.add('show');
  }

  p.keyPressed = () => {
    if (title && scene === title && outAt < 0) {
      const k = p.key;
      if (k === 'ArrowUp' || p.keyCode === 38) select(sel - 1);
      if (k === 'ArrowDown' || p.keyCode === 40) select(sel + 1);
      if (k === 'Enter' || k === ' ' || p.keyCode === 13) choose(sel);
    }
    if (sceneA && scene === sceneA) sceneA.key(p.key === ' ' || p.keyCode === 32 ? ' ' : p.key);
    const s = sceneA || scene;
    if (params.debug && (p.key === 'r' || p.key === 'R') && s.startRecord) s.startRecord();
  };
}, document.getElementById('stage'));

// 카메라를 못 쓰면 화면을 깨지 않고 안내 한 줄만
let shown = false;
function showCameraError(err) {
  if (!err || shown) return;
  shown = true;
  const d = document.createElement('div');
  d.className = 'notice';
  d.textContent = '카메라를 켜면 손 그림자 놀이를 시작할 수 있어요.';
  document.body.appendChild(d);
}

// ?debug: 상태 한 줄 + 작은 카메라 미리보기 (일반 화면에는 절대 안 나옴)
let dbg = null;
function debugInfo(scene) {
  if (!dbg) {
    dbg = document.createElement('div');
    dbg.style.cssText = 'position:fixed;left:8px;top:8px;font:13px Menlo,monospace;color:#0f0;background:rgba(0,0,0,.6);padding:4px 8px;z-index:9';
    document.body.appendChild(dbg);
  }
  const i = scene.input;
  if (!i) return;
  const gl = window.__scene && window.__scene.gestLabel ? ' | ' + window.__scene.gestLabel : '';
  dbg.textContent = `${i.status} | 보임 ${i.fade.toFixed(2)} | 거리 ${i.near.toFixed(2)} | 크기 ${i.size.toFixed(3)}${gl} | R: 4초 녹화`;
  if (i.video && !i.video._shown) {
    i.video._shown = true;
    i.video.show();
    i.video.style('position', 'fixed');
    i.video.style('right', '8px');
    i.video.style('top', '8px');
    i.video.style('width', '200px');
    i.video.style('height', 'auto');
    i.video.style('transform', 'scaleX(-1)');
    i.video.style('opacity', '.8');
    i.video.style('z-index', '9');
  }
}
