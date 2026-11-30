// B 장면: 수채 하늘 + 실루엣 숲
import { config } from '../config.js';
import { params } from '../params.js';
import { loadShader, linHex } from '../gl.js';

const SH = 'src/shaders/';

export class SceneB {
  constructor(p) {
    this.p = p;
    this.sc = config.sceneB.forest;
    this.img = {};
    this.skyFb = null;
    this.skyKey = '';
    this.drain = 0;
    this.show = 1;
  }

  async load() {
    const p = this.p, sc = this.sc;
    this.sh = await loadShader(p, SH + 'quad.vert', SH + 'sceneB.frag', [SH + 'lib.glsl', SH + 'textures.glsl']);
    const suf = params.castle ? '' : '_nocastle';
    const files = {
      cold: config.tex.cold,
      fiber: config.tex.fiber,
      layers: sc.layers.replace('.webp', suf + '.webp'),
      frame: sc.frame.replace('.webp', suf + '.webp'),
      moon: sc.moon.img,
    };
    for (const [k, f] of Object.entries(files)) this.img[k] = await p.loadImage(f);
  }

  update() {}

  draw(T) {
    const p = this.p, sky = this.sc.sky[params.sky] || this.sc.sky.a;
    // 하늘은 바뀔 때만 한 번 굽는다
    if (!this.skyFb) this.skyFb = p.createFramebuffer({ format: p.UNSIGNED_BYTE });
    if (params.sky !== this.skyKey) {
      this.skyFb.begin();
      this.pass(0, T, sky);
      this.skyFb.end();
      this.skyKey = params.sky;
    }
    this.pass(1, T, sky);
  }

  pass(n, T, sky) {
    const p = this.p, sh = this.sh, img = this.img, sc = this.sc;
    p.shader(sh);
    sh.setUniform('uPass', n);
    if (n === 1) sh.setUniform('uSkyTex', this.skyFb);
    sh.setUniform('uRes', [p.width * p.pixelDensity(), p.height * p.pixelDensity()]);
    sh.setUniform('uTime', T);
    sh.setUniform('uLayers', img.layers);
    sh.setUniform('uFrame', img.frame);
    sh.setUniform('uCold', img.cold);
    sh.setUniform('uFiber', img.fiber);
    sh.setUniform('uColdS', [img.cold.width, img.cold.height]);
    sh.setUniform('uFiberS', [img.fiber.width, img.fiber.height]);
    sh.setUniform('uPaper', linHex(config.paper));
    sh.setUniform('uInk', linHex(sc.ink[params.ink] || sc.ink.ink));
    sh.setUniform('uSky0', linHex(sky[0]));
    sh.setUniform('uSky1', linHex(sky[1]));
    sh.setUniform('uSky2', linHex(sky[2]));
    sh.setUniform('uDepth', sc.tint);
    sh.setUniform('uGlow', sc.glow);
    sh.setUniform('uSway', [...sc.sway, 0, 0]);
    sh.setUniform('uWashB', [...sc.wash, 0]);
    const mp = sc.moon.pos[params.moon] || sc.moon.pos.a;
    sh.setUniform('uMoon', img.moon);
    sh.setUniform('uMoonR', [mp[0], mp[1], sc.moon.size, sc.moon.glow]);
    sh.setUniform('uWarm', linHex(sc.warm));
    sh.setUniform('uDrain', n === 1 ? this.drain : 0);
    sh.setUniform('uShow', n === 1 ? this.show : 1);
    p.rect(-p.width / 2, -p.height / 2, p.width, p.height);
  }
}
