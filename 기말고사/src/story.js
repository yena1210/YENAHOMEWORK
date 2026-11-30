// 랜덤 동화 생성기: 줄거리 10가지 × 동물별 특기 × 장소·시간·날씨 × 친구 × 문장 변형
// 6컷이고 4번째는 늘 참여 컷(손 들기). 시드가 같으면 같은 이야기. 최근에 쓴 줄거리·사건은 덜 나온다.
import { config } from './config.js';
import { traitsOf, mainTrait } from './traits.js';

// ---------- 시드 랜덤 ----------
export function rand(seed) {
  let a = seed >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.pick = (arr) => arr[Math.floor(r() * arr.length)];
  r.weighted = (arr, w) => {
    const sum = arr.reduce((s, x) => s + w(x), 0);
    let k = r() * sum;
    for (const x of arr) { k -= w(x); if (k <= 0) return x; }
    return arr[arr.length - 1];
  };
  return r;
}

// ---------- 조사 ----------
const PAIRS = { '이': ['이', '가'], '가': ['이', '가'], '을': ['을', '를'], '를': ['을', '를'], '은': ['은', '는'], '는': ['은', '는'],
  '과': ['과', '와'], '와': ['과', '와'], '아': ['아', '야'], '야': ['아', '야'], '이라는': ['이라는', '라는'],
  '이랑': ['이랑', '랑'], '이에요': ['이에요', '예요'], '이었어요': ['이었어요', '였어요'], '도': ['도', '도'] };
function batchim(w) {
  const c = w.charCodeAt(w.length - 1);
  if (c < 0xac00 || c > 0xd7a3) return { has: false, rieul: false };
  const j = (c - 0xac00) % 28;
  return { has: j !== 0, rieul: j === 8 };
}
export function attach(word, j) {
  if (j === '으로' || j === '로') { const b = batchim(word); return word + (b.has && !b.rieul ? '으로' : '로'); }
  const p = PAIRS[j];
  if (!p) return word + j;
  return word + (batchim(word).has ? p[0] : p[1]);
}
// "{name:이} {friend:와}" → 값 + 조사
export function fill(tpl, v) {
  return tpl.replace(/\{(\w+)(?::([^}]+))?\}/g, (_, k, j) => (j ? attach(v[k] ?? k, j) : (v[k] ?? k)));
}

// ---------- 동물 ----------
export const MOVE = {
  hop: ['rabbit', 'frog', 'squirrel'],
  walk: ['fox', 'cat', 'dog', 'horse', 'deer', 'elephant', 'hedgehog', 'wolf', 'goose', 'duck', 'owl', 'bear', 'penguin', 'sheep', 'raccoon'],
  fly: ['sparrow', 'ladybug'],
  swim: ['swan'],
  crawl: ['turtle', 'crab', 'beetle'],
};
export const moveOf = (id) => Object.keys(MOVE).find((k) => MOVE[k].includes(id)) || 'walk';

export const HOME = {
  meadow: ['rabbit', 'horse', 'sparrow', 'ladybug', 'cat', 'dog', 'elephant', 'hedgehog', 'sheep'],
  forest: ['owl', 'deer', 'fox', 'squirrel', 'hedgehog', 'wolf', 'beetle', 'rabbit', 'bear', 'raccoon'],
  pond: ['duck', 'swan', 'goose', 'frog', 'turtle', 'raccoon'],
  sea: ['crab', 'turtle', 'penguin'],
  ice: ['penguin'],   // 남극: 펭귄이 사는 곳, 다른 동물은 놀러 감
  moon: ['rabbit'],   // 달토끼. 달나라는 판타지 세계라 꿈·달나라 소풍 이야기에서만 감
};
const FANTASY = ['moon'];
const WET = ['pond', 'sea'];

// 움직이는 모양 (의태어)과 가는 말
const SOUND = {
  rabbit: '깡충깡충', frog: '폴짝폴짝', squirrel: '쪼르르', fox: '사뿐사뿐', cat: '살금살금', dog: '총총총', horse: '다그닥다그닥',
  deer: '사뿐사뿐', elephant: '쿵쿵', wolf: '성큼성큼', hedgehog: '종종종', goose: '뒤뚱뒤뚱', duck: '뒤뚱뒤뚱', owl: '푸드덕',
  sparrow: '포롱포롱', ladybug: '총총', swan: '스르르', bear: '어슬렁어슬렁', penguin: '뒤뚱뒤뚱', sheep: '사박사박', raccoon: '살랑살랑', snail: '느릿느릿', turtle: '엉금엉금', crab: '옆으로 총총', beetle: '뚜벅뚜벅',
};
const GO = { hop: '뛰어갔어요.', walk: '걸어갔어요.', fly: '날아갔어요.', swim: '헤엄쳐 갔어요.', crawl: '기어갔어요.' };

// 동물마다 특기 → 해결이 동물에 따라 달라진다
const SKILL = {
  rabbit: '긴 귀를 쫑긋 세워 아주 작은 소리까지 들었어요', fox: '코를 킁킁, 냄새를 따라 길을 찾았어요',
  cat: '살금살금 소리 없이 다가갔어요', dog: '꼬리를 흔들며 냄새를 맡아 금방 찾아냈어요',
  squirrel: '나무 위로 쪼르르 올라가 멀리 내다봤어요', horse: '바람처럼 달려 금세 닿았어요',
  deer: '긴 다리로 껑충, 개울을 건너뛰었어요', elephant: '긴 코를 쭉 뻗어 높은 곳에 닿았어요',
  owl: '커다란 눈으로 어둠 속까지 환히 살폈어요', sparrow: '짹짹 노래로 모두를 불러 모았어요',
  goose: '꽥꽥 큰 소리로 친구들을 불렀어요',
  duck: '물 위를 동동 떠서 건너갔어요', swan: '하얀 날개를 활짝 펴 바람을 막아 주었어요',
  turtle: '느리지만 한 번도 쉬지 않고 끝까지 갔어요', frog: '폴짝, 연잎에서 연잎으로 건너뛰었어요',
  hedgehog: '뾰족한 코로 킁킁, 낙엽 밑까지 살폈어요', snail: '느릿느릿, 그래도 포기하지 않고 끝까지 갔어요',
  crab: '옆걸음으로 좁은 바위틈을 쏙 지나갔어요',
  bear: '커다란 앞발로 쓰러진 나무를 번쩍 들어 올렸어요', penguin: '얼음 위를 배로 쭈욱 미끄러져 갔어요',
  sheep: '폭신한 털로 추운 친구를 따뜻하게 감싸 주었어요', raccoon: '작은 손으로 물속을 더듬어 반짝이는 것을 찾아냈어요',
  beetle: '단단한 집게뿔로 무거운 돌을 밀어냈어요', ladybug: '작은 몸으로 좁은 틈에 쏙 들어갔어요',
  wolf: '아우— 길게 울어 멀리 있는 친구를 불렀어요',
};

// 장소 (세계마다 두 곳: 기본, _b)
const PLACE = {
  meadow: ['데이지가 핀 언덕 풀밭', '파랑새가 노는 풀밭'], meadow_b: ['커다란 나무 아래 풀밭', '데이지가 가득한 들판'],
  forest: ['전나무 숲', '고사리 우거진 숲길'], forest_b: ['빨간 버섯이 모인 숲속 공터', '버섯 마을'],
  pond: ['부들이 자라는 연못가', '수련이 뜬 연못'], pond_b: ['연꽃이 활짝 핀 연못', '하얀 수련이 뜬 연못'],
  sea: ['파도 소리 들리는 모래밭', '조개껍데기가 반짝이는 바닷가'], sea_b: ['조개가 가득한 모래톱', '물결이 찰랑이는 모래섬'],
  moon: ['지구가 보이는 달 언덕', '분화구가 동글동글한 달나라'], moon_b: ['푹신푹신한 구름 위', '보름달이 뜬 구름 나라'],
  ice: ['빙산이 둥둥 뜬 남극 바다', '눈이 반짝이는 얼음 들판'], ice_b: ['눈 언덕이 겹겹이 쌓인 설원', '바람이 쌩쌩 부는 눈밭'],
};
export const WNAME = { meadow: '풀밭', forest: '숲속', pond: '연못', sea: '바닷가', moon: '달나라', ice: '남극' };
const BED = {
  moon: ['구름 이불', '달빛 이불', '별 베개'],
  ice: ['포근한 눈 이불', '이글루 속 털 담요'],
  meadow: ['보드라운 풀 이불', '데이지 꽃밭', '따뜻한 풀숲'], forest: ['이끼 침대', '낙엽 이불', '버섯 지붕 아래'],
  pond: ['연잎 위', '부들 사이 아늑한 둥지', '수련 옆'], sea: ['따뜻한 모래 이불', '모래 언덕 그늘', '조개껍데기 옆'],
};
const ITEM = ['빨간 리본', '파란 단추', '반짝이는 조약돌', '작은 깃털', '노란 손수건', '동그란 열매', '은빛 방울', '나뭇잎 모자'];
const FOOD = ['산딸기', '달콤한 클로버', '꿀 한 방울', '도토리 쿠키', '시원한 이슬', '작은 사과'];
// 선물: 찾은 곳에 있을 법한 것 + 어디에나 있는 것
const GIFT = {
  meadow: ['데이지 꽃다발', '파란 블루벨 한 송이'], forest: ['반들반들한 도토리', '보드라운 고사리 잎'], pond: ['하얀 수련 한 송이', '분홍 연꽃 한 송이'],
  sea: ['반짝이는 조개껍데기', '분홍 소라'], ice: ['반짝이는 얼음 조각', '하얀 눈꽃'], moon: ['반짝이는 별 조각', '달빛 구슬'],
  all: [],
};
// 친구에게 생긴 일 (움직이는 방식에 맞게)
const TRIP = {
  hop: ['돌부리에 걸려 넘어졌어요.', '진흙에 발이 빠져 버렸어요.'], walk: ['돌부리에 걸려 넘어졌어요.', '진흙에 발이 빠져 버렸어요.'],
  crawl: ['작은 구덩이에 빠져 버렸어요.', '돌 틈에 끼어 버렸어요.'], fly: ['이슬에 날개가 젖어 날 수 없게 되었어요.', '거미줄에 날개가 걸려 버렸어요.'],
  swim: ['물풀에 지느러미가 걸려 버렸어요.', '좁은 바위틈에 갇혀 버렸어요.'],
};
// 가는 길의 장애물 (그 장소에 맞게)
const OBST = {
  land: ['바람이 휘잉 너무 세게 불었어요.', '풀숲이 키보다 높아서 앞이 하나도 안 보였어요.'],
  wet: ['물결이 출렁출렁 길을 막았어요.', '부들이 빽빽해서 지나갈 수가 없었어요.'],
  ice: ['얼음 언덕이 미끌미끌 미끄러웠어요.', '눈보라가 휘잉 불어왔어요.'],
  moon: ['커다란 분화구가 길을 막았어요.'],
};
// 갈림길: 두 갈래 중 아이가 고른 길로 장면이 달라짐 (고른 길의 장소·손 놀이)
const ROUTES = [
  { id: 'forest', name: '숲길', at: 'forest_b', light: 'day', weather: 'mist', play: 'fog', t: '{name:은} 숲길로 들어갔어요. 그런데 안개가 자욱해서 앞이 안 보였어요!' },
  { id: 'pond', name: '물가 길', at: 'pond', light: 'day', play: 'stones', t: '길은 넓은 연못으로 이어졌어요. 그런데 건너갈 다리가 없어요!' },
  { id: 'sea', name: '바닷길', at: 'sea_b', light: 'day', play: 'bubbles', t: '길은 조개가 가득한 바닷가로 이어졌어요. 물속에서 방울이 퐁퐁 올라왔어요!' },
  { id: 'meadow', name: '꽃길', at: 'meadow_b', light: 'day', weather: 'petals', play: 'pat', t: '길은 데이지가 가득한 들판으로 이어졌어요. 꽃향기에 {name:은} 기분이 좋아졌어요.' },
  { id: 'snow', name: '눈길', at: 'ice_b', light: 'day', weather: 'snow', t: '길은 하얀 눈 언덕으로 이어졌어요. 뽀드득뽀드득, {name:은} 눈 위를 {sound} {go}' },
];

const obstOf = (w) => (w === 'pond' || w === 'sea' ? OBST.wet : OBST[w] || OBST.land);

// 도와주기 줄거리의 사건 → 해결 (태그 짝). worlds가 있으면 그 세계에서만
const EVENTS = [
  { id: 'lost', e: '그런데 {friend:이} 길을 잃고 훌쩍이고 있었어요.', r: '{name:은} {skill}. 그리고 {friend}에게 집 가는 길을 찾아 주었어요.' },
  { id: 'wind', e: '휘이잉, 바람이 불어 {friend}의 {item:이} 멀리 날아가 버렸어요.', r: '{name:은} {skill}. {item:을} 찾아 {friend}에게 돌려주었어요.' },
  { id: 'hungry', e: '{friend:이} 배가 고프다며 꼬르륵 소리를 냈어요.', r: '{name:은} 아껴 둔 {food:을} 반으로 나누어 주었어요.' },
  { id: 'shy', e: '덤불 뒤에서 처음 보는 {friend:이} 수줍게 고개를 내밀었어요.', r: '{name:이} 먼저 "안녕!" 하고 인사하자, {friend:이} 활짝 웃었어요.' },
  { id: 'seed', e: '{friend:이} 작은 씨앗을 심을 곳을 찾고 있었어요.', r: '{name:이} 햇볕 잘 드는 곳을 골라 주었어요. 곧 싹이 날 거예요.' },
  { id: 'song', e: '{friend:이} 노래를 잊어버려 시무룩해 있었어요.', r: '{name:이} 흥얼흥얼 첫 소절을 불러 주자 노래가 다시 생각났어요.' },
  { id: 'high', e: '{friend}의 {item:이} 높은 가지에 걸려 버렸어요.', r: '{name:은} {skill}. 그리고 {item:을} 꺼내 주었어요.' },
  { id: 'sleepy', e: '{friend:이} 무서운 꿈 때문에 잠을 못 자고 있었어요.', r: '{name:은} {friend}의 곁에서 조용조용 자장가를 불러 주었어요.' },
  { id: 'shell', worlds: ['sea'], e: '모래 속에서 {friend:이} 반짝이는 조개를 잃어버렸어요.', r: '{name:은} {skill}. 조개는 모래 속에 숨어 있었어요.' },
  { id: 'leaf', worlds: ['pond'], e: '{friend:이} 연잎 배를 타고 가다 멈춰 버렸어요.', r: '{name:이} 살살 밀어 주자 연잎 배가 다시 둥실 떠갔어요.' },
  { id: 'acorn', worlds: ['forest'], e: '{friend:이} 겨울에 먹을 도토리를 다 모으지 못했어요.', r: '{name:은} {skill}. 도토리가 한 바구니 가득 모였어요.' },
  { id: 'mushroom', worlds: ['forest'], e: '{friend:이} 버섯 우산 아래에서 길을 잃었어요.', r: '{name:은} 반딧불이를 따라 {friend:을} 집까지 데려다주었어요.' },
  { id: 'flower', worlds: ['meadow'], e: '{friend:이} 가장 예쁜 꽃을 찾고 있었어요.', r: '{name:은} 가장 예쁜 데이지 한 송이를 찾아 {friend}에게 건넸어요.' },
];

const HELP = ['{name:이} 힘을 낼 수 있게, 손을 높이 들어 응원해 주세요!', '손을 번쩍 들면 {name:이} 높이 뛰어오를 거예요!',
  '{name:이} 용기를 낼 수 있게, 손을 번쩍 들어 주세요!'];
const END = ['{name:은} {bed}에서 스르르 잠이 들었어요. 잘 자, {call}.', '"내일 또 만나" 인사하고, {name:은} {bed}에서 꿈나라로 갔어요.',
  '별이 하나둘 뜨자, {name:은} {bed}에서 포근하게 눈을 감았어요.', '{name:은} 오늘 일을 떠올리며 {bed}에서 살며시 잠들었어요.'];

// ---------- 성격 ----------
const PERSONA = {
  active: ['{name:은} 한시도 가만히 있지 못하는 장난꾸러기였어요.', '{name:은} 아침부터 저녁까지 뛰어다니는 걸 좋아했어요.'],
  brave: ['{name:은} 처음 가 보는 곳도 겁내지 않았어요.', '{name:은} 씩씩하고 용감했어요.'],
  silly: ['{name:은} 엉뚱한 생각을 잘 했어요.', '{name:은} 구름마다 이상한 이름을 붙여 주곤 했어요.'],
  kind: ['{name:은} 누구에게나 다정했어요.', '{name:은} 친구가 슬퍼하면 늘 곁에 있어 주었어요.'],
  shy: ['{name:은} 수줍음이 많아 자주 덤불 뒤에 숨었어요.', '{name:은} 조용하고 수줍음이 많았어요.'],
};
// 특기 앞에 붙는 말: 같은 특기도 성격에 따라 다르게
const HOW = { active: '재빨리', brave: '망설이지 않고', silly: '콧노래를 흥얼거리며', kind: '마음을 다해', shy: '조금 떨렸지만 용기를 내어' };
const ENDT = {
  active: ['실컷 뛰어논 {name:은} 눕자마자 쿨쿨 잠들었어요.'], brave: ['오늘 낸 용기를 떠올리며, {name:은} {bed}에서 잠들었어요.'],
  silly: ['{name:은} {bed}에서 잠꼬대를 하며 키득키득 웃었어요.'], kind: ['{friend}에게 잘 자라고 인사하고, {name:도} {bed}에 누웠어요.'],
  shy: ['{name:은} 살며시 미소 지으며 {bed}에서 잠들었어요.'],
};
// 성격 → 어울리는 줄거리
const AFF = {
  help: { kind: 1 }, seek: { active: .6, brave: .4 }, travel: { brave: 1, active: .5 }, hide: { silly: .8, shy: .4 },
  rain: { kind: .5, shy: .5 }, night: { brave: .8 }, gift: { kind: 1 }, race: { active: 1 }, neighbor: { kind: .5, shy: .7 },
  dream: { silly: 1, shy: .3 }, shadow: { brave: .7, kind: .5 }, picnic: { silly: .6, active: .5 },
  treasure: { active: .7, brave: .6 }, storm: { brave: .9, kind: .3 }, stones: { active: .6, brave: .5 },
  solo_seek: { active: .6, brave: .4 }, solo_trip: { brave: 1, active: .5 }, solo_night: { brave: .6, shy: .5 }, solo_treasure: { active: .7, silly: .4 }, solo_stars: { brave: .8, silly: .3 },
  igloo: { kind: .7, active: .5 }, quest: { brave: .9, active: .7 }, rescue: { kind: .9, brave: .6 }, stars: { brave: .8, silly: .3 },
};

// ---------- 줄거리 ----------
// 컷: b 연출(motion.js BEATS), at 장소(home/alt/w2/w3), light, weather, t 문장 후보
const PLOTS = [
  { id: 'help', title: ['{name:와} {friend}', '{name}의 작은 용기', '{name:이} 만난 친구'], cuts: [
    { b: 'enter', at: 'home', light: 'morning', weather: 'mist', t: ['{place}에 {animal} {name:이} 살았어요.', '옛날 옛날, {place}에 {name:이라는} 작은 {animal:이} 있었어요.', '{place}, 그곳이 {name}의 집이었어요.'] },
    { b: 'roam', at: 'alt', light: 'day', t: ['{name:은} {sound} {alt}까지 나들이를 갔어요.', '오늘은 {sound}, {alt}에 가 보기로 했어요.'] },
    { b: 'notice', at: 'w2', light: 'day', t: ['{w2place}에 닿았을 때였어요. @e'] },
    { b: 'ready', at: 'w2', light: 'gold', join: true, t: HELP },
    { b: 'together', at: 'w2', light: 'gold', t: ['@r'] },
    { b: 'sleep', at: 'home', light: 'night', weather: 'fireflies', t: END },
  ] },
  { id: 'seek', title: ['{name:와} 사라진 {item}', '{item:을} 찾아서'], cuts: [
    { b: 'enter', at: 'home', light: 'morning', weather: 'mist', t: ['{place}에 사는 {animal} {name:은} {item:을} 가장 아꼈어요.', '{name:은} 어디를 가든 {item:을} 꼭 챙겼어요.'] },
    { b: 'seek', at: 'alt', light: 'day', t: ['그런데 아침에 일어나 보니 {item:이} 없어졌어요! {name:은} {sound} {alt}부터 찾아보았어요.'] },
    { b: 'meet', at: 'w2', light: 'day', t: ['{w2place}에서 만난 {friend:이} 말했어요. "저쪽에서 반짝이는 걸 봤어!"', '{w2place}까지 가니 {friend:이} 고개를 갸웃했어요. "혹시 저 덤불 속은 어때?"'] },
    { b: 'ready', at: 'w2', light: 'gold', join: true, act: 'open', t: ['{name:이} {item:을} 찾을 수 있게, 손바닥을 활짝 펴서 비춰 주세요!'] },
    { b: 'together', at: 'w2', light: 'gold', t: ['{name:은} {skill}. 그리고 마침내 {item:을} 찾았어요!'] },
    { b: 'sleep', at: 'home', light: 'night', t: ['{name:은} {item:을} 꼭 안고 {bed}에서 잠들었어요.', '찾은 {item:을} 머리맡에 두고, {name:은} 스르르 잠이 들었어요.'] },
  ] },
  { id: 'travel', title: ['{name}의 긴 여행', '{w3name}에 간 {name}'], cuts: [
    { b: 'enter', at: 'home', light: 'morning', t: ['{name:은} 먼 {w3name}에 사는 {friend}에게 놀러 가기로 했어요.', '{w3name}에 사는 {friend:이} {name:을} 초대했어요. "놀러 와!"'] },
    { b: 'roam', at: 'w2', light: 'day', weather: 'petals', t: ['{w2place:을} 지나 {sound} {go}', '{name:은} {sound}, {w2place:을} 건너갔어요.'] },
    { b: 'wait', at: 'w2', light: 'day', fork: true, t: ['그런데 길이 두 갈래로 나뉘어 있었어요. 왼쪽은 {forkA}, 오른쪽은 {forkB}. 어느 길로 갈까요?'] },
    { b: 'ready', at: 'w2', light: 'gold', join: true, t: HELP },
    { b: 'meet', at: 'w3', light: 'gold', t: ['{name:은} {skill}. 드디어 {w3place}에서 {friend:을} 만났어요!'] },
    { b: 'sleep', at: 'w3', light: 'night', weather: 'fireflies', t: ['둘은 {w3place}에서 별을 세다 나란히 잠들었어요.', '먼 길을 온 {name:은} {friend} 곁에서 깊이 잠들었어요.'] },
  ] },
  { id: 'hide', title: ['{name:와} 숨바꼭질', '꼭꼭 숨어라'], cuts: [
    { b: 'enter', at: 'home', light: 'morning', t: ['{name:은} {friend:와} 숨바꼭질을 하기로 했어요.', '"숨바꼭질하자!" {friend:이} {name}에게 말했어요.'] },
    { b: 'wait', at: 'home', light: 'day', t: ['"하나, 둘, 셋…" {name:이} 눈을 꼭 감고 열까지 셌어요.'] },
    { b: 'look', at: 'alt', light: 'dusk', lamp: true, t: ['{alt} 수풀 속은 어둑어둑했어요. {friend:은} 어디 숨었을까?', '해가 기울어 {alt:이} 어두워졌어요. {friend:은} 어디 있을까?'] },
    { b: 'ready', at: 'w2', light: 'gold', join: true, act: 'fistopen', t: ['여기 {w2place}에 있을까? 주먹을 꼭 쥐었다가 "찾았다!" 하고 활짝 펴 주세요!'] },
    { b: 'meet', at: 'w2', light: 'gold', t: ['"들켰다!" {friend:이} 깔깔 웃으며 나왔어요.', '{name:은} {skill}. "찾았다!" {friend:도} 웃음을 터뜨렸어요.'] },
    { b: 'sleep', at: 'home', light: 'night', t: ['실컷 놀고 난 둘은 {bed}에서 금세 잠이 들었어요.'] },
  ] },
  { id: 'rain', title: ['비 오는 날의 {name}', '{name:와} 햇살'], cuts: [
    { b: 'enter', at: 'home', light: 'cloudy', t: ['{place}에 구름 낀 아침이 찾아왔어요.', '하늘이 잿빛인 날, {name:은} 하늘을 올려다봤어요.'] },
    { b: 'roam', at: 'alt', light: 'cloudy', weather: 'rain', t: ['후드득후드득, 비가 내리기 시작했어요. {name:은} {sound} {alt:으로} 서둘렀어요.'] },
    { b: 'notice', at: 'alt', light: 'cloudy', weather: 'rain', t: ['{friend:이} 비에 젖어 오들오들 떨고 있었어요.', '커다란 잎 아래에서 {friend:이} 혼자 비를 피하고 있었어요.'] },
    { b: 'ready', at: 'alt', light: 'cloudy', weather: 'rain', join: true, clear: true, act: 'open', t: ['손바닥을 활짝 펴서 해님을 불러 주세요! 비구름이 걷힐 거예요.'] },
    { b: 'together', at: 'alt', light: 'gold', t: ['구름이 걷히고 햇살이 반짝! {name:은} {friend:와} 젖은 몸을 말렸어요.'] },
    { b: 'sleep', at: 'home', light: 'night', t: END },
  ] },
  { id: 'night', title: ['반딧불이 밤', '{name}의 밤 산책'], cuts: [
    { b: 'enter', at: 'home', light: 'dusk', t: ['해가 지는 {place}. {name:은} 아직 졸리지 않았어요.'] },
    { b: 'roam', at: 'alt', light: 'dusk', weather: 'fireflies', t: ['반짝, 반짝. 반딧불이가 {name:을} {alt:으로} 불렀어요.', '어둠 속에서 작은 불빛들이 {name:을} 따라왔어요.'] },
    { b: 'notice', at: 'w2', light: 'night', weather: 'fireflies', lamp: true, t: ['불빛을 따라 {w2place}까지 갔어요. 어둠 속 어딘가에서 {friend:이} 길을 잃고 있었어요.'] },
    { b: 'ready', at: 'w2', light: 'night', weather: 'fireflies', join: true, act: 'open', t: ['손바닥을 활짝 펴면 반딧불이가 길을 밝혀 줄 거예요!'] },
    { b: 'together', at: 'w2', light: 'night', weather: 'fireflies', t: ['{name:은} {skill}. {friend:은} 무사히 집을 찾았어요.'] },
    { b: 'sleep', at: 'home', light: 'night', weather: 'fireflies', t: ['{name:도} 반딧불이 등불 아래에서 스르르 잠들었어요.'] },
  ] },
  { id: 'gift', title: ['{friend}의 생일', '{name}의 선물'], cuts: [
    { b: 'enter', at: 'home', light: 'morning', t: ['내일은 {friend}의 생일이에요. {name:은} 선물을 준비하기로 했어요.'] },
    { b: 'seek', at: 'w2', light: 'day', weather: 'petals', t: ['{name:은} 선물을 찾아 {sound} {w2place}까지 갔어요.'] },
    { b: 'look', at: 'w2', light: 'day', t: ['그곳에서 {gift:을} 발견했어요. 그런데 너무 높은 곳에 있었어요!'] },
    { b: 'ready', at: 'w2', light: 'gold', join: true, act: 'two', t: ['{name:이} 닿을 수 있게, 두 손을 모아 받쳐 주세요!'] },
    { b: 'together', at: 'w2', light: 'gold', weather: 'petals', t: ['{name:은} {skill}. "생일 축하해!" {friend:이} 활짝 웃었어요.'] },
    { b: 'sleep', at: 'home', light: 'night', t: END },
  ] },
  { id: 'race', title: ['{name:와} {friend}의 시합', '누가 먼저 갈까'], cuts: [
    { b: 'enter', at: 'home', light: 'morning', t: ['{friend:이} {name}에게 말했어요. "우리 저 끝까지 시합할래?"'] },
    { b: 'roam', at: 'w2', light: 'day', t: ['준비, 시작! {name:은} {sound} {w2place:을} 지나갔어요.'] },
    { b: 'notice', at: 'alt', light: 'day', t: ['그런데 {friend:이} {trip}'] },
    { b: 'ready', at: 'alt', light: 'gold', join: true, t: ['{name:이} 친구에게 갈 수 있게, 손을 높이 들어 주세요!'] },
    { b: 'together', at: 'alt', light: 'gold', t: ['{name:은} 시합을 멈추고 {friend:을} 도왔어요. 둘은 나란히 함께 들어왔어요.'] },
    { b: 'sleep', at: 'home', light: 'night', t: ['이긴 친구는 없었지만 둘 다 웃으며 잠들었어요.', ...END] },
  ] },
  { id: 'neighbor', title: ['새 이웃 {friend}', '안녕, {friend}'], cuts: [
    { b: 'enter', at: 'home', light: 'morning', t: ['{place}에 새 이웃이 이사 왔어요.', '오늘 아침, {name}의 옆집에 누군가 이사 왔어요.'] },
    { b: 'notice', at: 'home', light: 'day', t: ['새 이웃 {friend:은} 수줍어서 자꾸만 숨었어요.'] },
    { b: 'seek', at: 'w2', light: 'day', t: ['{name:은} {friend:이} 좋아할 {food:을} 찾아 {w2place}까지 {sound} {go}'] },
    { b: 'ready', at: 'home', light: 'gold', join: true, act: 'raise', t: ['손을 번쩍 들어 "안녕!" 하고 인사해 주세요!'] },
    { b: 'together', at: 'home', light: 'gold', t: ['"안녕!" {friend:이} 처음으로 웃었어요. 둘은 {food:을} 나눠 먹었어요.'] },
    { b: 'sleep', at: 'home', light: 'night', t: ['이제 둘은 이웃이자 친구예요. 잘 자, {call}.'] },
  ] },
  // 달나라 소풍: 달빛 사다리 → 몸이 가벼운 달 → 달토끼 → 구름 위 별 조각 찾기 → 집으로
  { id: 'picnic', noChoice: true, title: ['달나라 소풍', '{name:와} 달빛 사다리'], cuts: [
    { b: 'enter', at: 'home', light: 'night', t: ['보름달이 뜬 밤, {friend:이} 속삭였어요. "우리 달나라에 소풍 갈래?"'] },
    { b: 'ready', at: 'home', light: 'night', join: true, act: 'raise', t: ['하늘에서 달빛 사다리가 내려왔어요! 손을 번쩍 들면 {name:이} 올라가요!'] },
    { b: 'roam', at: 'w2', light: 'night', t: ['달에서는 몸이 깃털처럼 가벼웠어요. {name:은} 폴짝, 하늘 높이 뛰어올랐어요!'] },
    { b: 'meet', at: 'w2', light: 'night', baby: true, t: ['분화구 옆에서 달토끼가 손을 흔들었어요. "어서 와, 같이 놀자!"'] },
    { b: 'look', at: 'w2b', light: 'night', lamp: true, t: ['구름 위 어딘가에 별 조각이 숨어 있대요. 손바닥 등불로 찾아볼까요?'] },
    { b: 'sleep', at: 'home', light: 'night', t: ['구름 미끄럼틀을 타고 집에 온 {name:은} 달빛을 덮고 스르르 잠들었어요.'] },
  ] },
  // 그림자 괴물의 정체: 무서운 큰 그림자 → 등불로 비추면 길 잃은 아기 동물 → 집에 데려다줌. "그림자는 무섭지 않아"
  // 보물찾기: 손을 움직이면 보물 가까이일수록 반짝임이 커짐 → 상자가 쑥 → 주먹 쥐었다 펴면 열림 (별 조각!)
  { id: 'treasure', title: ['반짝반짝 보물 상자', '{name:와} 보물 지도'], cuts: [
    { b: 'enter', at: 'home', light: 'morning', t: ['{friend:이} 낡은 보물 지도를 들고 왔어요. "여기 X 표시에 보물이 묻혀 있대!"', '{name:은} 나무 구멍에서 돌돌 말린 보물 지도를 찾았어요!'] },
    { b: 'roam', at: 'w2', light: 'day', t: ['지도를 따라 {w2place}까지 {sound} {go}', '{name:은} {friend:와} 지도를 보며 {w2place}로 향했어요.'] },
    { b: 'look', at: 'w2', light: 'gold', play: 'treasure', t: ['보물이 이 근처 어딘가에 묻혀 있대요. 어디가 가장 반짝일까요?'] },
    { b: 'together', at: 'w2', light: 'gold', t: ['{name:은} {friend:와} 보물을 사이좋게 나눠 가졌어요. "같이 찾아서 더 반짝반짝해!"'] },
    { b: 'sleep', at: 'home', light: 'night', t: ['{name:은} 반짝이는 보물을 머리맡에 두고 스르르 잠들었어요.'] },
  ] },
  // 남극 이글루: 펭귄 친구를 만나러 남극 → 찬바람 → 반짝이는 자리에 얼음 블록을 하나씩 쌓아 이글루 → 그 안에서 잠
  { id: 'igloo', title: ['{name:와} 남극 이글루', '눈이 펑펑, 이글루 짓기'], cuts: [
    { b: 'enter', at: 'home', light: 'morning', t: ['{friend:이} 남극에서 편지를 보냈어요. "여기 눈이 펑펑 와! 같이 이글루 짓자!"'] },
    { b: 'roam', at: 'ice', light: 'day', weather: 'snow', t: ['남극은 온통 하얀 눈과 얼음이었어요. {name:은} {sound} 눈밭을 {go}'] },
    { b: 'meet', at: 'ice', light: 'day', weather: 'snow', t: ['얼음 언덕 너머에서 {friend:이} 뒤뚱뒤뚱 달려왔어요. "어서 와! 반가워!"'] },
    { b: 'look', at: 'iceb', light: 'day', weather: 'snow', play: 'igloo', t: ['찬바람이 쌩쌩! 따뜻한 이글루를 지어 볼까요?'] },
    { b: 'together', at: 'iceb', light: 'gold', t: ['이글루 안은 생각보다 따뜻했어요. {name:은} {friend:와} 꼭 붙어 앉아 이야기꽃을 피웠어요.'] },
    { b: 'sleep', at: 'iceb', light: 'night', weather: 'snow', t: ['눈이 소복소복 내리는 밤, 둘은 이글루 속에서 포근히 잠들었어요.'] },
  ] },
  // 악당 쫓기: 심술쟁이 먹구름이 둘 머리 위에만 비를 → 손을 좌우로 흔들어 바람으로 쫓음 → 해님
  { id: 'storm', title: ['심술쟁이 먹구름', '{name:와} 바람 손'], cuts: [
    { b: 'enter', at: 'home', light: 'morning', t: ['맑은 날, {name:은} {friend:와} {place}에서 소풍을 즐기고 있었어요.'] },
    { b: 'wait', at: 'home', light: 'dusk', weather: 'rain', play: 'storm', t: ['그때 심술쟁이 먹구름이 몰려와 둘 머리 위에만 비를 뿌렸어요! "우르릉, 안 비켜 줄 테다!"'] },
    { b: 'together', at: 'home', light: 'gold', t: ['해님이 방긋 나오자 {name:은} {friend:와} 반짝이는 햇살 아래에서 폴짝폴짝 뛰놀았어요.'] },
    { b: 'sleep', at: 'home', light: 'night', t: ['"먹구름아, 다음엔 같이 놀자." {name:은} 빙그레 웃으며 잠들었어요.'] },
  ] },
  // 징검다리: 반짝이는 자리에 손을 대면 연잎이 퐁 → 주인공이 하나씩 깡충깡충 건넘
  { id: 'stones', title: ['연잎 징검다리', '{name:와} 연못 건너기'], cuts: [
    { b: 'enter', at: 'home', light: 'morning', t: ['연못 건너편에 사는 {friend:이} 편지를 보냈어요. "놀러 와! 기다릴게."'] },
    { b: 'wait', at: 'pond', light: 'day', t: ['그런데 연못에는 다리가 없었어요. "어떻게 건너지?"'] },
    { b: 'look', at: 'pond', light: 'day', play: 'stones', t: ['반짝이는 곳에 손을 대면 연잎이 퐁! 하나씩 짚어 주세요.'] },
    { b: 'together', at: 'pond', light: 'gold', t: ['건너편에서 기다리던 {friend:이} {name:을} 꼭 안아 주었어요.'] },
    { b: 'sleep', at: 'home', light: 'night', t: ['연잎 징검다리를 떠올리며 {name:은} 꿈나라로 깡충 건너갔어요.'] },
  ] },
  // 보름달을 찾아서 (장소 이동 대모험): 안개 숲 → 연잎 징검다리 → 눈 언덕 → 구름 나라 (보름달)
  { id: 'quest', noChoice: true, title: ['{name}의 대모험', '보름달을 찾아서'], cuts: [
    { b: 'enter', at: 'home', light: 'morning', t: ['{friend:이} 숨을 헐떡이며 달려왔어요. "구름 나라에 커다란 보름달이 떴대! 같이 보러 가자!"'] },
    { b: 'follow', at: 'forestb', light: 'day', weather: 'mist', play: 'fog', t: ['첫 번째 길은 안개가 자욱한 {forestb:이었어요}. 앞이 하나도 안 보여요!'] },
    { b: 'look', at: 'pond', light: 'day', play: 'stones', t: ['두 번째 길은 넓은 {pondp:이었어요}. 그런데 다리가 없어요!'] },
    { b: 'ready', at: 'iceb', light: 'day', weather: 'snow', join: true, act: 'raise', t: ['세 번째 길은 미끌미끌 눈 언덕! {name:이} 끝까지 오를 수 있게, 손을 번쩍 들어 응원해 주세요!'] },
    { b: 'together', at: 'moonb', light: 'dream', t: ['드디어 구름 나라! {name:은} {friend:와} 커다란 보름달 아래에서 폴짝폴짝 뛰었어요.'] },
    { b: 'sleep', at: 'home', light: 'night', t: ['{name:은} 오늘 지나온 숲과 연못과 눈 언덕을 떠올리며 {bed}에서 잠들었어요.'] },
  ] },
  // 친구 구하기: 돌아오지 않는 친구 → 안개를 걷고 → 깜깜한 곳을 등불로 → 두 손으로 꺼내 줌
  { id: 'rescue', title: ['{friend:을} 구해라!', '{name:와} 한밤의 구조대'], cuts: [
    { b: 'enter', at: 'home', light: 'dusk', t: ['해가 졌는데도 {friend:이} 집에 돌아오지 않았어요. "{friend:아}, 어디 있니?"'] },
    { b: 'roam', at: 'alt', light: 'dusk', weather: 'mist', play: 'fog', t: ['{name:은} {sound} {alt:으로} 찾으러 나섰어요. 그런데 안개가 앞을 가렸어요!'] },
    { b: 'look', at: 'w2', light: 'night', lamp: true, t: ['깜깜한 {w2place}. 어디선가 "도와줘…" 작은 목소리가 들렸어요.'], found: ['찾았다! {friend:은} 거기 있었어요. 그런데 {trip}'] },
    { b: 'ready', at: 'w2', light: 'night', join: true, act: 'two', t: ['{friend:을} 꺼내 줄 수 있게, 두 손을 모아 받쳐 주세요!'] },
    { b: 'together', at: 'w2', light: 'night', weather: 'fireflies', t: ['{name:은} {skill}. "고마워, {name}! 넌 최고의 친구야!"'] },
    { b: 'sleep', at: 'home', light: 'night', t: ['둘은 꼭 붙어서 {bed}에서 잠들었어요. 오늘 밤은 하나도 안 무서웠어요.'] },
  ] },
  // 악당 물리치기: 별을 몽땅 삼킨 욕심쟁이 먹구름 → 손바람으로 쫓으면 별을 뱉어 냄 → 손바닥으로 받아 하늘에 돌려줌
  { id: 'stars', title: ['별 도둑 먹구름', '{name:와} 사라진 별'], cuts: [
    { b: 'enter', at: 'home', light: 'night', nostars: true, t: ['이상한 밤이었어요. 하늘에 별이 하나도 없었어요.'] },
    { b: 'follow', at: 'w2', light: 'night', nostars: true, t: ['{friend:이} 소곤소곤 알려 주었어요. "욕심쟁이 먹구름이 별을 몽땅 삼켜 버렸대!" 둘은 {w2place:으로} 갔어요.'] },
    { b: 'wait', at: 'w2', light: 'night', nostars: true, weather: 'rain', play: 'storm', t: ['먹구름이 떡 버티고 있었어요. "별은 다 내 거야! 우르릉!"'] },
    { b: 'ready', at: 'w2', light: 'night', join: true, act: 'open', t: ['먹구름이 삼켰던 별을 퉤퉤 뱉어 냈어요! 손바닥을 활짝 펴서 별을 받아 주세요!'] },
    { b: 'together', at: 'w2', light: 'night', weather: 'fireflies', t: ['별들이 하늘로 하나둘 돌아갔어요. 먹구름도 머쓱하게 "미안해" 하고 사과했어요.'] },
    { b: 'sleep', at: 'home', light: 'night', t: ['반짝이는 별빛 아래, {name:은} {bed}에서 스르르 잠들었어요.'] },
  ] },
  { id: 'shadow', title: ['커다란 그림자의 정체', '{name:와} 수수께끼 그림자'], choice: {
    ask: ['"누, 누구지…?" 커다란 그림자가 성큼 다가왔어요!'],
    fist: ['{name:은} {friend:와} 덤불 뒤에 꼭 붙어 숨었어요. 그림자도 멈칫, 가만히 서 있었어요.'],
    open: ['"누구니?" {name:이} 용기 내어 물었어요. 그림자가 흠칫 놀라 작게 움츠렸어요.'],
  }, cuts: [
    { b: 'enter', at: 'home', light: 'dusk', t: ['해 질 녘, {name:은} {friend:와} {place}로 산책을 나섰어요.', '노을이 지는 {place}. {name:은} {friend:와} 나란히 걸었어요.'] },
    { b: 'wait', at: 'alt', light: 'dusk', giant: true, t: ['바스락… {alt}에 커다란 그림자가 일렁였어요! 귀도 크고 발도 컸어요.'] },
    { b: 'look', at: 'alt', light: 'night', giant: true, lamp: true, t: ['어두워서 잘 보이지 않았어요. 그림자 쪽을 등불로 비춰 볼까요?'], found: ['그림자의 정체는 길을 잃은 아기 {baby}였어요! 등불 앞에 서 있어서 그림자만 크게 비쳤던 거예요.'] },
    { b: 'ready', at: 'alt', light: 'night', weather: 'fireflies', join: true, act: 'raise', baby: true, t: ['아기 {baby:이} 집에 갈 수 있게, 손을 번쩍 들어 길을 밝혀 주세요!'] },
    { b: 'together', at: 'home', light: 'night', weather: 'fireflies', baby: true, t: ['아기 {baby:은} 무사히 엄마 품에 안겼어요. "고마워, {name}!"', '"고마워!" 아기 {baby:이} {wag} 집으로 돌아갔어요.'] },
    { b: 'sleep', at: 'home', light: 'night', t: ['"그림자는 하나도 안 무서워." {name:은} 빙그레 웃으며 잠들었어요.'] },
  ] },
  { id: 'dream', title: ['{name}의 꿈', '꿈속의 {w2name}'], cuts: [
    { b: 'sleep', at: 'home', light: 'dusk', t: ['{name:은} {bed}에 누워 눈을 감았어요.'] },
    { b: 'roam', at: 'w2', light: 'dream', weather: 'petals', t: ['꿈속에서 {name:은} {w2place}에 와 있었어요!'] },
    { b: 'meet', at: 'w2', light: 'dream', t: ['그곳에서 {friend:이} 반갑게 인사했어요. "어서 와!"'] },
    { b: 'ready', at: 'w2', light: 'dream', join: true, t: ['손을 높이 들면 {name:이} 하늘 높이 뛰어오를 거예요!'] },
    { b: 'together', at: 'w2', light: 'dream', weather: 'petals', t: ['{name:은} {friend:와} 손을 잡고 {w2place}에서 둥실둥실 놀았어요.', '꿈속에서 {name:은} {friend:와} 해가 질 때까지 신나게 놀았어요.'] },
    { b: 'sleep', at: 'home', light: 'night', t: ['눈을 떠 보니 아직 밤이었어요. {name:은} 미소 지으며 다시 잠들었어요.'] },
  ] },
];

// ---------- 혼자 떠나는 이야기 (친구를 만들지 않은 날) ----------
// 친구가 나오는 문장 없이, 주인공 혼자. 손 놀이·참여 컷은 그대로
const SOLO = [
  { id: 'solo_seek', title: ['{name:와} 사라진 {item}', '{item:을} 찾아서'], cuts: [
    { b: 'enter', at: 'home', light: 'morning', weather: 'mist', t: ['{name:은} 어디를 가든 {item:을} 꼭 챙겼어요.'] },
    { b: 'seek', at: 'alt', light: 'day', t: ['그런데 아침에 일어나 보니 {item:이} 없어졌어요! {name:은} {sound} {alt}부터 찾아보았어요.'] },
    { b: 'look', at: 'w2', light: 'dusk', lamp: true, t: ['{w2place:은} 벌써 어둑어둑했어요. 어디선가 반짝, 무언가 빛났어요.'] },
    { b: 'ready', at: 'w2', light: 'gold', join: true, act: 'open', t: ['{name:이} {item:을} 찾을 수 있게, 손바닥을 활짝 펴서 비춰 주세요!'] },
    { b: 'together', at: 'w2', light: 'gold', t: ['{name:은} {skill}. 그리고 마침내 {item:을} 찾았어요!'] },
    { b: 'sleep', at: 'home', light: 'night', t: ['{name:은} {item:을} 꼭 안고 {bed}에서 잠들었어요.'] },
  ] },
  { id: 'solo_trip', title: ['{name}의 혼자 여행', '{w3name:으로} 가는 길'], cuts: [
    { b: 'enter', at: 'home', light: 'morning', t: ['{name:은} 오늘 처음으로 혼자 먼 길을 떠나 보기로 했어요.'] },
    { b: 'roam', at: 'w2', light: 'day', weather: 'petals', t: ['{w2place:을} 지나 {sound} {go}'] },
    { b: 'wait', at: 'w2', light: 'day', fork: true, t: ['그런데 길이 두 갈래로 나뉘어 있었어요. 왼쪽은 {forkA}, 오른쪽은 {forkB}. 어느 길로 갈까요?'] },
    { b: 'ready', at: 'w2', light: 'gold', join: true, t: HELP },
    { b: 'roam', at: 'w3', light: 'gold', t: ['{name:은} {skill}. 드디어 {w3place}에 닿았어요!'] },
    { b: 'sleep', at: 'w3', light: 'night', weather: 'fireflies', t: ['{name:은} {w3place}에서 별을 세다 스르르 잠들었어요.'] },
  ] },
  { id: 'solo_night', title: ['{name}의 밤 산책', '반딧불이 춤'], cuts: [
    { b: 'enter', at: 'home', light: 'dusk', t: ['해가 지는 {place}. {name:은} 아직 졸리지 않았어요.'] },
    { b: 'roam', at: 'alt', light: 'dusk', weather: 'fireflies', t: ['반짝, 반짝. 반딧불이가 {name:을} {alt:으로} 불렀어요.'] },
    { b: 'wait', at: 'w2', light: 'night', weather: 'fireflies', t: ['불빛을 따라가 보니 {w2place}였어요. 반딧불이들이 무언가를 기다리고 있었어요.'] },
    { b: 'ready', at: 'w2', light: 'night', weather: 'fireflies', join: true, act: 'open', t: ['손바닥을 활짝 펴면 반딧불이가 모여들 거예요!'] },
    { b: 'together', at: 'w2', light: 'night', weather: 'fireflies', t: ['반딧불이들이 {name} 둘레를 빙글빙글 돌며 춤을 췄어요.'] },
    { b: 'sleep', at: 'home', light: 'night', weather: 'fireflies', t: ['{name:도} 반딧불이 등불 아래에서 스르르 잠들었어요.'] },
  ] },
  { id: 'solo_treasure', title: ['{name}의 보물 지도', '반짝반짝 보물 상자'], cuts: [
    { b: 'enter', at: 'home', light: 'morning', t: ['{name:은} 나무 구멍에서 돌돌 말린 보물 지도를 찾았어요!'] },
    { b: 'roam', at: 'w2', light: 'day', t: ['지도를 따라 {w2place}까지 {sound} {go}'] },
    { b: 'look', at: 'w2', light: 'gold', play: 'treasure', t: ['보물이 이 근처 어딘가에 묻혀 있대요. 어디가 가장 반짝일까요?'] },
    { b: 'roam', at: 'w2', light: 'gold', t: ['{name:은} 반짝이는 보물을 꼭 안고 신이 나서 폴짝 뛰었어요.'] },
    { b: 'sleep', at: 'home', light: 'night', t: ['{name:은} 보물을 머리맡에 두고 스르르 잠들었어요.'] },
  ] },
  { id: 'solo_stars', title: ['별 도둑 먹구름', '{name:와} 사라진 별'], cuts: [
    { b: 'enter', at: 'home', light: 'night', nostars: true, t: ['이상한 밤이었어요. 하늘에 별이 하나도 없었어요.'] },
    { b: 'roam', at: 'w2', light: 'night', nostars: true, t: ['바람이 소곤소곤 알려 주었어요. "욕심쟁이 먹구름이 별을 몽땅 삼켜 버렸대!" {name:은} {w2place:으로} 갔어요.'] },
    { b: 'wait', at: 'w2', light: 'night', nostars: true, weather: 'rain', play: 'storm', t: ['먹구름이 떡 버티고 있었어요. "별은 다 내 거야! 우르릉!"'] },
    { b: 'ready', at: 'w2', light: 'night', join: true, act: 'open', t: ['먹구름이 삼켰던 별을 퉤퉤 뱉어 냈어요! 손바닥을 활짝 펴서 별을 받아 주세요!'] },
    { b: 'roam', at: 'w2', light: 'night', weather: 'fireflies', t: ['별들이 하늘로 하나둘 돌아갔어요. 먹구름도 머쓱하게 "미안해" 하고 사과했어요.'] },
    { b: 'sleep', at: 'home', light: 'night', t: ['반짝이는 별빛 아래, {name:은} {bed}에서 스르르 잠들었어요.'] },
  ] },
];

// ---------- 물속 친구 + 물가 친구 ----------
// 한 친구는 물에 살고 한 친구는 땅에 살 때: 서로의 세상을 궁금해하는 이야기. {land} 땅 친구, {sea} 물 친구
const MIXED = [
  { id: 'shell', title: ['{land:와} {sea}의 조개', '물속에서 온 선물'], cuts: [
    { b: 'meet', at: 'home', light: 'morning', t: ['물가에 사는 {land:와} 물속에 사는 {sea:은} 둘도 없는 친구였어요.', '{place}에서 {land:은} 물속 친구 {sea:을} 날마다 만났어요.'] },
    { b: 'roam', at: 'alt', light: 'day', t: ['{land:은} 모래밭에서, {sea:은} 물속에서 예쁜 조개를 찾기로 했어요.'] },
    { b: 'look', at: 'alt', light: 'day', t: ['가장 예쁜 조개는 깊은 물속에 있었어요. {land:은} 들어갈 수가 없었지요.', '"저기 반짝이는 게 있어!" 하지만 너무 깊은 물속이었어요.'] },
    { b: 'ready', at: 'alt', light: 'gold', join: true, act: 'two', t: ['{sea:이} 조개를 건네줄 수 있게, 두 손을 모아 받쳐 주세요!'] },
    { b: 'together', at: 'alt', light: 'gold', t: ['{sea:이} 퐁당 뛰어올라 조개를 건넸어요. {land:은} 조개를 귀에 대고 바다 노래를 들었어요.'] },
    { b: 'sleep', at: 'home', light: 'night', t: ['둘은 물가에 나란히 누워 물결 소리를 들으며 잠들었어요.'] },
  ] },
  { id: 'bottle', title: ['유리병 편지', '{sea}에게 온 편지'], cuts: [
    { b: 'enter', at: 'home', light: 'morning', t: ['{land:은} 물가에서 반짝이는 유리병을 주웠어요. 안에는 편지가 들어 있었어요.'] },
    { b: 'roam', at: 'alt', light: 'day', t: ['"물속 친구야, 나랑 놀아 줄래?" {land:은} {alt}까지 가서 물을 들여다보았어요.'] },
    { b: 'meet', at: 'alt', light: 'day', t: ['그때 물결 사이로 {sea:이} 고개를 쏙 내밀었어요. "그 편지, 내가 보냈어!"'] },
    { b: 'ready', at: 'alt', light: 'gold', join: true, act: 'raise', t: ['{sea}에게 손을 번쩍 들어 "안녕!" 하고 인사해 주세요!'] },
    { b: 'together', at: 'alt', light: 'gold', t: ['둘은 물가와 물속에서 해가 질 때까지 수수께끼 놀이를 했어요.', '{land:은} 땅 이야기를, {sea:은} 물속 이야기를 서로 들려주었어요.'] },
    { b: 'sleep', at: 'home', light: 'night', t: ['{land:은} 유리병을 머리맡에 두고, {sea:은} 물풀 침대에서 잠들었어요.'] },
  ] },
  { id: 'world', title: ['물 밖 세상이 궁금해', '{sea:이} 본 무지개'], cuts: [
    { b: 'enter', at: 'home', light: 'morning', t: ['{sea:은} 늘 궁금했어요. "물 밖 세상은 어떤 모습일까?"'] },
    { b: 'meet', at: 'home', light: 'day', t: ['물가에 놀러 온 {land:이} {sea}에게 숲과 들판 이야기를 들려주었어요.'] },
    { b: 'wait', at: 'alt', light: 'day', t: ['"직접 보고 싶어!" 하지만 {sea:은} 물 밖으로 나갈 수 없었어요.'] },
    { b: 'ready', at: 'alt', light: 'gold', join: true, act: 'raise', t: ['손을 높이 들어 둘을 응원해 주세요! 하나, 둘, 셋!'] },
    { b: 'together', at: 'alt', light: 'gold', weather: 'petals', t: ['물보라 사이로 {sea:은} 멀리 들판과 무지개를 보았어요. "정말 아름답다!"'] },
    { b: 'sleep', at: 'home', light: 'night', t: ['그날 밤 {sea:은} 물속에서, {land:은} 물가에서 같은 별을 보며 잠들었어요.'] },
  ] },
];
// 물·땅 친구일 때 같이 쓸 수 있는 보통 줄거리
const MIXED_OK = ['neighbor', 'night', 'dream'];
export const SEA_ONLY = [];   // 물 밖으로 못 나오는 친구 (백조·거북이는 물가로 나올 수 있음)

// 동화 첫머리 (친구를 만들기 전): 주인공이 사는 곳 + 친구를 바라는 마음
export function prologue(ch, s) {
  const r = rand(mix(ch.seed >>> 0, 991));
  const v = { name: ch.name, animal: ko(ch.animal), place: r.pick(PLACE[s.world] || PLACE.meadow) };
  const t = (x) => fill(x, v);
  return {
    open: t(r.pick(['옛날 옛날, {place}에 {animal} {name:이} 살았어요.', '{place}, 그곳에 {animal} {name:이} 살았어요.'])),
    wish: t(r.pick(['{name:은} 함께 놀 친구가 있으면 좋겠다고 생각했어요. 손으로 친구 그림자를 만들어 볼까요?',
      '"나랑 같이 놀 친구는 어디 있을까?" 손으로 {name}의 친구를 그림자로 만들어 주세요!'])),
    water: t(r.pick(['{name:은} 물가로 달려갔어요. 물속에서 새 친구가 고개를 쏙 내밀었어요!', '첨벙! 물결 사이로 누군가 {name}에게 인사했어요.'])),
    made: (f) => fill(r.pick(['새 친구 {f:이} 생겼어요! {name:은} 신이 나서 폴짝 뛰었어요.', '{f:와} {name:은} 금세 친구가 되었어요.']), { ...v, f }),
  };
}

// ---------- 생성 ----------
function recent() {
  try { return JSON.parse(localStorage.getItem('storyRecent') || '[]'); } catch (e) { return []; }
}
export function remember(...ids) {
  try {
    let r = recent();
    for (const id of ids.filter(Boolean)) { r = r.filter((x) => x !== id); r.unshift(id); }
    localStorage.setItem('storyRecent', JSON.stringify(r.slice(0, 10)));
  } catch (e) { /* 저장 못 해도 괜찮음 */ }
}

const ko = (id) => (config.animals.find((a) => a.id === id) || {}).ko || id;
const mix = (a, b) => (Math.imul(a ^ (b + 0x9e3779b9), 0x85ebca6b) ^ (a >>> 13)) >>> 0;

export function makeStory(ch, opts = {}) {
  const r = rand(mix(ch.seed >>> 0, opts.salt || 0));
  const hero = ch.animal, move = moveOf(hero), swim = move === 'swim';
  // 아이가 그림자로 만든 친구가 있으면 그 친구 (물에 사는 친구면 물가 세계로)
  const made = opts.friend && opts.friend.animal ? opts.friend : null;
  const fswim = made && moveOf(made.animal) === 'swim';
  const homes = Object.keys(HOME).filter((w) => HOME[w].includes(hero) && (!fswim || WET.includes(w)) && (!FANTASY.includes(w) || r() < .2));
  const okWorld = (w) => (!swim && !fswim) || WET.includes(w);
  const world = opts.world || (homes.length && (swim || r() < .75) ? r.pick(homes) : r.pick(Object.keys(HOME).filter((w) => okWorld(w) && !FANTASY.includes(w))));
  const rec = opts.recent || recent();

  const traits = ch.traits || traitsOf(hero, null, ch.seed);
  const dom = mainTrait(traits);
  const fit = (p) => .4 + Object.entries(AFF[p.id] || {}).reduce((a, [k, w]) => a + (traits[k] || 0) * w, 0);
  const solo = !!opts.solo || (opts.plot && opts.plot.startsWith('solo'));
  let plot = opts.plot ? [...PLOTS, ...MIXED, ...SOLO].find((p) => p.id === opts.plot)
    : r.weighted(solo ? SOLO : PLOTS, (p) => fit(p) * (rec.includes(p.id) ? .12 : 1));
  const others = Object.keys(HOME).filter((w) => w !== world && okWorld(w) && !FANTASY.includes(w));
  // 만든 친구가 다른 세계에 살지 않으면 '먼 곳에 사는 친구에게 여행' 이야기는 맞지 않음 → 다른 줄거리
  if (!solo && plot.id === 'travel' && made && !opts.plot && !others.some((w) => HOME[w].includes(made.animal))) {
    plot = r.weighted(PLOTS.filter((q) => q.id !== 'travel'), (q) => fit(q) * (rec.includes(q.id) ? .12 : 1));
  }
  // 달나라: 소풍 이야기는 늘, 꿈 이야기는 반쯤 (물에서만 사는 친구가 없을 때)
  const toMoon = world !== 'moon' && !swim && !fswim && (plot.id === 'picnic' || (plot.id === 'dream' && r() < .5));
  // 여행 이야기: 아이가 만든 친구면 그 동물이 사는 곳으로 놀러 감
  const fHomes = made ? others.filter((w) => HOME[w].includes(made.animal)) : [];
  let w2, w3;
  if (plot.id === 'travel' && fHomes.length) {
    w3 = r.pick(fHomes);
    const way = others.filter((w) => w !== w3);
    w2 = way.length ? r.pick(way) : w3;
  } else {
    w2 = toMoon ? 'moon' : r.pick(others);
    const rest = others.filter((w) => w !== w2);
    w3 = rest.length ? r.pick(rest) : w2;
  }
  const fworld = plot.id === 'travel' ? w3 : plot.id === 'dream' ? w2 : world;
  const wet = (w) => WET.includes(w);

  // 친구: 도감 친구가 있으면 가끔 그 친구, 아니면 그 세계의 다른 동물
  let friend;
  const book = (opts.book || []).filter((b) => b.name && b.name !== ch.name && b.animal && (wet(fworld) || moveOf(b.animal) !== 'swim'));
  if (solo) {
    friend = { id: hero, word: '' };   // 혼자: 친구는 그리지 않음
  } else if (made) {
    friend = { id: made.animal, word: made.name };
  } else if (plot.id === 'igloo' && hero !== 'penguin') {
    friend = { id: 'penguin', word: r.pick(['아기 펭귄', '펭귄 친구', '꼬마 펭귄']) };
  } else if (book.length && r() < .4) {
    const b = r.pick(book);
    friend = { id: b.animal, word: b.name };
  } else {
    let pool = HOME[fworld].filter((a) => a !== hero && (wet(fworld) || moveOf(a) !== 'swim'));
    if (!pool.length) pool = HOME.meadow.filter((a) => a !== hero);
    const id = r.pick(pool);
    friend = { id, word: r.pick(['아기 ', '꼬마 ', '']) + ko(id) };
  }

  // 한쪽은 물, 한쪽은 땅에 사는 친구면: 서로의 세상을 궁금해하는 줄거리로 (같이 쓸 수 있는 보통 줄거리도 가끔)
  const mixed = SEA_ONLY.includes(hero) !== SEA_ONLY.includes(friend.id);
  if (mixed && !solo && !opts.plot && !MIXED_OK.includes(plot.id)) {
    const pool = [...MIXED, ...PLOTS.filter((q) => MIXED_OK.includes(q.id))];
    plot = r.weighted(pool, (q) => (MIXED.includes(q) ? 1.5 : 1) * (rec.includes(q.id) ? .12 : 1));
  }
  const heroSea = SEA_ONLY.includes(hero);

  const evs = EVENTS.filter((e) => !e.worlds || e.worlds.includes(world));
  const ev = r.weighted(evs, (e) => (rec.includes(e.id) ? .15 : e.worlds ? 2 : 1));
  const altKey = world + '_b';
  const w2key = plot.id === 'picnic' ? 'moon' : r() < .5 ? w2 : w2 + '_b';     // 글에 나오는 장소 이름과 그림이 같은 곳
  const v = {
    name: ch.name, animal: ko(hero), friend: friend.word, call: attach(ch.name, '아'),
    land: heroSea ? friend.word : ch.name, sea: heroSea ? ch.name : friend.word,
    baby: '',
    place: r.pick(PLACE[world]), alt: r.pick(PLACE[altKey]), bed: r.pick(BED[world]),   // 잠은 늘 집에서
    item: r.pick(ITEM), food: r.pick(FOOD), gift: r.pick([...GIFT[w2], ...GIFT.all]), obst: r.pick(obstOf(w2)),
    sound: SOUND[hero] || '총총', go: GO[move], skill: HOW[dom] + ' ' + (SKILL[hero] || '힘을 냈어요'),
    trip: r.pick(TRIP[moveOf(friend.id)]),
    w2name: WNAME[w2], w3name: WNAME[w3], w2place: r.pick(PLACE[w2key]), w3place: r.pick(PLACE[w3]),
  };
  // 그림자 괴물의 아기 동물 (주인공·친구가 아닌 작고 귀여운 동물)
  let baby = null;
  if (plot.id === 'picnic') { baby = 'rabbit'; v.baby = '달토끼'; }
  if (plot.id === 'shadow') {
    baby = r.pick(['rabbit', 'squirrel', 'hedgehog', 'fox', 'owl'].filter((a) => a !== hero && a !== friend.id));
    v.baby = ko(baby);
    v.wag = baby === 'owl' ? '날개를 파닥이며' : '꼬리를 흔들며';
  }
  const pondKey = r() < .5 ? 'pond' : 'pond_b';
  v.forestb = r.pick(PLACE.forest_b); v.pondp = r.pick(PLACE[pondKey]);
  const rA = r.pick(ROUTES), rB = r.pick(ROUTES.filter((q) => q !== rA));
  v.forkA = rA.name; v.forkB = rB.name;
  const t = (s) => fill(s, v).replace(/\s+/g, ' ').trim();
  const placeOf = (at) => ({ home: world, alt: altKey, w2: w2key, w2b: w2 + '_b', w3, pond: pondKey, ice: 'ice', iceb: 'ice_b', forestb: 'forest_b', moonb: 'moon_b' })[at] || world;

  const cuts = plot.cuts.map((c) => {
    let text = r.pick(c.t === END && r() < .5 ? ENDT[dom] : c.t);
    if (text === '@e') text = ev.e;
    if (text === '@r') text = ev.r;
    text = text.replace('@e', ev.e.replace('그런데 ', ''));
    const pl = placeOf(c.at);
    // 꽃잎 바람은 남극에선 눈, 달나라에선 없음. 반딧불은 남극·달나라에 없음
    let wx = c.weather || null;
    if (wx === 'petals' && /^ice/.test(pl)) wx = 'snow';
    else if ((wx === 'petals' || wx === 'fireflies') && /^(moon|ice)/.test(pl)) wx = null;
    return { text: t(text), beat: c.b, place: pl, light: c.light, weather: wx,
      join: !!c.join, act: c.join ? c.act || 'raise' : null, clear: !!c.clear, lamp: !!c.lamp, mirror: r() < .3,
      giant: !!c.giant, baby: !!c.baby, found: c.found ? t(r.pick(c.found)) : null, play: c.play || null, nostars: !!c.nostars, fork: !!c.fork };
  });
  // 갈림길 (대부분의 이야기): 둘째 컷 뒤에 작은 동물이 나타나는 쪽. 주먹이면 숨어서 지켜보고, 손바닥이면 인사
  let choice = null;
  if (plot.choice) {
    const at = cuts[1];
    choice = { critter: null, place: at.place, light: at.light, mirror: at.mirror, giant: true,
      ask: t(r.pick(plot.choice.ask)), fist: t(r.pick(plot.choice.fist)), open: t(r.pick(plot.choice.open)) };
  } else if (r() < .8 && plot.id !== 'dream' && !plot.noChoice) {
    const at = cuts[1];
    const wetHere = /^(pond|sea)/.test(at.place), iceHere = /^ice/.test(at.place), moonHere = /^moon/.test(at.place);
    // 그곳에 있을 법한 작은 동물 (남극은 펭귄, 달나라는 없음)
    const pool = (moonHere ? [] : iceHere ? ['penguin'] : wetHere ? ['duck', 'frog', 'crab', 'turtle'] : ['hedgehog', 'squirrel', 'sparrow', 'ladybug', 'beetle'])
      .filter((a) => a !== hero && a !== friend.id);
    const critter = pool.length ? r.pick(pool) : null;
    const cv = { ...v, critter: ko(critter) };
    const ct = (x) => fill(x, cv).replace(/\s+/g, ' ').trim();
    if (critter) choice = {
      critter, place: at.place, light: at.light === 'night' ? 'dusk' : at.light, mirror: !at.mirror,
      ask: ct(r.pick([wetHere ? '그때 물가에서 첨벙, 무슨 소리가 났어요!' : iceHere ? '그때 눈 더미 뒤에서 뽀드득, 무슨 소리가 났어요!' : '그때 수풀에서 바스락, 무슨 소리가 났어요!', '어? 저기 뭔가 움직였어요!'])),
      fist: ct(r.pick(['{name:은} 꼭꼭 숨어서 살짝 지켜보았어요. 쏙 나온 건 작은 {critter}였어요!', '쉿! {name:은} 숨을 죽이고 지켜보았어요. 나타난 건 {critter}였어요.'])),
      open: ct(r.pick(['"누구니?" {name:이} 인사하자 {critter:이} 쏙 나와 반갑게 인사했어요.', '"안녕!" {name:이} 먼저 인사하자 {critter:이} 방긋 웃었어요.'])),
    };
  }
  // 성격 소개 한 줄: 첫 컷이나 둘째 컷 중 짧은 쪽에
  const pers = t(r.pick(PERSONA[dom]));
  const slot = cuts[0].beat !== 'sleep' && cuts[0].text.length + pers.length < 50 ? 0 : cuts[1].text.length + pers.length < 50 ? 1 : -1;
  if (slot >= 0) cuts[slot].text = slot === 0 ? cuts[0].text + ' ' + pers : pers + ' ' + cuts[1].text;
  // 같은 장소가 이어지면 좌우를 뒤집어 구도를 바꿈
  for (let i = 1; i < cuts.length; i++) if (cuts[i].place === cuts[i - 1].place && cuts[i].mirror === cuts[i - 1].mirror) cuts[i].mirror = !cuts[i].mirror;

  return {
    // 갈림길에서 고를 두 길: 고르면 그 길의 장면이 다음 쪽으로 들어감
    fork: plot.cuts.some((c) => c.fork) ? [rA, rB].map((q) => ({ name: q.name, text: t(q.t), beat: 'roam', place: q.at, light: q.light, weather: q.weather || null,
      play: q.play || null, join: false, act: null, mirror: false, route: q.id })) : null,
    title: t(r.pick(plot.title)), plot: plot.id, world, hero, friend: friend.id, friendName: friend.word, solo,
    event: plot.id === 'help' ? ev.id : null, move, cuts, traits, trait: dom, choice, baby,
  };
}
