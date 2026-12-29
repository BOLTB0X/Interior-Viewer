import * as THREE from "three";

import causticsVertChunk from "../shaders/CupCaustics.vert.glsl?raw";
import causticsFragChunk from "../shaders/CupCaustics.frag.glsl?raw";

const MAX_CUPS = 4;

interface CupControllerLike {
  GetLiquidState(): {
    fillLevel: number;
    liquidColor: string;
    liquidIor: number;
    causticsStrength: number;
  };
  GetEffectiveCausticsStrength(): number;
}

export type CausticsStrengthFilter = (
  obj: THREE.Object3D,
  strength: number,
) => number;

interface CausticsUniforms {
  uCausticsTime: { value: number };
  uCausticsLightDir: { value: THREE.Vector3 };
  uCausticsCupCount: { value: number };
  uCausticsCupPos: { value: THREE.Vector3[] };
  uCausticsCupColor: { value: THREE.Color[] };
  uCausticsCupParams: { value: THREE.Vector4[] };
}

function extractShaderParts(chunk: string): {
  header: string;
  body: string;
} {
  const marker = "void applyCupCaustics()";
  const idx = chunk.indexOf(marker);
  if (idx === -1) {
    return { header: chunk, body: "" };
  }
  const braceOpen = chunk.indexOf("{", idx);
  const braceClose = chunk.lastIndexOf("}");
  if (braceOpen === -1 || braceClose === -1) {
    return { header: chunk, body: "" };
  }
  return {
    header: chunk.slice(0, idx).trim(),
    body: chunk.slice(braceOpen + 1, braceClose).trim(),
  };
} // extractShaderParts

export class CupCaustics {
  private uniforms: CausticsUniforms;
  private tempWorldPos = new THREE.Vector3();
  private tempLightDir = new THREE.Vector3();
  private attachedMaterials = new Set<THREE.MeshStandardMaterial>();
  private compiledMaterials = new WeakSet<THREE.Material>();
  private strengthFilter: CausticsStrengthFilter | null = null;

  constructor() {
    this.uniforms = {
      uCausticsTime: { value: 0 },
      uCausticsLightDir: {
        value: new THREE.Vector3(0.4, 0.85, 0.35).normalize(),
      },
      uCausticsCupCount: { value: 0 },
      uCausticsCupPos: {
        value: Array.from({ length: MAX_CUPS }, () => new THREE.Vector3()),
      },
      uCausticsCupColor: {
        value: Array.from(
          { length: MAX_CUPS },
          () => new THREE.Color(0xe07a5f),
        ),
      },
      uCausticsCupParams: {
        value: Array.from(
          { length: MAX_CUPS },
          () => new THREE.Vector4(0, 0, 0.45, 1.333),
        ),
      },
    };
  } // constructor

  public SetStrengthFilter(filter: CausticsStrengthFilter | null): void {
    this.strengthFilter = filter;
  } // SetStrengthFilter

  public AttachToFloor(floorMesh: THREE.Mesh): void {
    this.AttachToReceiver(floorMesh);
  } // AttachToFloor

  public AttachToReceiver(mesh: THREE.Mesh): void {
    const materials = Array.isArray(mesh.material)
      ? mesh.material
      : [mesh.material];

    for (const material of materials) {
      if (!(material instanceof THREE.MeshStandardMaterial)) continue;
      this.AttachToReceiverMaterial(material);
    }
  } // AttachToReceiver

  public AttachToReceivers(objects: THREE.Object3D[]): void {
    for (const obj of objects) {
      obj.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;
        if (!child.receiveShadow) return;
        this.AttachToReceiver(child);
      });
    }
  } // AttachToReceivers

  public AttachToReceiverMaterial(material: THREE.MeshStandardMaterial): void {
    if (this.attachedMaterials.has(material)) return;
    this.attachedMaterials.add(material);

    if (this.compiledMaterials.has(material)) {
      material.needsUpdate = true;
      return;
    }
    this.compiledMaterials.add(material);

    const { header: fragHeader, body: fragBody } =
      extractShaderParts(causticsFragChunk);

    const prevKey = material.customProgramCacheKey?.bind(material);
    material.customProgramCacheKey = () => {
      const baseKey = prevKey ? prevKey() : material.type;
      return this.attachedMaterials.has(material)
        ? `${baseKey}-cup-caustics-v2`
        : baseKey;
    };

    const prevOnBeforeCompile = material.onBeforeCompile;
    material.onBeforeCompile = (shader, renderer) => {
      prevOnBeforeCompile?.(shader, renderer);
      if (!this.attachedMaterials.has(material)) return;

      shader.uniforms.uCausticsTime = this.uniforms.uCausticsTime;
      shader.uniforms.uCausticsLightDir = this.uniforms.uCausticsLightDir;
      shader.uniforms.uCausticsCupCount = this.uniforms.uCausticsCupCount;
      shader.uniforms.uCausticsCupPos = this.uniforms.uCausticsCupPos;
      shader.uniforms.uCausticsCupColor = this.uniforms.uCausticsCupColor;
      shader.uniforms.uCausticsCupParams = this.uniforms.uCausticsCupParams;

      if (!shader.vertexShader.includes("vCausticsWorldPos")) {
        const worldPosSnippet = `
vec4 causticsWp = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  causticsWp = instanceMatrix * causticsWp;
#endif
causticsWp = modelMatrix * causticsWp;
vCausticsWorldPos = causticsWp.xyz;`;

        shader.vertexShader = shader.vertexShader
          .replace(
            "#include <common>",
            `#include <common>\n${causticsVertChunk}`,
          )
          .replace(
            "#include <worldpos_vertex>",
            `#include <worldpos_vertex>\n${worldPosSnippet}`,
          );
      }

      if (!shader.fragmentShader.includes("applyCupCaustics")) {
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <common>", `#include <common>\n${fragHeader}`)
          .replace(
            "#include <dithering_fragment>",
            `${fragBody}\n#include <dithering_fragment>`,
          );
      }
    };

    material.needsUpdate = true;
  } // AttachToReceiverMaterial

  public Update(
    elapsedTime: number,
    directionalLight: THREE.DirectionalLight,
    objects: THREE.Object3D[],
  ): void {
    this.uniforms.uCausticsTime.value = elapsedTime;

    this.tempLightDir.copy(directionalLight.position).normalize();
    if (this.tempLightDir.y < 0.05) {
      this.tempLightDir.y = 0.05;
      this.tempLightDir.normalize();
    }
    this.uniforms.uCausticsLightDir.value.copy(this.tempLightDir);

    let count = 0;
    for (const obj of objects) {
      if (count >= MAX_CUPS) break;

      const controller = obj.userData.cupController as
        | Partial<CupControllerLike>
        | undefined;
      if (
        !controller ||
        typeof controller.GetLiquidState !== "function" ||
        typeof controller.GetEffectiveCausticsStrength !== "function"
      ) {
        continue;
      }

      const state = controller.GetLiquidState();
      const rawStrength = controller.GetEffectiveCausticsStrength();
      const strength = this.strengthFilter
        ? this.strengthFilter(obj, rawStrength)
        : rawStrength;

      if (strength <= 0) continue;

      obj.getWorldPosition(this.tempWorldPos);
      this.uniforms.uCausticsCupPos.value[count].copy(this.tempWorldPos);
      this.uniforms.uCausticsCupColor.value[count].set(state.liquidColor);
      this.uniforms.uCausticsCupParams.value[count].set(
        state.fillLevel,
        strength,
        0.52 * Math.max(obj.scale.x, obj.scale.z),
        state.liquidIor,
      );
      count++;
    } // for (const obj of objects)

    this.uniforms.uCausticsCupCount.value = count;
  } // Update

  public Dispose(): void {
    for (const material of this.attachedMaterials) {
      material.needsUpdate = true;
    }
    this.attachedMaterials.clear();
    this.strengthFilter = null;
  } // Dispose

  protected getUniforms(): CausticsUniforms {
    return this.uniforms;
  } // getUniforms
}
