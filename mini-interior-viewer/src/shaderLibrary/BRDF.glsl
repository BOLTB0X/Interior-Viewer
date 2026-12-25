// https://catlikecoding.com/unity/tutorials/custom-srp/directional-lights/
#ifndef BRDF_GLSL
#define BRDF_GLSL

#include "Surface.glsl"

#ifndef MIN_REFLECTIVITY
  #define MIN_REFLECTIVITY 0.04
#endif

struct BRDF {
  vec3 diffuse;
  vec3 specular;
  float roughness;
  float perceptualRoughness;
  float fresnel;
};

float Square(float x) {
  return x * x;
}

float Pow4(float x) {
  float x2 = x * x;
  return x2 * x2;
}

float OneMinusReflectivity(float metallic) {
  float range = 1.0 - MIN_REFLECTIVITY;
  return range - metallic * range;
} // OneMinusReflectivity

BRDF GetBRDF(Surface surface, bool applyAlphaToDiffuse) {
  BRDF brdf;
  float oneMinusReflectivity = OneMinusReflectivity(surface.metallic);

  brdf.diffuse = surface.color * oneMinusReflectivity;
  if (applyAlphaToDiffuse) {
    brdf.diffuse *= surface.alpha;
  }

  brdf.specular = mix(vec3(MIN_REFLECTIVITY), surface.color, surface.metallic);
  brdf.perceptualRoughness = clamp(1.0 - surface.smoothness, 0.0, 1.0);
  float r = brdf.perceptualRoughness * brdf.perceptualRoughness;
  brdf.roughness = max(r, 0.04);
  brdf.fresnel = clamp(surface.smoothness + 1.0 - oneMinusReflectivity, 0.0, 1.0);
  return brdf;
} // GetBRDF

float SpecularStrength(Surface surface, BRDF brdf, Light light) {
  vec3 h = normalize(light.direction + surface.viewDirection);
  float nh2 = Square(clamp(dot(surface.normal, h), 0.0, 1.0));
  float lh2 = Square(clamp(dot(light.direction, h), 0.0, 1.0));
  float r2 = Square(brdf.roughness);
  float d2 = Square(nh2 * (r2 - 1.0) + 1.00001);
  float normalization = brdf.roughness * 4.0 + 2.0;
  return r2 / (d2 * max(0.1, lh2) * normalization);
} // SpecularStrength

vec3 DirectBRDF(Surface surface, BRDF brdf, Light light) {
  return SpecularStrength(surface, brdf, light) * brdf.specular + brdf.diffuse;
} // DirectBRDF

vec3 IndirectBRDF(Surface surface, BRDF brdf, vec3 diffuse, vec3 specular) {
  float ndotv = clamp(dot(surface.normal, surface.viewDirection), 0.0, 1.0);
  float fresnelStrength = surface.fresnelStrength * Pow4(1.0 - ndotv);
  vec3 reflection = specular * mix(brdf.specular, vec3(brdf.fresnel), fresnelStrength);
  reflection /= (brdf.roughness * brdf.roughness + 1.0);
  return (diffuse * brdf.diffuse + reflection) * surface.occlusion;
} // IndirectBRDF

#endif