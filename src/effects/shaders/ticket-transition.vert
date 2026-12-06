#version 300 es
precision highp float;

layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec2 aUv;

uniform vec3 uPosition;
uniform vec3 uRotation;
uniform vec3 uSeparation;
uniform vec3 uStubRotation;
uniform vec2 uFit;
uniform float uScale;

out vec3 vNormal;
out vec3 vWorld;
out vec2 vUv;
out float vFace;

vec3 rotate(vec3 p, vec3 angle) {
  vec3 c = cos(angle);
  vec3 s = sin(angle);
  p.yz = mat2(c.x, s.x, -s.x, c.x) * p.yz;
  p.xz = mat2(c.y, -s.y, s.y, c.y) * p.xz;
  p.xy = mat2(c.z, s.z, -s.z, c.z) * p.xy;
  return p;
}

void main() {
  vec3 hinge = vec3(0.52, 0.0, 0.0);
  vec3 piece = hinge + rotate(aPosition - hinge, uStubRotation) + uSeparation;
  vec3 world = rotate(piece * uScale, uRotation) + uPosition;
  float depth = 5.5 - world.z;
  gl_Position = vec4(world.xy * uFit * 2.65, depth - 2.5, depth);

  vNormal = rotate(rotate(aNormal, uStubRotation), uRotation);
  vWorld = world;
  vUv = aUv;
  vFace = aNormal.z;
}
