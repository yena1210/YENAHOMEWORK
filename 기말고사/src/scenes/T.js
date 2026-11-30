// 타이틀 장면: 종이 무대
import { config } from '../config.js';
import { loadShader, linHex } from '../gl.js';

const SH = 'src/shaders/';

export class SceneT {
  constructor(p) {
    this.p = p;
    this.c = config.title;
    this.out = 0;
    this.show = 1;
    this.img = {};
  }

  async load() {
    const p = this.p;
    this.sh = await loadShader(p, SH + 'quad.vert', SH + 'sceneT.frag', [SH + 'lib.glsl', SH + 'textures.glsl']);
    const files = { cold: config.tex.cold, fiber: config.tex.fiber };
    for (let i = 0; i < 5; i++) files['L' + i] = `assets/processed/scenes/title_L${i}.webp`;
    await Promise.all(Object.entries(files).map(async ([k, f]) => { this.img[k] = await p.loadImage(f); }));
  }

  update() {}

  draw(T) {
    const p = this.p, sh = this.sh, c = this.c, img = this.img;
    p.shader(sh);
    sh.setUniform('uRes', [p.width * p.pixelDensity(), p.height * p.pixelDensity()]);
    sh.setUniform('uTime', T);
    for (let i = 0; i < 5; i++) sh.setUniform('uL' + i, img['L' + i]);
    sh.setUniform('uGlow', linHex(c.glow));
    sh.setUniform('uMid', linHex(c.mid));
    sh.setUniform('uEdge', linHex(c.edge));
    sh.setUniform('uInk', linHex(c.ink));
    sh.setUniform('uLamp', c.lamp);
    sh.setUniform('uLight', c.light);
    sh.setUniform('uOut', this.out);
    sh.setUniform('uShow', this.show);
    sh.setUniform('uCold', img.cold);
    sh.setUniform('uFiber', img.fiber);
    sh.setUniform('uColdS', [img.cold.width, img.cold.height]);
    sh.setUniform('uFiberS', [img.fiber.width, img.fiber.height]);
    p.rect(-p.width / 2, -p.height / 2, p.width, p.height);
  }
}
