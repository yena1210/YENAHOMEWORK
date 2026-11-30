// 깊이 그림용: 그림을 모양(알파)만 남기고 한 가지 밝기로 (실루엣 동화)
precision highp float;
in vec2 vTex;
out vec4 fragColor;
uniform sampler2D uImg;
uniform float uVal;      // 깊이 (1 = 가장 가까움)
void main() {
  float a = texture(uImg, vTex).a;
  fragColor = vec4(vec3(uVal) * a, a);
}
