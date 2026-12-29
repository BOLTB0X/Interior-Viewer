import * as THREE from "three";
import { CupCaustics } from "./CupCaustics";
import glassCausticsFragChunk from "../shaders/GlassCaustics.frag.glsl?raw";

interface CupLiquidState {
  fillLevel: number;
  liquidColor: string;
  liquidIor: number;
  causticsStrength: number;
}

interface CupControllerLike {
  GetLiquidState(): CupLiquidState;
  GetEffectiveCausticsStrength(): number;
}

interface MaterialLookup {
  getMaterialByThreeMaterial(
    mat: THREE.Material,
  ):
    | { name: string; savedSettings?: { causticsStrength?: number } }
    | undefined;
  getCausticsStrength?(mat: THREE.Material): number;
  isGlassMaterial?(mat: THREE.Material): boolean;
}

interface GlassCausticsOptions {
  materialManager?: MaterialLookup;
  glassMaterialNames?: Set<string>;
}

const MAX_PROXY_POOL = 16;

export class GlassCaustics extends CupCaustics {
  private readonly materialManager?: MaterialLookup;
  private readonly glassNames: Set<string>;
  private readonly attachedGlassMaterials = new WeakSet<THREE.Material>();
  private readonly box = new THREE.Box3();
  private readonly sphere = new THREE.Sphere();
  private readonly tempBlendColor = new THREE.Color();
  private readonly proxyPool: THREE.Object3D[] = [];
  private readonly proxyStates: CupLiquidState[] = [];
  private readonly proxyStrengths: number[] = [];
  private readonly activeSources: THREE.Object3D[] = [];

  constructor(options: GlassCausticsOptions = {}) {
    super();
    this.materialManager = options.materialManager;
    this.glassNames =
      options.glassMaterialNames ?? new Set(["Glass Clear", "Blue Glass"]);

    for (let i = 0; i < MAX_PROXY_POOL; i++) {
      const state: CupLiquidState = {
        fillLevel: 0,
        liquidColor: "#ffffff",
        liquidIor: 1.52,
        causticsStrength: 0,
      };
      const proxy = new THREE.Object3D();
      proxy.userData.isGlassCausticsProxy = true;
      proxy.userData.cupController = {
        GetLiquidState: () => state,
        GetEffectiveCausticsStrength: () => this.proxyStrengths[i] ?? 0,
      } satisfies CupControllerLike;

      this.proxyStates.push(state);
      this.proxyStrengths.push(0);
      this.proxyPool.push(proxy);
    }

    this.SetStrengthFilter((obj, strength) => {
      if (obj.userData.isGlassCausticsProxy) return strength;
      return this.findShellGlassMaterial(obj) ? strength : 0;
    });
  } // constructor

  public AttachToGlassMaterial(material: THREE.Material): void {
    if (
      !(material instanceof THREE.MeshStandardMaterial) &&
      !(material instanceof THREE.MeshPhysicalMaterial)
    ) {
      return;
    }
    if (this.attachedGlassMaterials.has(material)) return;
    this.attachedGlassMaterials.add(material);

    const uniforms = this.getUniforms();
    const prevKey = material.customProgramCacheKey?.bind(material);
    material.customProgramCacheKey = () =>
      `${prevKey ? prevKey() : material.type}-glass-caustics-v1`;

    const prevOnBeforeCompile = material.onBeforeCompile;
    material.onBeforeCompile = (shader, renderer) => {
      prevOnBeforeCompile?.(shader, renderer);

      shader.uniforms.uCausticsTime = uniforms.uCausticsTime;
      shader.uniforms.uCausticsLightDir = uniforms.uCausticsLightDir;
      shader.uniforms.uCausticsCupCount = uniforms.uCausticsCupCount;
      shader.uniforms.uCausticsCupPos = uniforms.uCausticsCupPos;
      shader.uniforms.uCausticsCupColor = uniforms.uCausticsCupColor;
      shader.uniforms.uCausticsCupParams = uniforms.uCausticsCupParams;

      if (!shader.vertexShader.includes("vCausticsWorldPos")) {
        shader.vertexShader = shader.vertexShader
          .replace(
            "#include <common>",
            `#include <common>
varying vec3 vCausticsWorldPos;
varying vec3 vCausticsWorldNormal;`,
          )
          .replace(
            "#include <worldpos_vertex>",
            `#include <worldpos_vertex>
vec4 gCausticsWp = vec4(transformed, 1.0);
vec3 gCausticsWn = objectNormal;
#ifdef USE_INSTANCING
  gCausticsWp = instanceMatrix * gCausticsWp;
  #ifdef USE_INSTANCING_N
    gCausticsWn = mat3(instanceMatrix) * gCausticsWn;
  #endif
#endif
gCausticsWp = modelMatrix * gCausticsWp;
vCausticsWorldPos = gCausticsWp.xyz;
vCausticsWorldNormal = normalize(mat3(modelMatrix) * gCausticsWn);`,
          );
      }

      if (!shader.fragmentShader.includes("applyGlassCausticsCupBleed")) {
        shader.fragmentShader = shader.fragmentShader
          .replace(
            "#include <common>",
            `#include <common>\n${glassCausticsFragChunk}`,
          )
          .replace(
            "#include <dithering_fragment>",
            "applyGlassCausticsCupBleed();\n#include <dithering_fragment>",
          );
      }
    };

    material.needsUpdate = true;
  } // AttachToGlassMaterial

  public AttachToGlasses(objects: THREE.Object3D[]): void {
    for (const obj of objects) {
      obj.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;
        const mats = Array.isArray(child.material)
          ? child.material
          : [child.material];
        for (const mat of mats) {
          if (!mat) continue;
          if (this.isGlassMaterial(mat)) {
            this.AttachToGlassMaterial(mat);
          }
        }
      });
    }
  } // AttachToGlasses

  public AttachToSceneReceivers(
    objects: THREE.Object3D[],
    extraRoots: THREE.Object3D[] = [],
  ): void {
    const roots = [...extraRoots, ...objects];
    for (const root of roots) {
      root.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;
        if (!child.receiveShadow) return;

        const mats = Array.isArray(child.material)
          ? child.material
          : [child.material];
        for (const mat of mats) {
          if (!(mat instanceof THREE.MeshStandardMaterial)) continue;
          if (this.isGlassMaterial(mat)) continue;
          this.AttachToReceiverMaterial(mat);
        }
      });
    }
  } // AttachToSceneReceivers

  public UpdateGlasses(
    elapsedTime: number,
    directionalLight: THREE.DirectionalLight,
    objects: THREE.Object3D[],
  ): void {
    this.activeSources.length = 0;
    let poolIdx = 0;

    for (const obj of objects) {
      const shellGlass = this.findShellGlassMaterial(obj);
      const shellStrength = shellGlass
        ? this.readMaterialCausticsStrength(shellGlass)
        : 0;

      const controller = obj.userData.cupController as
        | Partial<CupControllerLike>
        | undefined;
      const hasCupController =
        !!controller &&
        typeof controller.GetLiquidState === "function" &&
        typeof controller.GetEffectiveCausticsStrength === "function";

      if (hasCupController) {
        if (!shellGlass || shellStrength <= 0) continue;
        if (poolIdx >= MAX_PROXY_POOL) continue;

        const liquidState = controller.GetLiquidState!();
        const liquidStrength = controller.GetEffectiveCausticsStrength!();
        const combinedStrength = shellStrength * 0.6 + liquidStrength;

        const proxy = this.proxyPool[poolIdx];
        const proxyState = this.proxyStates[poolIdx];
        obj.getWorldPosition(proxy.position);
        proxy.scale.copy(obj.scale);

        proxyState.fillLevel = liquidState.fillLevel;
        proxyState.liquidIor = liquidState.liquidIor;
        proxyState.liquidColor = this.blendColorHex(
          liquidState.liquidColor,
          shellGlass.color,
          liquidState.fillLevel > 0.005 ? 0.18 : 0.85,
        );
        proxyState.causticsStrength = combinedStrength;
        this.proxyStrengths[poolIdx] = combinedStrength;

        this.activeSources.push(proxy);
        poolIdx++;
        continue;
      }

      if (!shellGlass || shellStrength <= 0) continue;
      if (poolIdx >= MAX_PROXY_POOL) continue;

      this.box.setFromObject(obj);
      if (this.box.isEmpty()) continue;
      this.box.getBoundingSphere(this.sphere);

      const proxy = this.proxyPool[poolIdx];
      const proxyState = this.proxyStates[poolIdx];
      proxy.position.copy(this.sphere.center);
      proxy.scale.setScalar(Math.max(this.sphere.radius, 0.25) / 0.52);

      proxyState.fillLevel = 0.2;
      proxyState.liquidColor = `#${shellGlass.color.getHexString()}`;
      proxyState.liquidIor = shellGlass.ior ?? 1.52;
      proxyState.causticsStrength = shellStrength;
      this.proxyStrengths[poolIdx] = shellStrength;

      this.activeSources.push(proxy);
      poolIdx++;
    }

    this.Update(elapsedTime, directionalLight, this.activeSources);
  } // UpdateGlasses

  private isGlassMaterial(mat: THREE.Material): boolean {
    if (typeof this.materialManager?.isGlassMaterial === "function") {
      return this.materialManager.isGlassMaterial(mat);
    }
    if (!(mat instanceof THREE.MeshPhysicalMaterial)) return false;

    const entry = this.materialManager?.getMaterialByThreeMaterial(mat);
    const isNamedGlass =
      (entry && this.glassNames.has(entry.name)) ||
      this.glassNames.has(mat.name);
    const isTransmissiveGlass = mat.transmission > 0.2;

    return Boolean(isNamedGlass || isTransmissiveGlass);
  } // isGlassMaterial

  private readMaterialCausticsStrength(mat: THREE.Material): number {
    if (typeof this.materialManager?.getCausticsStrength === "function") {
      return this.materialManager.getCausticsStrength(mat);
    }
    const entry = this.materialManager?.getMaterialByThreeMaterial(mat);
    return entry?.savedSettings?.causticsStrength ?? 0;
  } // readMaterialCausticsStrength

  private blendColorHex(
    liquidHex: string,
    glassColor: THREE.Color,
    glassWeight: number,
  ): string {
    this.tempBlendColor.set(liquidHex);
    this.tempBlendColor.lerp(
      glassColor,
      THREE.MathUtils.clamp(glassWeight, 0, 1),
    );
    return `#${this.tempBlendColor.getHexString()}`;
  } // blendColorHex

  private findShellGlassMaterial(
    object: THREE.Object3D,
  ): THREE.MeshPhysicalMaterial | null {
    let found: THREE.MeshPhysicalMaterial | null = null;
    object.traverse((child) => {
      if (found || !(child instanceof THREE.Mesh)) return;
      if (child.userData.keepOwnMaterial) return;

      const mat = Array.isArray(child.material)
        ? child.material[0]
        : child.material;
      if (!(mat instanceof THREE.MeshPhysicalMaterial)) return;

      if (this.isGlassMaterial(mat)) {
        found = mat;
      }
    });
    return found;
  } // findShellGlassMaterial
}
