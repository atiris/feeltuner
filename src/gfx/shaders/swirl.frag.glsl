#version 300 es
// One step of the swirl: dye advected (semi-Lagrangian) by an analytic vortex with a
// little turbulence, plus two orbiting splats that pour color in at the start. Runs at
// a low resolution; no pressure solve, the flow is divergence-light by construction.
precision highp float;

uniform sampler2D uDye;
uniform vec2 uRes;      // dye target px
uniform vec2 uCenter;   // dye px, y up
uniform float uRadius;  // dye px
uniform float uSpin;    // rad/s at the core
uniform float uDt;
uniform float uTime;
uniform vec3 uColor[2];
uniform float uInject;  // 0..1 share of splat color mixed in this step

out vec4 outColor;

vec2 velocity(vec2 p) {
  vec2 d = p - uCenter;
  float f = exp(-dot(d, d) / (uRadius * uRadius));
  vec2 v = vec2(-d.y, d.x) * uSpin * f + d * 0.4 * f;
  v += vec2(sin(p.y * 0.21 + uTime * 2.3), cos(p.x * 0.19 - uTime * 1.9)) * uRadius * 0.45 * f;
  return v;
}

void main() {
  vec2 p = gl_FragCoord.xy;
  // Midpoint back-trace keeps the spiral arms crisp at this low resolution.
  vec2 mid = p - velocity(p) * uDt * 0.5;
  vec4 dye = texture(uDye, (p - velocity(mid) * uDt) / uRes);
  for (int k = 0; k < 2; k++) {
    float ang = uTime * uSpin * 0.8 + float(k) * 3.14159265;
    vec2 c = uCenter + vec2(cos(ang), sin(ang)) * uRadius * 0.4;
    vec2 dc = (p - c) / (uRadius * 0.24);
    float g = exp(-dot(dc, dc)) * uInject;
    dye = mix(dye, vec4(uColor[k], 1.0), g);
  }
  outColor = dye;
}
