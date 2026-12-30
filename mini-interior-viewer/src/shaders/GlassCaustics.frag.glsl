// GlassCaustics.frag.glsl
uniform vec3 uCausticsLightDir;
uniform int  uCausticsCupCount;

uniform vec3 uCausticsCupPos[4];
uniform vec3 uCausticsCupColor[4];
uniform vec4 uCausticsCupParams[4]; // x: fill, y: strength, z: radius, w: ior

varying vec3 vCausticsWorldPos;
varying vec3 vCausticsWorldNormal;

void applyGlassCausticsCupBleed() {
  vec3 lightDir = normalize(uCausticsLightDir);
  vec3 nWorld = normalize(vCausticsWorldNormal);
  float backLight = clamp(dot(-nWorld, lightDir), 0.0, 1.0);
  vec3 cupBleed = vec3(0.0);

  for (int i = 0; i < 4; i++) {
    if (i >= uCausticsCupCount) break;
    float fill = clamp(uCausticsCupParams[i].x, 0.0, 1.0);
    float strength = uCausticsCupParams[i].y;
    float radius = max(uCausticsCupParams[i].z, 0.12);
    float iorFactor = clamp((uCausticsCupParams[i].w - 1.0) * 1.4, 0.0, 1.0);

    float effectiveFill = max(fill, iorFactor * 0.25);
    if (strength <= 0.001 || effectiveFill <= 0.005) continue;

    float d = length(vCausticsWorldPos.xz - uCausticsCupPos[i].xz);
    float radial = smoothstep(radius * 1.4, radius * 0.2, d);
    float bottomMask = 1.0 - smoothstep(0.0, 0.65, max(vCausticsWorldPos.y - uCausticsCupPos[i].y, 0.0));
    float mask = radial * (0.35 + 0.65 * bottomMask) * (0.25 + 0.75 * backLight);
    cupBleed += uCausticsCupColor[i] * mask * effectiveFill * strength * 0.22;
  }
  gl_FragColor.rgb += cupBleed;
}