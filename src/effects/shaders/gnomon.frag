#version 300 es
precision highp float;
out vec4 fragColor;
uniform vec2 iResolution, iMouse, iLag;
uniform float iTime, iEnergy, iIntro;
uniform vec3 uBgColor, uColorA, uColorB, uColorC, uColorD;
uniform float uScale, uSpeed, uAngle, uSweep, uDrift;
uniform float uSourceFar, uSourceSoft, uSourceStretch, uRing, uKeyAmt, uFloorAmt;
uniform float uRadiusA, uRadiusB, uSpread, uContact, uDecay, uShadowAmt;
uniform float uGrain, uGrainAnim, uDither, uVignette, uEdgeCrush;
uniform float uPointerRadius, uPointerShadow, uGlow, uParallax;

float hash1(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec3 ramp4(float t) {
  vec3 color = mix(uColorA, uColorB, smoothstep(0.0, 0.38, t));
  color = mix(color, uColorC, smoothstep(0.34, 0.74, t));
  return mix(color, uColorD, smoothstep(0.70, 1.0, t));
}

float shade(vec2 point, vec2 center, float radius, vec2 direction, vec2 normal) {
  float along = dot(point - center, direction);
  float across = dot(point - center, normal);
  float width = max(1e-3, radius + uSpread * max(0.0, along));
  float penumbra = exp(-(across * across) / (width * width));
  float contact = smoothstep(-uContact, uContact, along);
  float falloff = exp(-max(0.0, along) * uDecay);
  return penumbra * contact * falloff * (radius / width);
}

float houseGrain(vec2 pixel) {
  uvec2 q = uvec2(pixel) * uvec2(1597334677u, 3812015801u)
    + uint(floor(iTime * 24.0 * uGrainAnim)) * 2654435769u;
  uint n = q.x ^ q.y;
  n = n * 1664525u + 1013904223u;
  n ^= n >> 16u;
  n *= 2246822519u;
  n ^= n >> 13u;
  float a = float(n & 0xffffu) / 65535.0;
  n *= 3266489917u;
  n ^= n >> 16u;
  return a + float(n & 0xffffu) / 65535.0 - 1.0;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * iResolution) / iResolution.y * uScale;
  vec2 mouse = iMouse * uScale;
  vec2 point = uv - mouse * uParallax;
  vec2 lag = iLag - mouse * uParallax;
  float time = iTime * uSpeed;

  float angle = uAngle + sin(time * 0.13) * uSweep;
  vec2 direction = vec2(cos(angle), sin(angle));
  vec2 normal = vec2(-direction.y, direction.x);
  vec2 sourceDelta = point + direction * uSourceFar;
  float sourceDistance = length(vec2(dot(sourceDelta, direction) / max(0.05, uSourceStretch), dot(sourceDelta, normal))) - uRing;
  float lit = uKeyAmt * exp(-sourceDistance * sourceDistance / max(1e-4, uSourceSoft * uSourceSoft)) + uFloorAmt;

  vec2 first = vec2(sin(time * 0.19) * 0.5, cos(time * 0.23) * 0.34) + vec2(-0.3, 0.15) * uDrift;
  vec2 second = vec2(cos(time * 0.27 + 2.4) * 0.45, sin(time * 0.17 + 1.2) * 0.4) + vec2(0.4, -0.2) * uDrift;
  float shadow = shade(point, first, uRadiusA, direction, normal)
    + shade(point, second, uRadiusB, direction, normal)
    + shade(point, lag, uPointerRadius, direction, normal) * uPointerShadow * iIntro;
  lit *= 1.0 - uShadowAmt * clamp(shadow, 0.0, 1.0);

  vec2 delta = point - lag;
  lit += exp(-dot(delta, delta) / max(1e-4, uPointerRadius * uPointerRadius * 6.0)) * uGlow * (0.4 + 0.6 * iEnergy) * iIntro;

  vec3 color = ramp4(clamp(lit, 0.0, 1.0));
  color = mix(color, uBgColor, 0.16 * dot(uv, uv));
  vec2 edge = abs(gl_FragCoord.xy / iResolution * 2.0 - 1.0);
  color *= 1.0 - uEdgeCrush * smoothstep(0.35, 1.0, max(edge.x, edge.y));
  color *= 1.0 - uVignette * dot(uv, uv);
  if (uGrain > 0.0) {
    float luminance = clamp(dot(color, vec3(0.299, 0.587, 0.114)), 0.0, 1.0);
    color += houseGrain(gl_FragCoord.xy) * uGrain * mix(1.0, 4.0 * luminance * (1.0 - luminance), 0.6);
  }
  color += (hash1(gl_FragCoord.xy) + hash1(gl_FragCoord.xy + 17.0) - 1.0) / 255.0 * uDither;
  fragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
