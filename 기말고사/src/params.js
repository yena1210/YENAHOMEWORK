// URL 옵션: ?debug ?mock ?demo ?still=상태&t=진행률 (비교안: &sky=a|b &ink=ink|black)
const q = new URLSearchParams(location.search);

const num = (v, d) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : d;
};

export const params = {
  debug: q.has('debug'),
  mock: q.has('mock'),
  demo: q.has('demo'),
  still: q.get('still'),
  t: Math.min(1, Math.max(0, num(q.get('t'), 0))),
  sky: q.get('sky') || 'a',
  ink: q.get('ink') || 'black',
  moon: q.get('moon') || 'a',
  castle: q.get('castle') === '1',
  scene: q.get('scene'),
  mockFile: q.get('mockfile'),
  keypointOnly: q.has('kponly'),
  animal: q.get('animal'),
  train: q.has('train'),
  name: q.get('name'),
  world: q.get('world'),
  plot: q.get('plot'),
  forget: q.get('forget'),
  reset: q.has('reset'),     // ?reset : 도감(친구들)과 별 조각을 모두 지움 (손 모양 학습은 남김)
  fresh: q.has('fresh'),
  mute: q.has('mute'),       // 소리 끔
  nofriend: q.has('nofriend'),
  loopwalk: q.has('loopwalk'),
  anim: q.get('anim'),           // 비교용: 동물 움직임 rig | puppet
  play: q.get('play'),           // 검수용: 둘째 쪽에 이 손 놀이 (fireflies|bubbles|fog|pat)   // 검수용: 걷는 장면을 되풀이   // 검수용: 친구 만들기 쪽 없이 바로 동화
  friendAnimal: q.get('friend'), // 검수용: 친구 동물을 이걸로
  bloom: q.has('bloom') ? num(q.get('bloom'), null) : null,   // 검수용: 참여 컷 색 번짐 진행(0~1) 고정     // ?scene=D&fresh : 마지막 친구 쪽을 '새로 실림'으로   // ?forget=이름 : 도감에서 그 이름을 지움
  seed: q.has('seed') ? parseInt(q.get('seed'), 10) : null,
  page: q.has('page') ? parseInt(q.get('page'), 10) || 0 : 0,     // 손 그림자 학습 모드   // 검수용: 판정 대신 이 동물로
  freeze: q.has('freeze') ? parseInt(q.get('freeze'), 10) || 0 : null,   // ?mock에서 한 프레임 고정 (탄생 검사용)
};
