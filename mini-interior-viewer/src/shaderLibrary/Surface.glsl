// https://catlikecoding.com/unity/tutorials/custom-srp/directional-lights/
#ifndef SURFACE_GLSL
#define SURFACE_GLSL

struct Surface {
  vec3 position;
  vec3 normal;
  vec3 interpolatedNormal;
  vec3 viewDirection;
  vec3 color;
  float alpha;
  float metallic;
  float occlusion;
  float smoothness;
  float depth;
  float dither;
  float fresnelStrength;
};

#endif