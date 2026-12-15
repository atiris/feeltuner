#version 300 es
// Slowly drifting abstract backdrop: soft color fields of the family hues on ink, plus a
// few faint bokeh lights that give the drop's refraction something to bend.
precision highp float;

uniform vec2 uRes;
uniform float uTime;
uniform vec3 uInk;
uniform vec3 uHues[5];

out vec4 outColor;

float hash(float n) {
  return fract(sin(n * 127.1) * 43758.5453);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float aspect = uRes.x / uRes.y;
  // Fields are laid out in a square-ish space so they stay round on any aspect.
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
  float span = max(aspect, 1.0);

  vec3 col = uInk * mix(0.8, 1.2, uv.y);

  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    vec2 home = vec2(hash(fi + 1.3) - 0.5, hash(fi + 7.9) - 0.5) * vec2(span * 0.9, 0.9);
    vec2 drift = vec2(
      sin(uTime * (0.031 + 0.007 * fi) + fi * 2.1),
      cos(uTime * (0.026 + 0.006 * fi) + fi * 1.7)
    ) * vec2(0.22 * span, 0.18);
    float r = 0.32 + 0.12 * hash(fi + 3.3);
    float d = length(p - home - drift) / r;
    col = mix(col, uHues[i], exp(-d * d * 1.4) * 0.62);
  }

  // Bokeh: out-of-focus lights with a slightly brighter rim, rising very slowly.
  for (int i = 0; i < 18; i++) {
    float fi = float(i);
    float size = mix(0.02, 0.055, hash(fi * 3.1));
    vec2 c = vec2(
      (hash(fi * 1.7) - 0.5) * span,
      fract(hash(fi * 5.3) + uTime * mix(0.002, 0.006, hash(fi * 2.9))) * 1.2 - 0.6
    );
    float d = length(p - c) / size;
    float disc = smoothstep(1.0, 0.85, d);
    float rim = smoothstep(0.6, 0.95, d) * disc;
    vec3 tint = mix(vec3(1.0, 0.95, 0.85), uHues[i % 5] * 1.6, 0.45);
    col += tint * (disc * 0.1 + rim * 0.08) * mix(0.5, 1.0, hash(fi * 9.7));
  }

  outColor = vec4(col, 1.0);
}
