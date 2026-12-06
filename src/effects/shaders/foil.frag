#version 300 es
precision highp float;
uniform vec2 uSize;
uniform vec2 uPointer;
out vec4 color;

float hash(vec2 point) {
  return fract(sin(dot(point, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  vec2 light = vec2(0.58, 0.53) + uPointer * vec2(0.36, -0.33);
  vec2 delta = (uv - light) * vec2(1.05, 1.35);
  float glare = exp(-dot(delta, delta) * 8.5);
  float folds = uv.x * 1.6 + uv.y * 0.68
    + 0.24 * sin(uv.y * 7.0 - uv.x * 4.0) + dot(uPointer, vec2(0.59, 0.31));
  float bands = pow(0.5 + 0.5 * sin(folds * 17.0), 6.0);
  vec3 spectrum = 0.52 + 0.48 * cos(6.283 * (folds * 0.67 + vec3(0.02, 0.48, 0.73)));
  vec2 flakes = uv * vec2(545.0, 365.0);
  float grain = hash(floor(flakes));
  float angle = hash(floor(flakes) + 15.0);
  float alignment = 0.5 + 0.5 * cos(angle * 6.283 + folds * 6.0);
  float spark = pow(alignment, 22.0) * step(0.74, grain) * glare;
  float film = (0.16 + 0.48 * bands) * glare;
  vec3 violet = vec3(0.25, 0.07, 0.55);
  vec3 iridescence = mix(violet, spectrum, 0.58);
  vec3 highlight = mix(iridescence, vec3(0.94, 0.84, 1.0), min(0.87, spark * 0.9));
  color = vec4(highlight, clamp(film * 0.54 + spark * 0.37 + grain * 0.026, 0.0, 0.84));
}
