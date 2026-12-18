#version 300 es
// Slowly drifting abstract backdrop: soft color fields of warm hues on the base, no
// point lights (the drop's lens would turn them into sparkles).
precision highp float;

uniform vec2 uRes;
uniform float uTime;
uniform vec3 uInk;
uniform float uLift; // the top of the base is this much lighter than its bottom
uniform vec3 uHues[5];
// The tilt sheen: centre in uv (y up) and radius in screens; warm white color and alpha.
uniform vec3 uSheen;
uniform vec4 uSheenColor;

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

  vec3 col = min(uInk * mix(1.0, uLift, uv.y), vec3(1.0));

  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    vec2 home = vec2(hash(fi + 1.3) - 0.5, hash(fi + 7.9) - 0.5) * vec2(span * 0.9, 0.9);
    vec2 drift = vec2(
      sin(uTime * (0.031 + 0.007 * fi) + fi * 2.1),
      cos(uTime * (0.026 + 0.006 * fi) + fi * 1.7)
    ) * vec2(0.22 * span, 0.18);
    float r = 0.4 + 0.14 * hash(fi + 3.3);
    float d = length(p - home - drift) / r;
    col = mix(col, uHues[i], exp(-d * d * 1.4) * 0.62);
  }

  vec2 s = vec2((uv.x - uSheen.x) * aspect, uv.y - uSheen.y) / uSheen.z;
  col += uSheenColor.rgb * uSheenColor.a * exp(-dot(s, s) * 1.6);

  outColor = vec4(col, 1.0);
}
