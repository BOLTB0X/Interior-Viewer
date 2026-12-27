// https://catlikecoding.com/unity/tutorials/custom-srp/directional-lights/
#ifndef LIGHT_GLSL
#define LIGHT_GLSL

#include "Surface.glsl"

#ifndef MAX_DIRECTIONAL_LIGHT_COUNT
  #define MAX_DIRECTIONAL_LIGHT_COUNT 2
#endif
#ifndef MAX_POINT_LIGHT_COUNT
  #define MAX_POINT_LIGHT_COUNT 16
#endif
#ifndef MAX_SPOT_LIGHT_COUNT
  #define MAX_SPOT_LIGHT_COUNT 16
#endif

struct Light {
  vec3 color;
  vec3 direction;
  float attenuation;
};

uniform int uDirectionalLightCount;
uniform vec3 uDirectionalLightColors[MAX_DIRECTIONAL_LIGHT_COUNT];
uniform vec3 uDirectionalLightDirections[MAX_DIRECTIONAL_LIGHT_COUNT];

uniform int uPointLightCount;
uniform vec4 uPointLightPositions[MAX_POINT_LIGHT_COUNT]; // xyz: pos, w: 1 / range^2
uniform vec3 uPointLightColors[MAX_POINT_LIGHT_COUNT];

uniform int uSpotLightCount;
uniform vec4 uSpotLightPositions[MAX_SPOT_LIGHT_COUNT]; // xyz: pos, w: 1 / range^2
uniform vec3 uSpotLightColors[MAX_SPOT_LIGHT_COUNT];
uniform vec4 uSpotLightDirections[MAX_SPOT_LIGHT_COUNT]; // xyz: dir, w: cosOuter

int GetDirectionalLightCount() {
  return min(uDirectionalLightCount, MAX_DIRECTIONAL_LIGHT_COUNT);
}

int GetPointLightCount() {
  return min(uPointLightCount, MAX_POINT_LIGHT_COUNT);
}

int GetSpotLightCount() {
  return min(uSpotLightCount, MAX_SPOT_LIGHT_COUNT);
}

Light GetDirectionalLight(int index, Surface surfaceWS, float shadowAttenuation) {
  Light light;
  light.color = uDirectionalLightColors[index];
  light.direction = normalize(uDirectionalLightDirections[index]);
  light.attenuation = shadowAttenuation;
  return light;
}

Light GetPointLight(int index, Surface surfaceWS) {
  Light light;
  vec3 ray = uPointLightPositions[index].xyz - surfaceWS.position;
  float distanceSqr = max(dot(ray, ray), 0.00001);
  float rangeFade = clamp(1.0 - distanceSqr * uPointLightPositions[index].w, 0.0, 1.0);
  light.direction = ray * inversesqrt(distanceSqr);
  light.color = uPointLightColors[index];
  light.attenuation = (rangeFade * rangeFade) / distanceSqr;
  return light;
}

Light GetSpotLight(int index, Surface surfaceWS) {
  Light light;
  vec3 ray = uSpotLightPositions[index].xyz - surfaceWS.position;
  float distanceSqr = max(dot(ray, ray), 0.00001);
  float rangeFade = clamp(1.0 - distanceSqr * uSpotLightPositions[index].w, 0.0, 1.0);
  light.direction = ray * inversesqrt(distanceSqr);
  float coneCos = dot(-light.direction, normalize(uSpotLightDirections[index].xyz));
  float outerCos = uSpotLightDirections[index].w;
  float coneFade = clamp((coneCos - outerCos) / max(1.0 - outerCos, 0.001), 0.0, 1.0);
  light.color = uSpotLightColors[index];
  light.attenuation = (rangeFade * rangeFade) * coneFade / distanceSqr;
  return light;
}

#endif