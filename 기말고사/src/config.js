// 조절 값은 전부 여기
export const config = {
  dataVersion: 2,        // 바꾸면 각 브라우저에서 도감·별 조각을 한 번 비움 (2026-11-30: 처음부터 다시)
  // 렌더
  w: 1920,
  h: 1080,
  maxDpr: 2,
  scale: 1, // 내부 렌더 배율
  fps: 60,

  // 텍스처 파일
  tex: {
    cold: 'assets/processed/tex_paper_cold.webp',   // 수채 종이 결
    fiber: 'assets/processed/tex_paper_fiber.webp', // 섬유 종이
    crumple: 'assets/processed/tex_crumple.webp',   // 큰 주름
    linen: 'assets/processed/tex_linen.webp',       // 리넨 천
  },

  // 종이색
  paper: '#fbf9ef',

  // C 수채 워시: target = 밀도 1일 때 색
  wash: {
    a: { target: '#b4b09f', haze: '#b9c2bd', bloom: 1, gran: 0.7, hazeAmt: 0.6 }, // 레퍼런스 5 그대로
    b: { target: '#a9b09a', haze: '#b3c1bd', bloom: 1, gran: 0.7, hazeAmt: 0.6 }, // 녹색 조금 더
  },

  // B 마블링 하늘. pal 5색(마지막은 흰 결), w 가중치
  // m: warp, tines(빗살 밀도), stretch(가로 늘림), vein(흰 결 비율) / m2: drop(방울 크기), scale, comb(빗질 세기), flow
  marble: {
    cloud1: { pal: ['#bacae5', '#e0d1dc', '#d6e6f5', '#e6e5ef', '#f4f6fb'], w: [3, 2, 3, 2, 0.5], m: [1.6, 2.2, 1.6, 0.5], m2: [0.36, 2.2, 0.8, 0.004] },
    cloud2: { pal: ['#caabb9', '#a67fa1', '#91a3a7', '#eae0d5', '#f2ece4'], w: [3, 2, 2, 3, 0.5], m: [1.8, 1.8, 1.8, 0.5], m2: [0.45, 2.2, 1.0, 0.004] },
    forest1: { pal: ['#efd074', '#f3df93', '#8fb0c8', '#9db9cf', '#f6eccb'], w: [3, 2, 2, 2, 0.6], m: [2.0, 2.6, 1.4, 0.6], m2: [0.34, 2.2, 0.7, 0.004] },
    forest2: { pal: ['#6d6873', '#81778f', '#b1afc2', '#5a566e', '#cfcbe0'], w: [3, 3, 2, 2, 0.4], m: [1.6, 2.0, 1.8, 0.4], m2: [0.39, 2.2, 0.9, 0.003] },
    under1: { pal: ['#c99a97', '#e3c07a', '#d9b08c', '#efe0c8', '#f5ead8'], w: [3, 2, 3, 2, 0.5], m: [1.8, 2.4, 1.6, 0.5], m2: [0.36, 2.2, 0.8, 0.004] },
    under2: { pal: ['#8a5a55', '#b07f6c', '#d1a57a', '#6b4a48', '#e8cfa8'], w: [3, 3, 2, 2, 0.5], m: [1.8, 2.4, 1.6, 0.4], m2: [0.39, 2.2, 0.8, 0.004] },
  },

  // 타이틀: 그림자 극 무대 (뒤에서 빛이 비치는 종이 스크린 + 검은 오린 종이)
  title: {
    glow: '#fbe3b0',     // 등불 가운데 (따뜻한 종이빛)
    mid: '#9a8bb8',      // 중간 (라벤더 밤)
    edge: '#141630',     // 가장자리 (깊은 남색)
    ink: '#020204',      // 실루엣 먹색 (거의 검정)
    lamp: [0.6, 0.42, 0.2, 1], // 등불 위치 x, y, 크기, 깜빡임
    light: [0, 0, 5, 0.35],      // -, -, 흔들림 px, 그림자 세기
    fadeIn: 2.2,
    outro: 3.2,          // Begin 후 종이로 녹는 시간
    palmHold: 1.2,       // 손바닥을 이만큼 보이면 선택
  },

  // ?demo (발표용): 바꿔 쓰는 시간 값
  demo: {
    title: { fadeIn: 1.2, outro: 2 },
    birth: { holdSec: 2, morphSec: 2.6, askSec: 2, greetSec: 2 },
    story: { revealSec: 2.6, nightSec: 4, bloomSec: 3 },
    hintDelay: .8,
  },

  // 오프닝 (초)
  opening: {
    fadeIn: 2.4,   // 검정에서 풍경이 떠오름
    titleAt: 1.6,  // 제목 시작
    titleIn: 1.8,
    titleOut: 1.6,
    drainAt: 8.0,  // 색이 빠지기 시작
    drain: 4.0,    // 실루엣이 종이로 녹아 사라지는 시간
  },

  // 탄생: 손 모양을 버티면 캐릭터가 된다
  birth: {
    holdSec: 3,          // 이만큼 버티면 탄생
    steady: 0.9,         // 이보다 느리게 움직이면 "버팀" (손 크기/초)
    decay: 2.5,          // 움직이면 쌓인 시간이 줄어드는 속도
    seen: .9,            // 손이 이만큼 보이면 판정 시작 (0~1)
    morphSec: 3.5,       // 손 그림자 → 동물 실루엣으로 변하는 시간
    askSec: 3.6,         // "○○가 태어났어요" 뒤 이름 묻기까지
    greetSec: 3.4,       // "○○아, 반가워" 뒤 동화까지
    aniScale: 1.15,      // 동물 크기 (손 그림자 크기 대비)
    breath: 0.012,       // 숨쉬기 크기
  },

  // 판정 범위: 동물과 곤충 26종 (이 가족에 맞게 고쳐도 됨). 실루엣은 assets/processed/animals/<id>.png
  // 동화(C): 랜덤 6컷 그림책
  // 도감에서 빼고 싶은 이름 (앱이 켜질 때 자동으로 지움)
  forgetNames: ['이순복'],

  // 소리 (파일 없이 합성, ?mute로 끔). 첫 키·클릭 전에는 안 남
  sound: { on: true, volume: .35, ambient: .5 },

  // 친구 만들기: 동화 둘째 쪽에서 책 위에 손 그림자로
  friend: {
    make: true,             // 동화 둘째 쪽에서 친구를 그림자로 만듦 (false면 이야기가 친구를 정함)
    shadowK: [.45, .85],    // 친구 쪽 손 그림자 진하기 (처음, 다 버텼을 때)
  },

  // 도감
  book: {
    owner: '서윤이',        // 속표지에 적히는 이름
    swipeCool: .45,         // 카드를 손으로 넘긴 뒤 다음 손짓까지 (dogam.css의 --slide와 같게)
    closeTuck: .5,          // 새로 실린 날: 손을 한 번에 이만큼(이불 거리의 절반) 내리면 도감을 덮음
    backSec: 1.1,           // 넘긴 뒤 이 안의 반대쪽 손짓은 손이 돌아오는 것으로 봄
    closeHint: '손을 위에서 아래로 쭉 내리면 도감을 덮고 잘 자요',
    raiseSec: .8,           // 두 손을 모아 이만큼 있으면 그 동화를 다시
    swipeSec: .7, swipeDist: .12,   // 도감 카드 넘기기: 이 시간 안에 가로로 이만큼
    navHint: '손을 옆으로 넘기면 다음 카드 · 두 손을 모으면 그 동화를 다시',
    homeSec: 1.2,           // 손 그림자를 '처음으로' 위에 이만큼 두면 타이틀로
    closeSec: 12,           // 새로 실린 날: 손대지 않고 이만큼 있으면 책을 덮고 불을 끔
  },

  // 손짓 판정 (참여 컷)
  gesture: {
    raiseY: .42,            // 손바닥 가운데가 이보다 위면 '들기' (노트북 카메라는 손을 들면 화면 밖으로 잘 나가서 넉넉하게)
    raiseHold: .2,          // 들기는 이만큼만 이어져도
    liftSec: .8, liftDist: .2,   // 또는 이 시간 안에 손을 위로 이만큼 번쩍 올리면 '들기'
    holdSec: .35,           // 들기·펴기·두 손은 이만큼 이어져야
    fistK: 1.15,            // 손끝이 손목에서 (손바닥 길이 × 이 값) 안이면 주먹
    fistSec: .25,
    fistOpenSec: 2,         // 주먹 뒤 이 안에 펴면 '짠'
    twoK: 2.4,              // 두 손바닥 사이가 (손바닥 길이 × 이 값) 안이면 모음
    waveSec: 1.4, waveAmp: .035, waveFlips: 3,   // 흔들기: 이 시간 안에 이 폭 이상으로 이만큼 방향 바꿈
  },

  story: {
    dpr: 1,                 // 동화 화면 해상도 배율 (그림 재료가 1920이라 1이면 충분, 레티나에서 4배 가벼움)
    ground: 882,            // 주인공이 서는 땅 높이 (1080 기준, bake_worlds.py의 GY와 같게)
    heroSize: 400,          // 주인공 긴 변 px
    feetClip: .72,          // 동물 그림의 이 높이 아래(다리·발)는 앞 풀숲 위에 다시 그림 (발이 묻히지 않게)
    friendSize: 300,
    big: ['horse', 'elephant', 'deer', 'wolf', 'bear'],
    small: ['ladybug', 'beetle', 'crab', 'frog', 'sparrow'],
    revealSec: 4,           // 빈 종이에 그림이 번져 나타나는 시간
    turnSec: 1.3,           // 책장 넘기는 시간
    raiseY: .34,            // 손목이 이보다 위면 '손 들기'
    swipeSec: .6, swipeDist: .14,   // 책장 넘기기 손짓: 이 시간 안에 이만큼 가로로 (2026-11-30: .45·.2에서 더 쉽게)
    swipeFlat: .7,          // 넘기기: 세로로 움직인 게 가로의 이만큼보다 작으면 인정
    turnHint: '손을 옆으로 쓱 넘기면 다음 장으로 넘어가요',
    turnHintUntil: 2,       // 손으로 이만큼 넘겨 보면 넘기기 안내를 더 보여 주지 않음
    ghostWait: 4,           // 손 놀이에서 이만큼(초) 진행이 없으면 그림자 손이 먼저 해 보임
    ghostTurnWait: 7,       // 글을 다 읽을 시간 뒤 넘기기 시범 (손으로 두 번 넘겨 봤으면 두 배)
    paper: [0.95, 0.92, 0.84],
    // 빛: 따뜻함, 밤, 밝기, 별
    light: { morning: [0.35, 0, 1.02, 0], day: [0.1, 0, 1, 0], gold: [0.6, 0, 1.0, 0], night: [0.2, 0.85, 1.0, 1],
      cloudy: [0, 0.22, 0.95, 0], dusk: [0.9, 0.35, 0.96, 0.3], dream: [0.45, 0.3, 1.04, 0.7] },
    // 실루엣 → 수채화: 동화 첫 쪽은 그림자 극(하늘만 색). 손바닥을 펴면 손 자리부터 수채 색이 번짐 (딱 한 번)
    nightSec: 6,            // 마지막 '잘 자' 뒤 화면이 어두워지는 시간
    motionK: .8,            // 동물 몸짓(고개·꼬리·다리) 세기
    anim: 'puppet',         // 동물 움직임: puppet(종이 인형, 사진을 휘지 않음) | rig(다리·고개를 사진에서 돌림)
    puppetFps: 10,          // 종이 인형 스톱모션: 1초에 이만큼만 자리가 바뀜
    hoppers: ['rabbit'],    // 종이 인형에서 폴짝폴짝 뛰며 가는 동물
    hop: { dist: .6, height: .3, air: .45, rest: .35, tilt: .06 },   // 폴짝폴짝: 한 번 뛰는 거리·높이(몸길이 배), 공중 시간·내려앉아 쉬는 시간(초), 기울기
    rim: { on: 1, px: 7, shadow: [5, 8] },   // 콜라주 흰 종이 테두리 두께(px), 종이 그림자 어긋남(px)
    bloomSec: 4.5,          // 색이 다 번지는 시간
    paintActs: ['open'],    // 이 손짓이면 색이 번짐 (펴기). 흔들기는 책장 넘기기와 헷갈려서 안 씀
    floatText: false,       // true면 글을 그림 속 빈 자리(양옆)에. false면 액자 아래 글 띠 (지금)
    lineChars: 19,          // (그림 속 글일 때) 한 줄 길이
    paintHint: '손바닥을 활짝 펴면 그림책에 색이 번져요',
    // 손 놀이 (한 쪽에 하나만): 갈림길 / 등불 / 이불 덮기
    choiceSec: .6,          // 갈림길: 주먹이나 손바닥을 이만큼 유지하면 정해짐
    lampR: .17,             // 등불 빛 반지름 (화면 높이 비율)
    tuckGo: .3,             // 이불: 이만큼(전체의 30%) 한 번 내리면 나머지는 저절로 덮임
    tuckFinish: 1.5,        // 저절로 다 덮이는 데 걸리는 초
    tuckDist: .38,          // 이불: 손을 화면 높이의 이만큼 내리면 다 덮임 (여러 번 나눠 내려도 됨)
    blanket: true,          // 마지막 잠드는 쪽에서 이불 덮기
    stars: true,            // 동화마다 별 조각 하나 (도감 별자리)
    hints: {
      choice: '주먹을 꼭 쥐면 숨고, 손바닥을 펴면 인사해요',
      lamp: '손바닥 등불로 어둠 속을 비춰 보세요',
      blanket: '손을 위에서 아래로 천천히 내려 이불을 덮어 주세요',
      fireflies: '손으로 반딧불을 살짝 잡아 보세요',
      bubbles: '손가락으로 방울을 톡톡 터뜨려 보세요',
      fog: '손으로 안개를 닦아 보세요',
      pat: '손바닥을 활짝 펴서 동물 위에 살며시 올려 주세요',
      treasure: '손을 이리저리 움직여 보세요. 반짝임이 커지는 곳에 보물이 있어요',
      treasureOpen: '주먹을 꼭 쥐었다가 활짝 펴면 상자가 열려요',
      storm: '손을 좌우로 흔들어 바람을 일으켜 주세요!',
      stones: '반짝이는 곳에 손을 잠깐 대 주세요',
      igloo: '반짝이는 곳에 손을 대면 얼음 블록이 하나씩 쌓여요',
      fork: '가고 싶은 쪽에 손을 잠깐 대 주세요',
    },
    // 새 손 놀이: 이야기마다 장소·시간에 맞는 것 한두 개 (n = 끝나는 수, r = 손이 닿는 거리 px)
    plays: {
      on: true, two: .5,
      fireflies: { n: 5, r: 130, done: '반딧불이 모여 반짝반짝 길을 밝혀 주었어요.' },
      bubbles: { n: 6, r: 110, done: '퐁, 퐁! 방울마다 작은 무지개가 반짝였어요.' },
      fog: { n: .6, r: 240, done: '안개가 걷히자 반짝이는 길이 보였어요.' },
      pat: { n: 4, sec: .45, reach: 1.25, above: 2.6, done: '{name} 기분이 좋아서 깡충 뛰었어요.' },
      // 모험 이야기 전용 (줄거리에 들어 있음)
      treasure: { n: 1, r: 0, done: '상자를 열자 반짝반짝 별 조각이 쏟아져 나왔어요!' },
      storm: { n: 6, r: 0, done: '휘이잉! 먹구름이 "에취!" 하고 멀리멀리 날아갔어요.' },
      stones: { n: 4, r: 140, done: '{name} 연잎을 깡충깡충 건너 연못 건너편에 닿았어요!' },
      igloo: { n: 6, r: 150, done: '짜잔! 동글동글 튼튼한 이글루가 완성됐어요!' },
    },
    friendHint: '손 모양을 만들고 잠깐 가만히 있어 주세요',
    settleSec: .5,          // 주인공이 이만큼 멈춰 있으면 '자리 잡음' → 이글루·보물 자리를 동물과 떨어진 곳으로 고름
    forkHold: .6,           // 갈림길: 손을 한쪽에 이만큼(초) 대면 그 길로
    forkWait: 8,            // 갈림길: 손이 안 보인 채 이만큼 지나면 무작위로 한 길
    friendHintSolo: ' · 기다리면 혼자 떠나요',
    friendWait: 10,         // 친구 쪽에서 손이 안 보인 채로 이만큼(초) 지나면 주인공 혼자 떠남
    glimpse: .17,           // 손 그림자 둘레에 색이 잠깐 비치는 반지름 (화면 비율)
    handShadow: .32,        // 동화 위에 비치는 손 그림자 진하기
    poke: 240,              // 손이 이만큼(px) 가까우면 동물이 돌아봄
    // 빛마다 실루엣 하늘 (위, 가운데, 아래)
    silSky: {
      morning: ['#f2c6bf', '#e9d3c9', '#c8d4e4'], day: ['#a9c3df', '#cfdbe6', '#f1dfc9'],
      gold: ['#f0b48a', '#f4cf9a', '#f6e4c0'], cloudy: ['#b7bccb', '#cfcfd6', '#e2dcd2'],
      dusk: ['#8e86b8', '#d79aa3', '#f3c39b'], night: ['#283a63', '#4b5a8a', '#8f8fb4'],
      dream: ['#c8a7d8', '#f0bfd2', '#c4d6ee'],
    },
    // 연출마다 구도: 줌 시작, 줌 끝, 위아래 (넓게 / 둘 / 가까이 / 올려다봄)
    shots: { enter: [1, 1.05], roam: [1.04, 1.08], seek: [1.03, 1.07], wait: [1.16, 1.22], notice: [1.12, 1.18], meet: [1.1, 1.16],
      look: [1.14, 1.2, 60], ready: [1.24, 1.32], together: [1.12, 1.2], sleep: [1.06, 1.16] },
  },

  animals: [
    { id: 'rabbit', ko: '토끼', names: ['솜이', '토토', '깡총이'] },
    { id: 'fox', ko: '여우', names: ['노을이', '살금이', '여울이'] },
    { id: 'cat', ko: '고양이', names: ['나비', '야옹이', '보리'] },
    { id: 'squirrel', ko: '다람쥐', names: ['도토리', '다람이', '꼬리'] },
    { id: 'dog', ko: '강아지', names: ['몽이', '뭉치', '콩이'] },
    { id: 'horse', ko: '말', names: ['바람이', '달리', '갈기'] },
    { id: 'deer', ko: '사슴', names: ['뿔이', '숲숲이', '별뿔이'] },
    { id: 'elephant', ko: '코끼리', names: ['코코', '뿌우', '둥실이'] },
    { id: 'owl', ko: '부엉이', names: ['부엉', '밤톨이', '동그리'] },
    { id: 'sparrow', ko: '참새', names: ['짹짹이', '포롱이', '콩새'] },
    { id: 'goose', ko: '거위', names: ['꽥이', '구구', '물결이'] },
    { id: 'duck', ko: '오리', names: ['뒤뚱이', '꽥꽥이', '연못이'] },
    { id: 'swan', ko: '백조', names: ['눈송이', '호수', '하양이'] },
    { id: 'turtle', ko: '거북이', names: ['느긋이', '등딱지', '엉금이'] },
    { id: 'frog', ko: '개구리', names: ['개굴이', '폴짝이', '연잎이'] },
    { id: 'hedgehog', ko: '고슴도치', names: ['밤송이', '도치', '뾰족이'] },
    { id: 'crab', ko: '꽃게', names: ['집게', '옆걸음이', '바닷돌이'] },
    { id: 'beetle', ko: '사슴벌레', names: ['집게뿔', '까망이', '단단이'] },
    { id: 'ladybug', ko: '무당벌레', names: ['점박이', '동동이', '콩알이'] },
    { id: 'wolf', ko: '늑대', names: ['달빛', '은빛이', '우우'] },
    { id: 'bear', ko: '곰', names: ['꿀곰이', '뭉게', '곰돌이'] },
    { id: 'penguin', ko: '펭귄', names: ['뒤뚱이', '얼음이', '펭펭이'] },
    { id: 'sheep', ko: '양', names: ['몽실이', '구름이', '메에'] },
    { id: 'raccoon', ko: '너구리', names: ['줄무늬', '복실이', '너굴이'] },
  ],

  // 손 모양 → 동물. 그림자 놀이 대표 모양은 그 동물로(1~2종), 나머지는 묶음에서 시드로 → 다양성
  // 손 모양 → 동물 (shapes.js가 모양을 가름). 같은 모양이면 늘 같은 동물
  poseMap: {
    v: 'rabbit',        // 검지·중지 V자를 위로
    vSide: 'cat',       // V자를 옆으로
    horns: 'fox',       // 검지·새끼를 옆으로
    hornsUp: 'wolf',    // 검지·새끼를 위로
    beak: 'duck',       // 손끝을 엄지에 모으기 (옆으로)
    beakUp: 'goose',    // 손끝을 모아 손을 세우기 (긴 목)
    fist: 'turtle',     // 주먹 + 엄지 내밀기 (머리)
    fistIn: 'ladybug',  // 주먹 + 엄지 넣기 (동그란 몸)
    flat: 'dog',        // 손을 옆으로 눕혀 붙이고 엄지 세우기 (귀)
    flatIn: 'horse',    // 손을 옆으로 눕혀 붙이고 엄지도 붙이기 (긴 얼굴)
    tall: 'penguin',    // 손을 세워 손가락·엄지 붙이기
    tallThumb: 'owl',   // 손을 세워 붙이고 엄지만 벌리기 (날개)
    spread: 'hedgehog', // 손을 세워 손가락 쫙 (가시)
    down: 'elephant',   // 손가락을 아래로 늘어뜨리기 (코)
    wings: 'sparrow',   // 두 손: 엄지 걸고 펼치기
    antlers: 'deer',    // 두 손: 세워서 쫙
    claws: 'crab',      // 두 손: 아래로 벌리기
    fists: 'bear',      // 두 손: 주먹 둘
  },

  // 학습한 손 모양 (가족이 ?train에서 녹화) 판정 기준
  learn: {
    match: 0.42,        // 학습 예시와 이만큼 가까우면 그 동물 (작을수록 엄격)
    file: 'data/poses.json',
    sampleSec: 2,       // 한 번 녹화 길이
  },

  // 손 입력
  input: {
    camW: 640,
    camH: 480,
    handModel: 'lite',  // 'lite' | 'full' (lite가 한 장면을 두 배쯤 빨리 읽음: 손 그림자가 덜 늦게 나옴)
    smooth: 16,         // 관절 스무딩 (클수록 빨리 따라감)
    chase: 40,          // 손이 크게 움직이면 스무딩을 이만큼 약하게 (늦게 따라오지 않게)
    holdMs: 500,        // 손이 사라져도 이만큼은 그대로
    fadeIn: 24,         // 손이 보이면 그림자가 나타나는 빠르기 (24면 약 0.1초)
    fadeOut: 1.4,       // 사라질 때 천천히
    farSize: 0.13,      // 이 손 크기 이하 = 멀다(작고 선명)
    nearSize: 0.34,     // 이 손 크기 이상 = 가깝다(크고 흐림)
  },

  // A 장면: 손 그림자
  sceneA: {
    shadow: [0.004, 0.06, 5, 0], // 멀 때 명도, 가까울 때 명도(linear), 최대 흐림 px
    grow: 1.12,                      // 가까울 때 그림자 확대 (번짐 최소)
    useSkin: false,                  // 피부색 윤곽 (실제 방 조명에서 깨져서 끔. 관절 모양만 씀)
    skin: [0.525, 0.03, 0.52, 0.04],  // 피부색 판정: Cr 하한, 폭, Cb 상한, 폭 (YCrCb 0~1)
    lightIn: 2.5,                    // 빛 켜지는 데 걸리는 초
    idleLight: 0.18,                 // 손을 찾기 전 숨 쉬는 옅은 빛
    mock: 'data/mock/hand.json',
    // 말 힌트 (자막 자리): 몇 초 뒤부터, 한 줄 보이는 초, 줄들. 손 모양을 버티기 시작하면 사라짐
    hint: { delay: 2.5, sec: 6, lines: [
      '손으로 그림자를 만들어 볼까요?',
      '손가락 두 개를 쫑긋 세우면… 누가 나타날까요?',
      '손끝을 엄지에 꼭 모으면… 누구일까요?',
      '두 손 엄지를 걸고 활짝 펴 보아요.',
      '마음에 드는 모양이 되면, 잠깐 가만히 있어 보세요.',
    ] },
  },

  // B 장면
  sceneB: {
    forest: {
      layers: 'assets/processed/scenes/forest_layers.webp', // r 원경, g 중경, b 근경
      frame: 'assets/processed/scenes/forest_frame.webp',
      // 하늘 3색: 위, 가운데, 지평선
      sky: {
        a: ['#a8b8e2', '#e2c6dc', '#f1e6ee'], // 레퍼런스 2: 하늘색, 분홍, 옅은 라벤더
        b: ['#9f8fb3', '#cba9bb', '#b4cbc6'], // 레퍼런스 3: 보라, 분홍, 청록
      },
      ink: { ink: '#1a1420', black: '#000000' },
      tint: [0.55, 0.74, 2.5, 0.8], // 원경 먹 비율, 중경 먹 비율, 원경 흐림 px, 중경 흐림 px
      glow: [0.72, 0.2, 0.42, 0.06], // x, y, 세기, 크기 (달 쪽)
      sway: [7, 0.35],               // 진폭 px, 속도
      wash: [0.9, 0.22, 2.0],        // bloom, gran, seed
      moon: {
        img: 'assets/processed/parts/photo_moon.png',
        pos: { a: [0.74, 0.17], b: [0.5, 0.13] }, // 오른쪽 위 / 가운데 위
        size: 0.085,  // 화면 높이 대비
        glow: 0.8,
      },
      warm: '#f2c27a', // 창문 불빛 (B에서 유일한 따뜻한 색)
    },
  },
};
