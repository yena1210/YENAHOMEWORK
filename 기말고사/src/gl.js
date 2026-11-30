// 셰이더 불러오기와 색 변환

const head = '#version 300 es\nprecision highp float;\n';

async function text(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error('셰이더를 못 읽음: ' + url);
  return r.text();
}

// frag 앞에 parts(공통 파일)를 붙인다
export async function loadShader(p, vert, frag, parts = []) {
  const [vs, fs, ...ps] = await Promise.all([text(vert), text(frag), ...parts.map(text)]);
  return p.createShader(vs, head + ps.join('\n') + '\n' + fs);
}

export function hex(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255);
}

export function lin(c) {
  return c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
}

export const linHex = (h) => lin(hex(h));

// 목표 색이 되도록 흡수 계수 계산 (밀도 1 기준)
export function absorb(target, paper) {
  const t = linHex(target), p = linHex(paper);
  return t.map((v, i) => -Math.log(Math.max(v / p[i], 1e-4)));
}
