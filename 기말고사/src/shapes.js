// 손 그림자 모양 → 동물 (규칙으로 딱 정함: 같은 모양이면 늘 같은 동물)
// 손가락이 몇 개 펴졌나, 어느 손가락인가, 손이 어느 쪽을 향하나, 엄지 손끝이 모였나로 차례대로 가른다.
// 한 손 14가지 + 두 손 4가지 (config.poseMap에서 동물을 바꿀 수 있음)

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const FING = [[5, 6, 8], [9, 10, 12], [13, 14, 16], [17, 18, 20]];   // 검지·중지·약지·새끼: 뿌리, 가운데 마디, 끝

// 한 손 특징
export function feats(k) {
  const hs = dist(k[0], k[9]) || 1e-3;
  // 펴진 손가락: 끝이 가운데 마디보다 손목에서 충분히 멂
  const ext = FING.map(([, p, t]) => dist(k[t], k[0]) > dist(k[p], k[0]) * 1.12);
  const [I, M, R, P] = ext;
  const n = ext.filter(Boolean).length;
  // 손 방향: 손목 → 가운데 손가락 뿌리 (화면 아래가 +y)
  const dx = (k[9][0] - k[0][0]) / hs, dy = (k[9][1] - k[0][1]) / hs;
  const dir = dy < -.55 ? 'up' : dy > .55 ? 'down' : 'side';
  // 손가락 벌림: 검지와 새끼 방향 사이 각도
  const v1 = [k[8][0] - k[5][0], k[8][1] - k[5][1]], v2 = [k[20][0] - k[17][0], k[20][1] - k[17][1]];
  const cos = (v1[0] * v2[0] + v1[1] * v2[1]) / ((Math.hypot(...v1) * Math.hypot(...v2)) || 1);
  const spread = Math.acos(Math.max(-1, Math.min(1, cos))) * 180 / Math.PI;
  // 부리: 엄지 끝이 검지나 중지 끝에 닿음
  const pinch = Math.min(dist(k[4], k[8]), dist(k[4], k[12])) / hs;
  // 엄지를 세움: 엄지 끝이 손바닥에서 멀고, 손가락 쪽이 아닌 위쪽을 향함
  const tdy = (k[4][1] - k[2][1]) / hs;
  const thumbUp = dist(k[4], k[9]) / hs > .75 && tdy < -.35;
  // 손끝이 손목에서 얼마나 멀리 나왔나 (주먹은 가깝고, 부리는 앞으로 멀리)
  const reach = [8, 12, 16, 20].reduce((a, i) => a + dist(k[i], k[0]), 0) / 4 / hs;
  // 엄지를 내밂: 엄지 끝이 손바닥 바깥(검지 쪽 바깥)으로 나옴. 접어 넣으면 손바닥 위, 붙이면 검지 옆
  const ax = k[17][0] - k[5][0], ay = k[17][1] - k[5][1], al = Math.hypot(ax, ay) || 1e-3;
  const side = ((k[4][0] - k[5][0]) * ax + (k[4][1] - k[5][1]) * ay) / al / hs;
  const thumbOut = side < -.35;
  return { hs, ext, n, I, M, R, P, dir, dx, dy, spread, pinch, thumbUp, thumbOut, reach };
}

// 한 손 → 모양 이름. 큰 모양을 먼저 가르고, 손 방향이나 엄지로 한 번 더 나눔 (눈으로 보이는 차이라 예측할 수 있음)
export function shape1(k) {
  const f = feats(k);
  const { I, M, R, P, n } = f;
  // 부리: 엄지가 검지·중지 끝에 닿고, 손끝이 손목에서 멀리 앞으로 (주먹은 손끝이 손목 가까이)
  if (f.reach > 1.3 && (f.pinch < .3 || (f.pinch < .45 && n <= 3))) return f.dir === 'up' ? 'beakUp' : 'beak';   // 손을 세우면 목이 긴 새
  if (I && M && !R && !P) return f.dir === 'side' ? 'vSide' : 'v';            // V자: 위로 = 토끼, 옆으로 = 고양이
  if (I && P && !M && !R) return f.dir === 'up' ? 'hornsUp' : 'horns';        // 검지·새끼: 옆으로 = 여우, 위로 = 늑대
  if (n === 0) return f.thumbOut ? 'fist' : 'fistIn';                        // 주먹: 엄지를 내밀면 거북이(머리), 넣으면 무당벌레
  if (n >= 3) {
    if (f.dir === 'down') return 'down';                                     // 손가락을 아래로
    if (f.dir === 'side') return f.thumbUp ? 'flat' : 'flatIn';              // 옆으로 눕힘: 엄지를 세우면 강아지, 붙이면 말
    if (f.spread > 24) return 'spread';                                      // 세워서 쫙 (보통 40° 넘음)
    return f.thumbOut ? 'tallThumb' : 'tall';                                // 세워서 붙임: 엄지를 붙이면 펭귄, 벌리면 부엉이
  }
  // 손가락 한두 개만 (위 모양이 아님): 가장 가까운 모양으로
  if (P && !I) return 'horns';
  return n === 1 ? 'fist' : 'v';
}

// 두 손 → 모양 이름 (두 손 모양이 아니면 null)
export function shape2(a, b) {
  const fa = feats(a), fb = feats(b);
  const hs = (fa.hs + fb.hs) / 2;
  if (fa.n === 0 && fb.n === 0) return 'fists';            // 두 손 주먹: 곰
  const open = fa.n >= 3 && fb.n >= 3;
  if (!open) return null;
  // 새: 손목을 겹쳐 엄지를 걺 (손목이 가까움). 사슴·꽃게는 두 손이 떨어져 있음
  const wrists = dist(a[0], b[0]) / hs, thumbs = dist(a[4], b[4]) / hs;
  if (wrists < 1.1 || (thumbs < .35 && wrists < 1.6)) return 'wings';
  if (fa.dir === 'up' && fb.dir === 'up') return 'antlers';   // 두 손을 세워 쫙
  if (fa.dir === 'down' && fb.dir === 'down') return 'claws'; // 두 손을 아래로 벌림
  return null;
}

// 손(들) → 모양 이름. 두 손 모양이 아니면 큰 손 하나로
export function shapeOf(kps) {
  if (kps.length >= 2) {
    const s = shape2(kps[0], kps[1]);
    if (s) return s;
    const big = kps.slice().sort((p, q) => dist(q[0], q[9]) - dist(p[0], p[9]))[0];
    return shape1(big);
  }
  return shape1(kps[0]);
}
