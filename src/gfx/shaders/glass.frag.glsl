#version 300 es
// The glass map: water droplets on the glass, drawn once whenever they change and read
// by the field pass. Each drop is a small lens with an irregular outline, heavier at the
// bottom and drawn out upward while it slides. Per pixel of the drop that covers it most:
// rg = where the lens looks (offset / reach, 0.5 = none), b = signed light (0.5 = none;
// below darkens the band, above adds the warm rim, caustic and specular), a = how much
// the drop replaces what lies behind it. Canvas px, y up.
precision highp float;

#define MAX_GLASS 64

uniform float uPx;    // canvas px per CSS px
uniform float uReach; // the largest lens offset, canvas px
uniform int uGlassCount;
uniform vec4 uGlass[MAX_GLASS]; // x, y, radius, floor(stretch * 100) + seed * 0.99
uniform vec2 uLook; // the look's cover (how much a drop replaces) and light strength

out vec4 outColor;

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec4 best = vec4(0.5, 0.5, 0.5, 0.0);
  for (int i = 0; i < MAX_GLASS; i++) {
    if (i >= uGlassCount) break;
    vec4 g = uGlass[i];
    float r = g.z;
    vec2 q = frag - g.xy;
    float stretch = floor(g.w) / 100.0;
    if (abs(q.x) > r * 1.3 || q.y < -r * 1.3 || q.y > r * (1.3 + 3.0 * stretch)) continue;
    float seed = fract(g.w) / 0.99 * 6.2832;
    vec2 p = vec2(q.x * (1.0 + stretch * 0.4), q.y > 0.0 ? q.y / (1.0 + stretch * 3.0) : q.y);
    float len = length(p);
    float a = atan(p.y, p.x);
    float rr = r * (1.0 + 0.06 * sin(2.0 * a + seed) + 0.04 * sin(3.0 * a + seed * 2.7) - 0.07 * sin(a));
    float e = len - rr;
    // Unobtrusive: the drop only partly replaces what lies behind it.
    float cover = clamp(0.5 - e, 0.0, 1.0) * uLook.x;
    if (cover <= best.a) continue;
    float u = clamp(len / rr, 0.0, 1.0);
    vec2 dir = len > 1e-3 ? p / len : vec2(0.0);
    // A lens: a flipped, wider view of what lies around the drop.
    vec2 off = -q * 3.6 + vec2(0.0, r * 0.6);
    // Dark band inside the edge, deeper at the bottom where the light bends away.
    float light = -smoothstep(0.6, 1.0, u) * (0.14 + 0.08 * max(-dir.y, 0.0));
    // A warm rim of light on the upper left.
    float lit = max(dot(dir, vec2(-0.6, 0.8)), 0.0);
    light += smoothstep(0.78, 0.95, u) * (1.0 - smoothstep(0.95, 1.0, u)) * lit * 0.18;
    // Caustic low inside: the light the drop gathers.
    vec2 cq = p / rr - vec2(0.12, -0.5);
    light += exp(-dot(cq, cq) * 10.0) * 0.08;
    // A dim specular, only on the larger drops.
    vec2 sq = p / rr - vec2(-0.32, 0.42);
    light += exp(-dot(sq, sq) * 70.0) * 0.12 * smoothstep(7.0, 10.0, r / uPx);
    best = vec4(clamp(off / uReach, -1.0, 1.0) * 0.5 + 0.5, clamp(light * uLook.y, -0.5, 0.5) + 0.5, cover);
  }
  outColor = best;
}
