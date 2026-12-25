varying vec2 vUv;
varying vec3 vWorldPos;
varying vec3 vNormalWS;

void main() {
  vec4 worldPosition = modelMatrix * vec4(position, 1.0);
  vWorldPos = worldPosition.xyz;
  vUv = uv;

  mat3 normalMatrixWS = mat3(modelMatrix);
  vNormalWS = normalize(normalMatrixWS * normal);

  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
