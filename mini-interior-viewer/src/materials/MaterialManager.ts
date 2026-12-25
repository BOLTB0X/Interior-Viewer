import * as THREE from "three";

export type MaterialShader = "Standard" | "Lit";

export interface MaterialAsset {
  name: string;
  path: string;
  url: string;
}

export interface SceneMaterial {
  id: string;
  name: string;
  shader: MaterialShader;
  material: THREE.MeshStandardMaterial;
  texturePath: string | null;
  textureAssetName: string | null;

  savedSettings: MaterialSettings;
}

export interface MaterialSettings {
  name: string;
  shader: MaterialShader;
  color: string;
  metalness: number;
  roughness: number;
  texturePath: string | null;
  textureAssetName: string | null;
  metallicMapPath: string | null;
  metallicMapAssetName: string | null;
  roughnessMapPath: string | null;
  roughnessMapAssetName: string | null;
  normalMapPath: string | null;
  normalMapAssetName: string | null;
  aoMapPath: string | null;
  aoMapAssetName: string | null;
  displacementMapPath: string | null;
  displacementMapAssetName: string | null;
  normalScale: number;
  aoIntensity: number;
  displacementScale: number;
  tileX: number;
  tileY: number;
}

const textureModules = import.meta.glob("../assets/**/*.{png,jpg,jpeg,webp}", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

export class MaterialManager {
  private materials = new Map<string, SceneMaterial>();
  private textureLoader = new THREE.TextureLoader();
  private defaultMaterialId: string;

  constructor() {
    this.defaultMaterialId = this.createMaterial("Default").id;
  }

  public getAssets(): MaterialAsset[] {
    return Object.entries(textureModules)
      .filter(
        ([path]) => !/(camera|Light|icons?|vite|typescript)\./i.test(path),
      )
      .map(([path, url]) => ({
        name: path.split("/").pop() ?? path,
        path,
        url,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  } // getAssets

  public getAssetsByKind(
    kind: "base" | "metallic" | "roughness" | "normal" | "ao" | "displacement",
  ): MaterialAsset[] {
    const patterns: Record<typeof kind, RegExp> = {
      base: /(Color|Base|Albedo)/i,
      metallic: /(Metal|Metalness)/i,
      roughness: /Roughness/i,
      normal: /Normal/i,
      ao: /(AmbientOcclusion|AO)/i,
      displacement: /(Displacement|Height)/i,
    };
    return this.getAssets().filter((asset) => patterns[kind].test(asset.name));
  }

  public getMaterials(): SceneMaterial[] {
    return Array.from(this.materials.values());
  } // getMaterials

  public getMaterial(id: string): SceneMaterial | undefined {
    return this.materials.get(id);
  } // getMaterial

  public isDefaultMaterial(id: string): boolean {
    return id === this.defaultMaterialId;
  }

  public getDefaultMaterial(): SceneMaterial | undefined {
    return this.materials.get(this.defaultMaterialId);
  }

  public initializeDefaultFromObject(object: THREE.Object3D): SceneMaterial | undefined {
    const defaultMaterial = this.getDefaultMaterial();
    if (!defaultMaterial) return undefined;

    let sourceMaterial: THREE.MeshStandardMaterial | null = null;
    object.traverse((child) => {
      if (
        sourceMaterial === null &&
        child instanceof THREE.Mesh &&
        child.material instanceof THREE.MeshStandardMaterial
      ) {
        sourceMaterial = child.material;
      }
    });

    if (sourceMaterial) {
      const source = sourceMaterial as THREE.MeshStandardMaterial;
      const settings: MaterialSettings = {
        ...defaultMaterial.savedSettings,
        color: `#${source.color.getHexString()}`,
        metalness: source.metalness,
        roughness: source.roughness,
      };
      defaultMaterial.savedSettings = settings;
      this.applySettings(defaultMaterial, settings);
    }

    this.assignToObject(defaultMaterial.id, object);
    return defaultMaterial;
  }

  public createMaterial(
    name: string,
    shader: MaterialShader = "Standard",
  ): SceneMaterial {
    const id = crypto.randomUUID();

    const material = new THREE.MeshStandardMaterial({
      name,
      color: 0xffffff,
      roughness: 0.5,
      metalness: 0,
    });

    const sceneMaterial: SceneMaterial = {
      id,
      name,
      shader,
      material,
      texturePath: null,
      textureAssetName: null,

      savedSettings: {
        name,
        shader,
        color: "#ffffff",
        metalness: 0,
        roughness: 0.5,
        texturePath: null,
        textureAssetName: null,
        metallicMapPath: null,
        metallicMapAssetName: null,
        roughnessMapPath: null,
        roughnessMapAssetName: null,
        normalMapPath: null,
        normalMapAssetName: null,
        aoMapPath: null,
        aoMapAssetName: null,
        displacementMapPath: null,
        displacementMapAssetName: null,
        normalScale: 1,
        aoIntensity: 1,
        displacementScale: 0.1,
        tileX: 1,
        tileY: 1,
      },
    };

    this.materials.set(id, sceneMaterial);
    return sceneMaterial;
  } // createMaterial

  public renameMaterial(id: string, name: string): boolean {
    const sceneMaterial = this.materials.get(id);
    if (!sceneMaterial || name.trim().length === 0) return false;
    sceneMaterial.name = name.trim();
    sceneMaterial.material.name = name.trim();
    return true;
  } // renameMaterial

  public setTexture(id: string, asset: MaterialAsset | null): void {
    const sceneMaterial = this.materials.get(id);
    if (!sceneMaterial) return;

    sceneMaterial.texturePath = asset?.path ?? null;
    sceneMaterial.textureAssetName = asset?.name ?? null;

    if (!asset) {
      sceneMaterial.material.map = null;
      sceneMaterial.material.needsUpdate = true;
      return;
    }

    const texture = this.textureLoader.load(asset.url);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    sceneMaterial.material.map = texture;
    sceneMaterial.material.needsUpdate = true;
  } // setTexture

  public setTextureTiling(id: string, repeatX: number, repeatY: number): void {
    const sceneMaterial = this.materials.get(id);
    sceneMaterial?.material.map?.repeat.set(repeatX, repeatY);
  } // setTextureTiling

  public assignToObject(id: string, object: THREE.Object3D): void {
    const sceneMaterial = this.materials.get(id);
    if (!sceneMaterial) return;

    object.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.material = sceneMaterial.material;
      }
    });
  } // assignToObject

  public getMaterialByThreeMaterial(
    material: THREE.Material,
  ): SceneMaterial | undefined {
    return this.getMaterials().find(
      (sceneMaterial) => sceneMaterial.material === material,
    );
  }

  public updateLive(
    id: string,
    settings: Partial<MaterialSettings>,
  ): void {
    const sceneMaterial = this.materials.get(id);
    if (!sceneMaterial) return;

    const next = { ...sceneMaterial.savedSettings, ...settings };
    sceneMaterial.savedSettings = next;
    this.applySettings(sceneMaterial, next);
  }

  public getSavedSettings(id: string): MaterialSettings | null {
    const sceneMaterial = this.materials.get(id);

    if (!sceneMaterial) return null;

    return { ...sceneMaterial.savedSettings };
  }

  // Inspector에서 조작한 임시 설정을 실제 Material에 미리보기
  public previewSettings(id: string, settings: MaterialSettings): void {
    const sceneMaterial = this.materials.get(id);
    if (!sceneMaterial) return;

    this.applySettings(sceneMaterial, settings);
  }

  // 저장 버튼을 눌렀을 때 호출
  public saveSettings(id: string, settings: MaterialSettings): void {
    const sceneMaterial = this.materials.get(id);
    if (!sceneMaterial) return;

    sceneMaterial.savedSettings = { ...settings };

    this.applySettings(sceneMaterial, settings);
  }

  // 저장된 설정으로 되돌리기
  public discardChanges(id: string): void {
    const sceneMaterial = this.materials.get(id);
    if (!sceneMaterial) return;

    this.applySettings(sceneMaterial, sceneMaterial.savedSettings);
  } // discardChanges

  // Material을 삭제하고, 해당 Material을 사용하는 Object들은 Default Material로 변경
  public deleteMaterial(
    id: string,
    objects: THREE.Object3D[],
  ): boolean {
    const sceneMaterial = this.materials.get(id);
    if (!sceneMaterial || sceneMaterial.id === this.defaultMaterialId) {
      return false;
    }

    const defaultMaterial =
      this.materials.get(this.defaultMaterialId) ?? this.getMaterials()[0];
    if (!defaultMaterial) return false;

    for (const object of objects) {
      object.traverse((child) => {
        if (
          child instanceof THREE.Mesh &&
          child.material === sceneMaterial.material
        ) {
          child.material = defaultMaterial.material;
        }
      });
    }

    this.materials.delete(id);
    sceneMaterial.material.dispose();
    return true;
  } // deleteMaterial

  // 실제 Three.js Material에 설정 적용
  private applySettings(
    sceneMaterial: SceneMaterial,
    settings: MaterialSettings,
  ): void {
    sceneMaterial.name = settings.name;
    sceneMaterial.shader = settings.shader;

    const material = sceneMaterial.material;

    material.name = settings.name;
    material.color.set(settings.color);
    material.metalness = settings.metalness;
    material.roughness = settings.roughness;
    material.normalScale.set(settings.normalScale, settings.normalScale);
    material.aoMapIntensity = settings.aoIntensity;
    material.displacementScale = settings.displacementScale;

    this.applyMap(sceneMaterial, "base", settings.texturePath);
    this.applyMap(sceneMaterial, "metallic", settings.metallicMapPath);
    this.applyMap(sceneMaterial, "roughness", settings.roughnessMapPath);
    this.applyMap(sceneMaterial, "normal", settings.normalMapPath);
    this.applyMap(sceneMaterial, "ao", settings.aoMapPath);
    this.applyMap(sceneMaterial, "displacement", settings.displacementMapPath);

    material.map?.repeat.set(settings.tileX, settings.tileY);
    for (const map of [
      material.normalMap,
      material.aoMap,
      material.displacementMap,
      material.metalnessMap,
      material.roughnessMap,
    ]) {
      map?.repeat.set(settings.tileX, settings.tileY);
    }
  } // applySettings

  private applyMap(
    sceneMaterial: SceneMaterial,
    kind: "base" | "metallic" | "roughness" | "normal" | "ao" | "displacement",
    path: string | null,
  ): void {
    const material = sceneMaterial.material;
    const asset = path
      ? this.getAssets().find((item) => item.path === path)
      : null;

    if (!asset) {
      if (kind === "base") material.map = null;
      if (kind === "metallic") material.metalnessMap = null;
      if (kind === "roughness") material.roughnessMap = null;
      if (kind === "normal") material.normalMap = null;
      if (kind === "ao") material.aoMap = null;
      if (kind === "displacement") material.displacementMap = null;
      material.needsUpdate = true;
      return;
    }

    const texture = this.textureLoader.load(asset.url);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    if (kind === "base") {
      texture.colorSpace = THREE.SRGBColorSpace;
      material.map = texture;
    } else if (kind === "metallic") {
      material.metalnessMap = texture;
    } else if (kind === "roughness") {
      material.roughnessMap = texture;
    } else if (kind === "normal") {
      texture.flipY = false;
      material.normalMap = texture;
    } else if (kind === "ao") {
      material.aoMap = texture;
    } else {
      material.displacementMap = texture;
    }
    material.needsUpdate = true;
  }
}
