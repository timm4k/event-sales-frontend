#version 300 es
precision highp float;

in vec3 vNormal;
in vec3 vWorld;
in vec2 vUv;
in float vFace;
uniform sampler2D uPrint;
uniform float uPhase;
uniform float uVariant;
uniform vec3 uStock, uStockHighlight, uInk;
out vec4 color;

float grain(vec2 point) {
  vec3 p = fract(vec3(point.xyx) * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

void main() {
  vec3 n = normalize(vNormal);
  vec3 eye = normalize(vec3(0.0, 0.0, 5.5) - vWorld);
  vec3 light = normalize(vec3(-2.0 + uPhase * 4.0, 2.6, 3.5) - vWorld);
  vec3 halfVector = normalize(eye + light);
  float gloss = max(0.0, dot(n, halfVector));
  float rim = pow(1.0 - max(0.0, dot(n, eye)), 2.6);

  float crosswise = vUv.x * 1.45 - vUv.y * 0.63;
  float clouds = sin(crosswise * 5.5 + sin(vUv.y * 8.0)) * 0.5 + 0.5;
  vec3 stock = mix(uStock, uStockHighlight, clouds);
  stock = mix(stock, uStockHighlight, uVariant * 0.16);

  float fringe = crosswise * 1.95 + dot(n, halfVector) * 2.8;
  vec3 diffraction = 0.53 + 0.47 * cos(6.283 * (fringe + vec3(0.05, 0.39, 0.67)));
  vec3 film = mix(vec3(0.65, 0.29, 0.99), diffraction, 0.47);
  vec2 cell = floor(vUv * vec2(315.0, 165.0));
  float flake = grain(cell);
  float sparkle = step(0.982, flake) * pow(gloss, 4.0) * abs(vFace);
  float foilBand = pow(0.5 + 0.5 * cos(fringe * 6.283), 5.0);
  float softbox = pow(gloss, 8.0) * (0.28 + 0.36 * clouds);
  float reflection = softbox + 0.13 * foilBand * max(0.32, gloss);
  float lamination = smoothstep(0.72, 1.0, abs(vFace));

  vec3 ink = texture(uPrint, vUv).rgb;
  vec3 surface = stock * (0.76 + 0.25 * max(0.0, dot(n, light)));
  surface += film * reflection + vec3(0.88, 0.69, 1.0) * sparkle;
  surface += vec3(0.42, 0.15, 0.77) * rim * 0.37;
  surface += (flake - 0.5) * 0.033;
  surface = mix(surface + vec3(0.10, 0.04, 0.27), surface, lamination);
  surface = mix(surface, mix(uInk, vec3(1.0), gloss * 0.16), ink.r * smoothstep(0.72, 1.0, vFace));
  color = vec4(clamp(surface, 0.0, 1.0), 1.0);
}
