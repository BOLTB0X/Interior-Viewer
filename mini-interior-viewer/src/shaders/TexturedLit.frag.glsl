precision highp float;

varying vec2 vUv;
varying vec3 vWorldPos;
varying vec3 vNormalWS;

uniform vec3 uCameraPos;
uniform sampler2D uBaseMap;
uniform vec4 uBaseMap_ST;
uniform sampler2D uNormalMap;
uniform vec4 uNormalMap_ST;
uniform float uNormalScale;
uniform sampler2D uHeightMap;
uniform vec4 uHeightMap_ST;
uniform float uParallaxStrength;
uniform sampler2D uMetallicMap;
uniform vec4 uMetallicMap_ST;
uniform float uMetallic;
uniform sampler2D uRoughnessMap;
uniform vec4 uRoughnessMap_ST;
uniform float uSmoothness;
uniform sampler2D uOcclusionMap;
uniform vec4 uOcclusionMap_ST;
uniform float uOcclusionStrength;
uniform sampler2D uEmissionMap;
uniform vec4 uEmissionMap_ST;
uniform vec3 uEmissionColor;
uniform vec4 uBaseColor;
uniform float uCutoff;
uniform vec3 uLightDirWS;
uniform vec3 uLightColor;
uniform float uDirShadowAttenuation;

vec2 TransformTex(vec2 uv, vec4 st) {
  return uv * st.xy + st.zw;
}

void main() {
  vec2 uv = vUv;
  vec3 normalWS = normalize(vNormalWS);

  vec3 normalMapSample =
    texture2D(uNormalMap, TransformTex(uv, uNormalMap_ST)).xyz * 2.0 - 1.0;
  normalMapSample.xy *= uNormalScale;
  normalMapSample = normalize(normalMapSample);

  vec3 up = abs(normalWS.y) < 0.999
    ? vec3(0.0, 1.0, 0.0)
    : vec3(1.0, 0.0, 0.0);
  vec3 tangentWS = normalize(cross(up, normalWS));
  vec3 bitangentWS = normalize(cross(normalWS, tangentWS));
  normalWS = normalize(
    tangentWS * normalMapSample.x +
    bitangentWS * normalMapSample.y +
    normalWS * normalMapSample.z
  );

  vec4 baseSample =
    texture2D(uBaseMap, TransformTex(uv, uBaseMap_ST)) * uBaseColor;

  float metallic = clamp(
    texture2D(uMetallicMap, TransformTex(uv, uMetallicMap_ST)).r * uMetallic,
    0.0,
    1.0
  );
  float roughnessTexture = clamp(
    texture2D(uRoughnessMap, TransformTex(uv, uRoughnessMap_ST)).r,
    0.0,
    1.0
  );
  float smoothness = clamp((1.0 - roughnessTexture) * uSmoothness, 0.0, 1.0);
  float roughness = max((1.0 - smoothness) * (1.0 - smoothness), 0.04);

  float aoTexture =
    texture2D(uOcclusionMap, TransformTex(uv, uOcclusionMap_ST)).r;
  float ao = mix(1.0, aoTexture, uOcclusionStrength);

  vec3 viewDirection = normalize(uCameraPos - vWorldPos);
  vec3 lightDirection = normalize(uLightDirWS);
  vec3 halfDirection = normalize(lightDirection + viewDirection);

  float diffuseAmount = max(dot(normalWS, lightDirection), 0.0);
  float specularAmount = pow(
    max(dot(normalWS, halfDirection), 0.0),
    mix(256.0, 8.0, roughness)
  );

  vec3 dielectricDiffuse = baseSample.rgb * (1.0 - max(metallic, 0.04));
  vec3 specularColor = mix(vec3(0.04), baseSample.rgb, metallic);
  vec3 directionalLight =
    uLightColor *
    diffuseAmount *
    uDirShadowAttenuation;

  vec3 litColor =
    (dielectricDiffuse + specularColor * specularAmount) *
    uLightColor *
    diffuseAmount *
    uDirShadowAttenuation;
  litColor *= ao;

  vec3 emission =
    texture2D(uEmissionMap, TransformTex(uv, uEmissionMap_ST)).rgb *
    uEmissionColor;
  litColor += emission;

  gl_FragColor = vec4(litColor, baseSample.a);
}
