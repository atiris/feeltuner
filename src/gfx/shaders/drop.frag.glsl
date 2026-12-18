#version 300 es
// Composite pass: the backdrop plus the drop, a round, slightly flattened lens of clear
// water that refracts what lies behind it. All drop math runs in "drop units": the
// fragment's offset from the drop center divided by the radius (y up).
precision highp float;

uniform sampler2D uBack;
uniform vec2 uRes;
uniform vec2 uCenter;   // canvas px, y up
uniform float uRadius;  // canvas px
uniform vec2 uScale;    // spring squash: x and y scale
uniform vec2 uLean;     // apex lean toward the pointer, drop units
uniform float uFlatten; // 0 round .. 0.4 clearly resting on a surface
uniform float uRefract; // lens strength; above 1 the view through the drop flips
uniform vec3 uTint;     // mood color
uniform float uTintAmt; // how much of it the water carries
uniform vec3 uPigments[4];
uniform vec2 uGather; // stream count and final approach
uniform vec3 uStream[12]; // centres and radii in units of Misty's radius
uniform vec3 uColor[12];
uniform vec2 uOrbit[4]; // angle and opacity per stream
uniform vec4 uAbsorb; // incoming feeling colour and strength
uniform float uTile; // side of the transparent foreground tile, or zero for the lab
uniform float uVisible; // 0 hides the drop, 1 shows it
uniform float uLight; // 1 on a light ground: the shadow carries the shape, the rim darkens

out vec4 outColor;

const vec3 LIGHT = vec3(-0.45, 0.62, 0.64);
const float DOME = 0.85;
// Half vector of the specular, steeper than LIGHT's: the glint lands near the rim
// (q ~ (-0.44, 0.61)) instead of over the face.
const vec3 SPEC_H = vec3(-0.566, 0.781, 1.0);

// Maps drop units into the space where the drop's outline is the unit circle.
vec2 shapeSpace(vec2 p) {
  p -= uLean * clamp(p.y + 1.0, 0.0, 2.0) * 0.5; // the apex leans, the base stays put
  p /= uScale;
  // Flatter underneath than on top: a drop resting, never sagging into a tail.
  float fy = 1.0 + uFlatten * mix(1.4, 0.3, smoothstep(-0.9, 0.9, p.y));
  return vec2(p.x, p.y * fy);
}

float heightAt(vec2 p) {
  vec2 q = shapeSpace(p);
  return DOME * sqrt(max(1.0 - dot(q, q), 0.0));
}

vec3 normalAt(vec2 p) {
  const float e = 0.004;
  float dx = heightAt(p + vec2(e, 0.0)) - heightAt(p - vec2(e, 0.0));
  float dy = heightAt(p + vec2(0.0, e)) - heightAt(p - vec2(0.0, e));
  return normalize(vec3(-dx, -dy, 2.0 * e));
}

vec3 backAt(vec2 px) {
  return texture(uBack, px / uRes).rgb;
}

// Soft ellipse around c with radii r, rotated by a (radians): 1 inside, fading out.
float blob(vec2 q, vec2 c, vec2 r, float a, float edge) {
  vec2 d = q - c;
  d = mat2(cos(a), -sin(a), sin(a), cos(a)) * d;
  return 1.0 - smoothstep(1.0 - edge, 1.0, length(d / r));
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  if (uTile > 0.0) frag += uCenter - vec2(uTile * 0.5);
  vec3 back = uTile > 0.0 ? vec3(0.0) : backAt(frag);
  vec2 p = (frag - uCenter) / uRadius;
  bool glassSurface = uTile > 0.0 || uGather.x > 0.0;
  vec3 dye = vec3(0.0);
  float concentration = 0.0;
  float radius = uRadius;
  vec2 center = uCenter;
  if (uGather.x > 0.0) {
    // One continuous surface. At coincidence sum(r_i^2) = 1, exactly the
    // resting glass. The more colours share a point, the clearer it becomes.
    float density = 0.0;
    float dyeWeight = 0.0;
    float squares = 0.0;
    vec2 moment = vec2(0.0);
    for (int i = 0; i < 12; ++i) {
      if (float(i) >= uGather.x) break;
      vec3 stream = uStream[i];
      vec2 delta = p - stream.xy;
      float w = stream.z * stream.z / max(dot(delta, delta), 0.00001);
      density += w;
      moment += w * stream.xy;
      // Use a wider kernel for pigment than for the silhouette. No saturated
      // pinpoints survive at the centres when the streams meet.
      float pigment = w / (1.0 + w);
      dyeWeight += pigment;
      squares += pigment * pigment;
      dye += pigment * uColor[i];
    }
    if (density < 0.19) { outColor = vec4(back, 1.0); return; }
    vec2 origin = moment / density;
    center += origin * uRadius;
    vec2 offset = p - origin;
    float distanceToSurface = inversesqrt(density);
    p = offset * distanceToSurface / max(length(offset), 0.0001);
    radius *= clamp(length(offset) / distanceToSurface, 0.2, 1.0);
    dye /= dyeWeight;
    concentration = 0.88 * squares / (dyeWeight * dyeWeight) * (1.0 - uGather.y);
  }
  if (uVisible <= 0.0 || dot(p, p) > 5.0) {
    outColor = uTile > 0.0 ? vec4(0.0) : vec4(back, 1.0);
    return;
  }

  vec3 L = normalize(LIGHT);
  vec2 q = shapeSpace(p);
  float r = length(q);

  // Ground under the drop: a soft shadow cast away from the light and a tight contact
  // shade right at the rim. Misty is clear water: only a faint, short shadow close to him.
  float rShadow = length(shapeSpace(p + L.xy * (glassSurface ? 0.04 : 0.16) + vec2(0.0, glassSurface ? 0.03 : 0.06)));
  float shadow = glassSurface
    ? (1.0 - smoothstep(0.9, 1.22, rShadow)) * (0.07 + 0.04 * uLight)
    : (1.0 - smoothstep(0.7, 1.7, rShadow)) * (0.22 + 0.1 * uLight);
  float contact = glassSurface ? 0.0 : (1.0 - smoothstep(1.0, 1.1, r)) * (0.12 + 0.06 * uLight);
  vec3 ground = back * (1.0 - (shadow + contact) * uVisible);

  if (uGather.x > 0.0) ground = back * (1.0 - shadow);
  float aa = (glassSurface ? 0.7 : 1.3) / radius;
  float mask = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, r);
  if (mask <= 0.0) {
    outColor = uTile > 0.0 ? vec4(0.0, 0.0, 0.0, shadow + contact) : vec4(ground, 1.0);
    return;
  }

  vec3 n = normalAt(p);
  float h = heightAt(p) / DOME;

  vec3 col;
  if (glassSurface) {
    // Frosted glass samples only the liquid backdrop, never the UI beneath the dock.
    vec2 sampleAt = center - q * radius * 0.78;
    vec2 blur = vec2(0.38 * radius, 0.0);
    vec3 glass = 0.25 * (backAt(sampleAt + blur) + backAt(sampleAt - blur)
      + backAt(sampleAt + blur.yx) + backAt(sampleAt - blur.yx));
    vec3 base = mix(glass, vec3(0.86, 0.94, 1.0), 0.28);
    // Twist a broad head into a long tapered tail. Work in Cartesian coordinates
    // so the curved ribbon stays continuous when it turns through a full circle.
    float twist = 3.9 * (r - 0.35);
    vec2 flow = mat2(cos(twist), sin(twist), -sin(twist), cos(twist)) * q;
    for (int i = 0; i < 4; i++) {
      float fade = uOrbit[i].y;
      if (fade <= 0.001) continue;
      vec2 axis = vec2(cos(uOrbit[i].x), sin(uOrbit[i].x));
      float side = dot(flow, vec2(-axis.y, axis.x));
      float width = mix(0.35, 0.12, smoothstep(0.26, 0.96, r));
      float ribbon = exp(-side * side / (width * width));
      ribbon *= smoothstep(-0.15, 0.22, dot(flow, axis)) * (1.0 - smoothstep(0.65, 0.99, r));
      base = mix(base, uPigments[i], 0.46 * fade * ribbon);
    }
    base = mix(base, dye, concentration);
    base = mix(base, uAbsorb.rgb, uAbsorb.a);
    col = base * (0.66 + 0.23 * h + 0.22 * max(dot(n, L), 0.0));
    col += vec3(0.16) * smoothstep(0.0, 0.08, length(uLean))
      * (1.0 - smoothstep(0.0, 0.85, length(q - 5.0 * uLean)));
  } else {
    // Lens: look through the drop along the bent normal; a touch of dispersion per channel.
    vec2 bend = n.xy * uRadius * uRefract;
    col = vec3(
      backAt(frag - bend * 0.975).r,
      backAt(frag - bend).g,
      backAt(frag - bend * 1.025).b
    );
    // Water is never a perfect lens: a slight blur, growing toward the rim, keeps sharp
    // pool edges seen through it soft instead of a pasted-on sticker.
    float bl = uRadius * (0.025 + 0.06 * r);
    vec2 at = frag - bend;
    col = col * 0.5 + 0.125 * (backAt(at + vec2(bl, 0.0)) + backAt(at - vec2(bl, 0.0)) +
      backAt(at + vec2(0.0, bl)) + backAt(at - vec2(0.0, bl)));
    // The backdrop is soft, so the lens sharpens what it sees: the faint differences from
    // the average of the surroundings grow, the pools and color fields read as a small
    // flipped picture. Strong differences (a pool next to the drop) and the far view near
    // the rim are left nearly as they are, so they never turn neon or into hard slivers.
    float rr = uRadius * 1.6;
    vec3 mean = 0.25 * (backAt(uCenter + vec2(rr, 0.0)) + backAt(uCenter - vec2(rr, 0.0)) +
      backAt(uCenter + vec2(0.0, rr)) + backAt(uCenter - vec2(0.0, rr)));
    vec3 delta = col - mean;
    float gain = mix(1.9, 1.0, smoothstep(0.06, 0.25, length(delta)));
    gain = mix(gain, 1.1, smoothstep(0.7, 0.98, r));
    col = max(mean + delta * gain, 0.0);
    // The lens gathers a little light and makes colors slightly more vivid.
    float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
    col = max(mix(vec3(luma), col, 1.12), 0.0) * (1.1 + 0.1 * h);

    // Water carries a thin film of the mood color, deeper where it is thicker.
    col *= mix(vec3(1.0), 0.4 + uTint, uTintAmt * (0.3 + 0.5 * h));
  }

  // The band just inside the rim where light escapes sideways reads darker.
  float band = smoothstep(0.72, 0.96, r) * (1.0 - smoothstep(0.96, 1.0, r));
  if (!glassSurface) col *= 1.0 - band * 0.18;

  // Inner caustic: light focused through the drop pools on the side away from the light.
  vec2 dir = q / max(r, 1e-4);
  float away = pow(max(dot(dir, -normalize(L.xy)), 0.0), 1.6);
  float caustic = smoothstep(0.38, 0.84, r) * (1.0 - smoothstep(0.84, 0.98, r)) * away;
  // Screened, not added: over a bright view (a pool seen through the drop) it cannot clip.
  vec3 glow = (vec3(0.9, 0.95, 1.0) * 0.18 + uTint * (0.2 + uTintAmt * 0.3)) * caustic;
  col = 1.0 - (1.0 - min(col, 1.0)) * (1.0 - min(glow, 1.0));

  // Fresnel rim reflecting a pale sky above, dimmer below.
  float fres = 0.02 + 0.98 * pow(1.0 - clamp(n.z, 0.0, 1.0), 5.0);
  vec3 sky = mix(vec3(0.32, 0.36, 0.46), vec3(0.88, 0.93, 1.0), clamp(n.y * 0.5 + 0.55, 0.0, 1.0));
  sky *= 1.0 - 0.25 * uLight;
  if (!glassSurface) col = mix(col, sky, fres * 0.55);
  // A hairline of light right at the edge, brightest toward the light, defines the outline.
  float hair = smoothstep(0.93, 0.985, r) * (1.0 - smoothstep(0.985, 1.0, r));
  if (glassSurface) {
    float edge = (1.0 - r) * radius;
    vec3 rimColor = mix(vec3(1.0), vec3(0.3, 0.3, 0.38), 0.5 * uLight);
    col = mix(col, rimColor, 0.34 * (1.0 - smoothstep(0.5, 1.45, edge)));
  } else col += sky * hair * (0.12 + 0.2 * max(dot(dir, normalize(L.xy)), 0.0));

  // A soft window crescent along the upper-left rim with a small specular inside it, plus
  // a soft secondary highlight low on the far side; they ride along with squash and lean.
  // Both upper lights stay above r ~ 0.7, clear of the kids-mode eyes (around y 0.23).
  float window = blob(q, vec2(-0.4, 0.68), vec2(0.2, 0.055), 0.53, 0.7);
  float spec = pow(max(dot(n, normalize(SPEC_H)), 0.0), 260.0);
  float soft = blob(q, vec2(0.4, -0.5), vec2(0.3, 0.1), 0.62, 0.9);
  col += vec3(1.0) * (window * 0.45 + spec * 0.8) + vec3(0.92, 0.96, 1.0) * soft * 0.2;

  outColor = uTile > 0.0
    ? vec4(col * mask, mix(shadow + contact, 1.0, mask))
    : vec4(mix(ground, col, mask * uVisible), 1.0);
}
