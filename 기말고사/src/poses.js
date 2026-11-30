// 손 그림자 놀이 견본: 대표 손 모양을 관절(21점)로 만든다 → 힌트 그림에 씀 (아이가 따라 하기)
// 손 하나 = 손목 자리, 손 방향, 손가락마다 [벌림 각, 마디별 굽힘 각]. 각은 도(°)

const R = Math.PI / 180;
// 손바닥 안 뿌리 자리 (손 크기 1, 위 = 손가락 쪽, 왼쪽 = 엄지 쪽)
const ROOT = [[-.3, -.2], [-.3, -.95], [-.05, -1], [.17, -.95], [.36, -.82]];
const LEN = [[.38, .32, .26], [.45, .27, .22], [.5, .3, .24], [.46, .28, .22], [.36, .22, .19]];

// f: 손가락 5개(엄지~새끼) [벌림, [굽힘1, 굽힘2, 굽힘3]]
export function hand(x, y, ang, size, f, mirror = false) {
  const pts = [[0, 0]];
  f.forEach(([sp, curl], i) => {
    let [px, py] = ROOT[i], a = (-90 + sp) * R;
    const r0 = [px, py];
    pts.push(r0);                        // 뿌리 (1, 5, 9, 13, 17)
    // 많이 굽힌 손가락은 손바닥 안으로 접힘 (옆에서 보면 마디만 볼록)
    const fold = Math.min(1, Math.max(0, (Math.abs(curl[0] + curl[1] + curl[2]) - 90) / 160));
    for (let j = 0; j < 3; j++) {
      a += curl[j] * R;
      px += Math.cos(a) * LEN[i][j]; py += Math.sin(a) * LEN[i][j];
      pts.push([r0[0] + (px - r0[0]) * (1 - .8 * fold), r0[1] + (py - r0[1]) * (1 - .8 * fold)]);
    }
  });
  // 순서: 0 손목, 1~4 엄지, 5~8 검지, 9~12 중지, 13~16 약지, 17~20 새끼 (handPose와 같음)
  const r = (ang + 90) * R, c = Math.cos(r), s = Math.sin(r);
  return pts.map(([px, py]) => {
    if (mirror) px = -px;
    const X = px * c - py * s, Y = px * s + py * c;
    return [x + X * size * .75, y + Y * size];   // 카메라 4:3 (가로 좌표가 좁음)
  });
}

const FIST = [100, 100, 70];
const STRAIGHT = [0, 0, 0];

// 견본: 동물 id → 손(들) 관절. 손 크기 .12 (화면 높이 기준)
export const HINTS = [
  // 토끼: 검지·중지를 V로 세우고 나머지는 접음
  { id: 'rabbit', kps: [hand(.5, .7, -90, .12, [[-20, [60, 60, 50]], [-12, STRAIGHT], [10, STRAIGHT], [0, FIST], [0, FIST]])] },
  // 강아지: 손을 옆으로 눕혀 손가락을 붙이고, 엄지를 세워 귀
  { id: 'dog', kps: [hand(.38, .55, 0, .12, [[-75, [-10, 0, 0]], [0, [0, 5, 5]], [0, [0, 5, 5]], [0, [0, 5, 5]], [0, [0, 5, 5]]])] },
  // 오리: 손끝을 엄지에 모아 부리
  { id: 'duck', kps: [hand(.4, .55, 0, .12, [[0, [-10, -5, 0]], [-2, [-30, -50, -40]], [0, [-30, -50, -40]], [2, [-27, -45, -36]], [4, [-24, -40, -32]]])] },
  // 새: 두 손 엄지를 걸고 손가락을 활짝 (날개)
  { id: 'sparrow', kps: [
    hand(.47, .62, -140, .11, [[-40, [-30, 0, 0]], [-25, STRAIGHT], [-8, STRAIGHT], [8, STRAIGHT], [25, STRAIGHT]], true),
    hand(.53, .62, -40, .11, [[-40, [-30, 0, 0]], [-25, STRAIGHT], [-8, STRAIGHT], [8, STRAIGHT], [25, STRAIGHT]]),
  ] },
  // 사슴: 두 손을 세워 손가락을 벌림 (뿔)
  { id: 'deer', kps: [
    hand(.385, .72, -105, .11, [[-35, STRAIGHT], [-28, STRAIGHT], [-8, STRAIGHT], [12, STRAIGHT], [30, STRAIGHT]], true),
    hand(.615, .72, -75, .11, [[-35, STRAIGHT], [-28, STRAIGHT], [-8, STRAIGHT], [12, STRAIGHT], [30, STRAIGHT]]),
  ] },
];
