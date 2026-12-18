#version 300 es
// The liquid field over the backdrop: colored pools blended as metaballs (smooth-min of
// circle distances, the same math as `sampleField`), mixed in OKLab, drawn as shallow
// water in the Drop's language (refraction, rim band, fresnel, highlights), plus ripple
// rings from taps and the dye of a swirl. Canvas px, y up.
precision highp float;

#define MAX_BALLS 64
#define MAX_RIPPLES 8
#define MAX_FINGERS 4

uniform sampler2D uBack;
uniform sampler2D uDye;
uniform vec2 uRes;
uniform float uTime;
uniform float uPx;        // canvas px per CSS px
uniform float uK;         // smooth-min radius, canvas px
uniform int uCount;
uniform vec4 uBall[MAX_BALLS]; // x, y, radius, stretch x
uniform vec4 uLab[MAX_BALLS];  // OKLab L (negated for faint water), a, b, stretch y
uniform int uRippleCount;
uniform vec4 uRipple[MAX_RIPPLES]; // x, y, age 0..1, reach
uniform float uDyeAmt;
uniform int uFingerCount;
uniform vec4 uFinger[MAX_FINGERS]; // x, y, radius, unused
uniform float uLight; // 1 on a light ground: a deeper contact shade, a dimmer sky in the rim

out vec4 outColor;

const vec3 LIGHT = vec3(-0.45, 0.62, 0.64);
const float MAX_CHROMA_BOOST = 3.0; // as in color.ts
const float RIM = 26.0;             // CSS px over which the surface rises to its full depth

vec3 oklabToSrgb(vec3 c) {
  vec3 lms = vec3(
    c.x + 0.3963377774 * c.y + 0.2158037573 * c.z,
    c.x - 0.1055613458 * c.y - 0.0638541728 * c.z,
    c.x - 0.0894841775 * c.y - 1.291485548 * c.z
  );
  lms = lms * lms * lms;
  vec3 lin = clamp(vec3(
    4.0767416621 * lms.x - 3.3077115913 * lms.y + 0.2309699292 * lms.z,
    -1.2684380046 * lms.x + 2.6097574011 * lms.y - 0.3413193965 * lms.z,
    -0.0041960863 * lms.x - 0.7034186147 * lms.y + 1.707614701 * lms.z
  ), 0.0, 1.0);
  return mix(12.92 * lin, 1.055 * pow(lin, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, lin));
}

vec3 backAt(vec2 px) {
  return texture(uBack, px / uRes).rgb;
}

void main() {
  vec2 frag = gl_FragCoord.xy;

  // Ripple rings bend the view outward on their crest and add a faint glint.
  vec2 disp = vec2(0.0);
  float glint = 0.0;
  for (int i = 0; i < MAX_RIPPLES; i++) {
    if (i >= uRippleCount) break;
    vec4 r = uRipple[i];
    vec2 d = frag - r.xy;
    float dist = max(length(d), 1.0);
    float age = r.z;
    float reach = r.w * (1.0 - pow(1.0 - age, 3.0));
    float x = (dist - reach) / (9.0 * uPx);
    float fade = (1.0 - age) * (1.0 - age);
    float wave = -x * exp(-x * x) * fade;
    disp += d / dist * wave * 10.0 * uPx;
    glint += max(wave, 0.0) * 0.35 + exp(-x * x) * fade * 0.05;
  }
  vec2 view = frag + disp;
  vec3 back = backAt(view) + glint * vec3(0.85, 0.92, 1.0);

  float d = 1e5;
  vec2 grad = vec2(0.0);
  vec3 labSum = vec3(0.0);
  float chromaSum = 0.0;
  float wSum = 0.0;
  float faintSum = 0.0;
  for (int i = 0; i < MAX_BALLS; i++) {
    if (i >= uCount) break;
    vec4 b = uBall[i];
    vec4 lc = uLab[i];
    vec2 s = vec2(b.w, lc.w);
    vec2 q = frag - b.xy;
    float amt = length(s);
    vec2 u = amt > 0.0 ? s / amt : vec2(0.0);
    // An egg: round ahead, the tail only slightly drawn out.
    float along = dot(q, u);
    float shrink = 1.0 / (1.0 + amt * (along > 0.0 ? 0.3 : 1.0)) - 1.0;
    vec2 p = q + u * along * shrink;
    float len = max(length(p), 1e-4);
    vec2 g = p / len;
    g += u * dot(g, u) * shrink;
    float di = len - b.z;
    float h = clamp(0.5 + 0.5 * (d - di) / uK, 0.0, 1.0);
    d = mix(d, di, h) - uK * h * (1.0 - h);
    grad = mix(grad, g, h);
    float w = exp(-clamp(di, -80.0 * uPx, 400.0 * uPx) / (uK * 0.5));
    labSum += vec3(abs(lc.x), lc.yz) * w;
    faintSum += step(lc.x, 0.0) * w;
    chromaSum += length(lc.yz) * w;
    wSum += w;
  }
  // Soap-bubble pulls: a finger ball melts into the rim of the pool it overlaps (a bulge
  // with a soft neck) and lends it no color, so the pool's own color fills the bulge.
  for (int i = 0; i < MAX_FINGERS; i++) {
    if (i >= uFingerCount) break;
    vec4 f = uFinger[i];
    vec2 q = frag - f.xy;
    float len = max(length(q), 1e-4);
    float di = len - f.z;
    float k = f.z * 0.7;
    float h = clamp(0.5 + 0.5 * (d - di) / k, 0.0, 1.0);
    d = mix(d, di, h) - k * h * (1.0 - h);
    grad = mix(grad, q / len, h);
  }

  vec3 col = back;
  float aa = 1.2;
  // Contact shade: the ground darkens just outside the liquid's edge.
  // Faint water (a tap's drops, clear pond water) stays in the background: the pools
  // with feelings are the main thing.
  float opacity = wSum > 0.0 ? mix(1.0, 0.3, faintSum / wSum) : 1.0;
  if (uCount > 0) col *= 1.0 - (1.0 - smoothstep(0.0, 12.0 * uPx, d)) * (0.16 + 0.1 * uLight) * opacity;

  if (uCount > 0 && d < aa) {
    vec3 lab = labSum / wSum;
    float c = length(lab.yz);
    float boost = c > 1e-6 ? min(chromaSum / wSum / c, MAX_CHROMA_BOOST) : 1.0;
    vec3 tint = oklabToSrgb(vec3(lab.x, lab.yz * boost));

    // A meniscus: the surface rises over the rim and is flat inside.
    float rim = RIM * uPx;
    float t = clamp(-d / rim, 0.0, 1.0);
    float hgt = sqrt(1.0 - (1.0 - t) * (1.0 - t));
    float slope = min((1.0 - t) / max(hgt, 0.12), 5.0);
    vec2 ng = normalize(grad + 1e-5);
    // Shimmer: a slow, faint wave pattern on the flat surface.
    vec2 css = frag / uPx;
    vec2 shimmer = vec2(
      sin(css.x * 0.045 + uTime * 1.3 + 2.0 * sin(css.y * 0.031 + uTime * 0.7)),
      cos(css.y * 0.05 - uTime * 1.1 + 2.0 * sin(css.x * 0.023 - uTime * 0.5))
    ) * 0.05;
    vec3 n = normalize(vec3(ng * slope * 0.8 + shimmer * hgt, 1.0));

    // Looking through shallow water: the backdrop bends at the rim, with dispersion.
    vec2 bend = n.xy * rim * 1.6;
    vec3 seen = vec3(
      backAt(view - bend * 0.96).r,
      backAt(view - bend).g,
      backAt(view - bend * 1.04).b
    );
    // The water carries its color: thin at the rim, deeper inside.
    float depth = 0.55 + 0.35 * hgt;
    vec3 body = mix(seen, seen * (0.45 + tint * 1.15), depth);
    body = mix(body, tint, 0.28 + 0.12 * hgt);

    vec3 L = normalize(LIGHT);
    // Band just inside the rim where light escapes sideways.
    float band = smoothstep(0.1, 0.45, t) * (1.0 - smoothstep(0.45, 0.95, t));
    body *= 1.0 - band * 0.14;
    // Caustic: light gathered on the side away from the light.
    float away = pow(max(dot(ng, -normalize(L.xy)), 0.0), 1.5);
    body += tint * 0.22 * away * smoothstep(0.2, 0.6, t) * (1.0 - smoothstep(0.6, 1.0, t));

    float fres = 0.02 + 0.98 * pow(1.0 - n.z, 5.0);
    vec3 sky = mix(vec3(0.32, 0.36, 0.46), vec3(0.88, 0.93, 1.0), clamp(n.y * 0.5 + 0.55, 0.0, 1.0));
    sky *= 1.0 - 0.2 * uLight;
    body = mix(body, sky, fres * 0.5);
    float hair = (1.0 - smoothstep(0.0, 0.12, t)) * smoothstep(-0.02, 0.03, t);
    body += sky * hair * (0.1 + 0.22 * max(dot(ng, normalize(L.xy)), 0.0));
    float spec = pow(max(dot(n, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 160.0);
    float sheen = pow(max(dot(n, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 18.0);
    body += vec3(1.0) * spec * 1.1 + vec3(0.92, 0.96, 1.0) * sheen * 0.12;

    col = mix(col, body, (1.0 - smoothstep(-aa, aa, d)) * opacity);
  }

  if (uDyeAmt > 0.0) {
    vec4 dye = texture(uDye, frag / uRes);
    col = mix(col, dye.rgb, clamp(dye.a * uDyeAmt, 0.0, 0.8));
  }

  outColor = vec4(col, 1.0);
}
