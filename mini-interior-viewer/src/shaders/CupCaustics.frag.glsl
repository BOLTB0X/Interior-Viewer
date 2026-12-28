#define MAX_CAUSTICS_CUPS 4

varying vec3 vCausticsWorldPos;
uniform float uCausticsTime;
uniform vec3 uCausticsLightDir;
uniform int uCausticsCupCount;
uniform vec3 uCausticsCupPos[MAX_CAUSTICS_CUPS];
uniform vec3 uCausticsCupColor[MAX_CAUSTICS_CUPS];
uniform vec4 uCausticsCupParams[MAX_CAUSTICS_CUPS]; // x: fill, y: strength, z: radius, w: ior

// Point-to-segment distance on XZ so the glow follows the stretched shadow tail
float distToSegmentXZ(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b - a;
  float lenSq = max(dot(ab, ab), 1e-5);
  float t = clamp(dot(p - a, ab) / lenSq, 0.0, 1.0);
  vec2 closest = a + ab * t;
  return length(p - closest);
}

void applyCupCaustics() {
  vec3 lightRay = normalize(uCausticsLightDir);
  float denom = max(lightRay.y, 0.22);

  vec3 bleedAccum = vec3(0.0);
  float shadowLift = 0.0;

  for (int i = 0; i < MAX_CAUSTICS_CUPS; i++) {
    if (i >= uCausticsCupCount) break;

    vec3 cupPos = uCausticsCupPos[i];
    vec4 params = uCausticsCupParams[i];
    float fill = clamp(params.x, 0.0, 1.0);
    float strength = params.y;
    float radius = max(params.z, 0.12);

    // 빈 컵에서 붉은 틴트가 번지지 않도록 fill 기준으로 게이트
    float liquidGate = smoothstep(0.005, 0.15, fill);
    if (strength <= 0.001 || liquidGate <= 0.001) continue;

    float ior = max(params.w, 1.0);
    float glassFactor = clamp((ior - 1.0) * 1.4, 0.0, 1.0);
    float glassGate = smoothstep(0.05, 0.5, strength) * (1.0 - liquidGate * 0.65);

    float cupHeight = max(cupPos.y + 0.85 - vCausticsWorldPos.y, 0.0);
    vec2 baseXZ = cupPos.xz;
    vec2 shadowTipXZ = cupPos.xz - lightRay.xz * (cupHeight / denom);

    float segDist = distToSegmentXZ(vCausticsWorldPos.xz, baseXZ, shadowTipXZ);
    float widthRadius = radius * mix(0.65, 1.02, fill);
    float footprint = smoothstep(widthRadius * 1.15, widthRadius * 0.25, segDist);
    float coreGlow = exp(-pow(segDist / max(widthRadius * 0.72, 0.05), 2.0));
    float mask = clamp(footprint * 0.65 + coreGlow * 0.55, 0.0, 1.0);

    vec3 tint = uCausticsCupColor[i];
    float intensity = mask * liquidGate * strength * 0.45;
    vec3 glassBleed = tint * mask * glassFactor * glassGate * 0.14;

    bleedAccum += tint * intensity + glassBleed;
    shadowLift = max(
      shadowLift,
      mask * liquidGate * min(strength, 1.0) * 0.22 + mask * glassGate * 0.06
    );

    vec2 axis = shadowTipXZ - baseXZ;
    float len = max(length(axis), 1e-4);
    vec2 dir = axis / len;
    vec2 rel = vCausticsWorldPos.xz - baseXZ;
    float u = dot(rel, dir) / len;                        // 그림자 길이 방향
    float v = dot(rel, vec2(-dir.y, dir.x)) / widthRadius; // 폭 방향

    float curve = 0.75 * sqrt(clamp((0.8 - u) / 0.8, 0.0, 1.0));
    float lines = exp(-pow((abs(v) - curve) * 12.0, 2.0)); // 모이는 두 곡선
    float focus = exp(-pow((u - 0.75) * 6.0, 2.0) - v * v * 20.0); // 초점
    float ribs = 0.7 + 0.3 * pow(abs(cos(v * 14.0)), 4.0); // 세로 결
    float range = smoothstep(0.0, 0.15, u) * (1.0 - smoothstep(0.8, 0.95, u));
  }

  // 기존 그림자 위에 과도하게 뜨지 않도록 완만하게 합성
  gl_FragColor.rgb = mix(gl_FragColor.rgb, max(gl_FragColor.rgb, bleedAccum * 0.85), clamp(shadowLift + length(bleedAccum) * 0.35, 0.0, 0.65));
  gl_FragColor.rgb += bleedAccum * 0.35;
}