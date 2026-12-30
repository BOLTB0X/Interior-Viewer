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
  material: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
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
  envMapIntensity: number;
  causticsStrength: number;
  emissive?: string;
  emissiveIntensity?: number;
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
  private typeDefaultIds = new Map<string, string>();
  private defaultMaterialId: string;
  private lampBulbMaterialId: string | null = null;
  private boxOverrides = new Map<string, Set<THREE.MeshPhysicalMaterial>>();

  constructor() {
    this.defaultMaterialId = this.createMaterial("Default").id;
    this.createObjectDefaultPresets();
    this.createLitPresets();
    this.createLampBulbPreset();
    this.createGlassPresets();
  } // constructor

  private createObjectDefaultPresets(): void {
    const presets: Array<{
      type: string;
      name: string;
      color: string;
      roughness: number;
      metalness: number;
      envMapIntensity: number;
      causticsStrength: number;
    }> = [
      {
        type: "chair",
        name: "Default-Chair",
        color: "#8b4513",
        roughness: 0.65,
        metalness: 0,
        envMapIntensity: 1.0,
        causticsStrength: 1.0,
      },
      {
        type: "desk",
        name: "Default-Desk",
        color: "#9a6338",
        roughness: 0.65,
        metalness: 0,
        envMapIntensity: 1.0,
        causticsStrength: 1.0,
      },
      {
        type: "cube",
        name: "Default-Cube",
        color: "#ffaa55",
        roughness: 0.5,
        metalness: 0,
        envMapIntensity: 1.0,
        causticsStrength: 1.0,
      },
      {
        type: "sphere",
        name: "Default-Sphere",
        color: "#6699ff",
        roughness: 0.5,
        metalness: 0,
        envMapIntensity: 1.0,
        causticsStrength: 1.0,
      },
      {
        type: "cup",
        name: "Default-Cup",
        color: "#d9ecff",
        roughness: 0.08,
        metalness: 0,
        envMapIntensity: 1.25,
        causticsStrength: 1.0,
      },
    ];

    for (const preset of presets) {
      const entry = this.createMaterial(preset.name, "Standard");
      const settings: MaterialSettings = {
        ...entry.savedSettings,
        name: preset.name,
        shader: "Standard",
        color: preset.color,
        roughness: preset.roughness,
        metalness: preset.metalness,
        envMapIntensity: preset.envMapIntensity,
      };
      entry.savedSettings = { ...settings };
      this.applySettings(entry, settings);
      this.typeDefaultIds.set(preset.type, entry.id);
    }
  } // createObjectDefaultPresets

  private createGlassPresets(): void {
    const presets: Array<{
      name: string;
      color: string;
      roughness: number;
      metalness: number;
      envMapIntensity: number;
      causticsStrength: number;
      opacity: number;
      transmission: number;
      ior: number;
      thickness: number;
    }> = [
      {
        name: "Glass Clear",
        color: "#eef7ff",
        roughness: 0.06,
        metalness: 0,
        envMapIntensity: 1.2,
        causticsStrength: 0.25,
        opacity: 0.45,
        transmission: 0.85,
        ior: 1.52,
        thickness: 0.08,
      },
      {
        name: "Blue Glass",
        color: "#6bb8ff",
        roughness: 0.1,
        metalness: 0,
        envMapIntensity: 1.35,
        causticsStrength: 0.45,
        opacity: 0.65,
        transmission: 0.72,
        ior: 1.52,
        thickness: 0.14,
      },
    ];

    for (const preset of presets) {
      const entry = this.createMaterial(preset.name, "Lit");
      const physical = entry.material as THREE.MeshPhysicalMaterial;
      physical.transparent = true;
      physical.opacity = preset.opacity;
      physical.transmission = preset.transmission;
      physical.ior = preset.ior;
      physical.thickness = preset.thickness;
      physical.side = THREE.DoubleSide;

      const settings: MaterialSettings = {
        ...entry.savedSettings,
        name: preset.name,
        shader: "Lit",
        color: preset.color,
        roughness: preset.roughness,
        metalness: preset.metalness,
        envMapIntensity: preset.envMapIntensity,
        causticsStrength: preset.causticsStrength,
      };
      entry.savedSettings = { ...settings };
      this.applySettings(entry, settings);
      physical.needsUpdate = true;
    }
  } // createGlassPresets

  public getDefaultMaterialForType(type: string): SceneMaterial | undefined {
    const id = this.typeDefaultIds.get(type) ?? this.defaultMaterialId;
    return this.materials.get(id);
  } // getDefaultMaterialForType

  public initObjectDefault(
    type: string,
    object: THREE.Object3D,
  ): SceneMaterial | undefined {
    const preset = this.getDefaultMaterialForType(type);
    if (!preset) return undefined;
    this.assignToObject(preset.id, object);
    return preset;
  } // initObjectDefault

  public isProtectedDefaultMaterial(id: string): boolean {
    if (id === this.defaultMaterialId) return true;
    return Array.from(this.typeDefaultIds.values()).includes(id);
  } // isProtectedDefaultMaterial

  private createLitPresets(): void {
    const presets = [
      { name: "Wood Lit", folder: "WoodFloor051" },
      { name: "Bricks Lit", folder: "Bricks050" },
      { name: "Metal Lit", folder: "Metal049A" },
      { name: "Grass Lit", folder: "Grass004" },
      { name: "Plaster Lit", folder: "Plaster004" },
      { name: "Wood2 Lit", folder: "Wood096" },
      { name: "Wood3 Lit", folder: "Wood028" },
    ];

    for (const preset of presets) {
      const assets = this.getAssets().filter((asset) =>
        asset.path.includes(preset.folder),
      );
      const find = (kind: string): string | null =>
        assets.find((asset) => asset.name.includes(kind))?.path ?? null;
      const sceneMaterial = this.createMaterial(preset.name, "Lit");
      const base = find("_Color");
      const metallic = find("_Metalness");
      const roughness = find("_Roughness");
      const normal = find("_NormalGL");
      const ao = find("_AmbientOcclusion");
      const height = find("_Displacement");
      const isMetalPreset = preset.name === "Metal Lit";
      const settings: MaterialSettings = {
        ...sceneMaterial.savedSettings,
        name: preset.name,
        shader: "Lit",
        metalness: isMetalPreset ? 1.0 : 0.0,
        roughness: isMetalPreset ? 1.0 : 0.5,
        envMapIntensity: isMetalPreset ? 1.35 : 1.0,
        displacementScale: 0.02,
        texturePath: base,
        textureAssetName:
          assets.find((asset) => asset.path === base)?.name ?? null,
        metallicMapPath: metallic,
        metallicMapAssetName:
          assets.find((asset) => asset.path === metallic)?.name ?? null,
        roughnessMapPath: roughness,
        roughnessMapAssetName:
          assets.find((asset) => asset.path === roughness)?.name ?? null,
        normalMapPath: normal,
        normalMapAssetName:
          assets.find((asset) => asset.path === normal)?.name ?? null,
        aoMapPath: ao,
        aoMapAssetName: assets.find((asset) => asset.path === ao)?.name ?? null,
        displacementMapPath: height,
        displacementMapAssetName:
          assets.find((asset) => asset.path === height)?.name ?? null,
      };
      this.saveSettings(sceneMaterial.id, settings);
    }
  } // createLitPresets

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
  }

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
  } // getAssets

  public updateShaderGlobals(camera: THREE.Camera): void {
    void camera;
  } // updateShaderGlobals

  public getMaterials(): SceneMaterial[] {
    return Array.from(this.materials.values());
  } // getMaterials

  public getMaterial(id: string): SceneMaterial | undefined {
    return this.materials.get(id);
  } // getMaterial

  public isDefaultMaterial(id: string): boolean {
    return id === this.defaultMaterialId;
  } // isDefaultMaterial

  public getDefaultMaterial(): SceneMaterial | undefined {
    return this.materials.get(this.defaultMaterialId);
  } // getDefaultMaterial

  public initDefaultFromObject(
    object: THREE.Object3D,
  ): SceneMaterial | undefined {
    const defaultMaterial = this.getDefaultMaterial();
    if (!defaultMaterial) return undefined;

    this.assignToObject(defaultMaterial.id, object);
    return defaultMaterial;
  } // initDefaultFromObject

  public getDefaultMaterialId(): string {
    return this.defaultMaterialId;
  } // getDefaultMaterialId

  public getTypeDefaultMaterialId(type: string): string | undefined {
    return this.typeDefaultIds.get(type);
  } // getTypeDefaultMaterialId

  public getTypeDefaultMaterial(type: string): SceneMaterial | undefined {
    const id = this.typeDefaultIds.get(type);
    if (!id) return undefined;
    return this.materials.get(id);
  } // getTypeDefaultMaterial

  public createMaterial(
    name: string,
    shader: MaterialShader = "Standard",
  ): SceneMaterial {
    const id = crypto.randomUUID();

    const material =
      shader === "Lit"
        ? this.createTexturedLitMaterial(name)
        : new THREE.MeshStandardMaterial({
            name,
            color: 0xffffff,
            roughness: 0.5,
            metalness: 0,
            envMapIntensity: 1.0,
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
        envMapIntensity: 1.0,
        causticsStrength: 0,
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
        displacementScale: 0.02,
        tileX: 1,
        tileY: 1,
      },
    };

    this.materials.set(id, sceneMaterial);
    return sceneMaterial;
  } // createMaterial

  private createTexturedLitMaterial(name: string): THREE.MeshPhysicalMaterial {
    return new THREE.MeshPhysicalMaterial({
      name,
      color: 0xffffff,
      roughness: 0.5,
      metalness: 0,
      envMapIntensity: 1.0,
    });
  } // createTexturedLitMaterial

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
    if (!sceneMaterial) return;
    sceneMaterial.material.map?.repeat.set(repeatX, repeatY);
  } // setTextureTiling

  public assignToObject(id: string, object: THREE.Object3D): void {
    const sceneMaterial = this.materials.get(id);
    if (!sceneMaterial) return;

    object.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        if (child.userData.keepOwnMaterial) return;
        if (
          child.geometry instanceof THREE.BoxGeometry &&
          sceneMaterial.material instanceof THREE.MeshPhysicalMaterial
        ) {
          let override = Array.from(this.boxOverrides.get(id) ?? []).find(
            (material) =>
              material.name === `${sceneMaterial.material.name}_BoxSafe`,
          );
          if (!override) {
            override = sceneMaterial.material.clone();
            override.name = `${sceneMaterial.material.name}_BoxSafe`;
            override.envMapIntensity = sceneMaterial.material.envMapIntensity;
            override.displacementMap = null;
            override.displacementScale = 0;
            const overrides = this.boxOverrides.get(id) ?? new Set();
            overrides.add(override);
            this.boxOverrides.set(id, overrides);
          }
          child.material = override;
          return;
        }
        child.material = sceneMaterial.material;
      }
    });
  } // setTextureTiling

  public getMaterialByThreeMaterial(
    material: THREE.Material,
  ): SceneMaterial | undefined {
    for (const sceneMaterial of this.getMaterials()) {
      if (sceneMaterial.material === material) return sceneMaterial;
      if (
        this.boxOverrides
          .get(sceneMaterial.id)
          ?.has(material as THREE.MeshPhysicalMaterial)
      ) {
        return sceneMaterial;
      }
    }
    return undefined;
  } // getMaterialByThreeMaterial

  public updateLive(id: string, settings: Partial<MaterialSettings>): void {
    const sceneMaterial = this.materials.get(id);
    if (!sceneMaterial) return;

    const next = { ...sceneMaterial.savedSettings, ...settings };
    sceneMaterial.savedSettings = next;
    this.applySettings(sceneMaterial, next);
  } // updateLive

  public getSavedSettings(id: string): MaterialSettings | null {
    const sceneMaterial = this.materials.get(id);

    if (!sceneMaterial) return null;

    return { ...sceneMaterial.savedSettings };
  } // getSavedSettings

  public getCausticsStrength(material: THREE.Material): number {
    const entry = this.getMaterialByThreeMaterial(material);
    return entry?.savedSettings.causticsStrength ?? 0;
  }

  public previewSettings(id: string, settings: MaterialSettings): void {
    const sceneMaterial = this.materials.get(id);
    if (!sceneMaterial) return;

    this.applySettings(sceneMaterial, settings);
  } // previewSettings

  public saveSettings(id: string, settings: MaterialSettings): void {
    const sceneMaterial = this.materials.get(id);
    if (!sceneMaterial) return;

    sceneMaterial.savedSettings = { ...settings };

    this.applySettings(sceneMaterial, settings);
  } // saveSettings

  public discardChanges(id: string): void {
    const sceneMaterial = this.materials.get(id);
    if (!sceneMaterial) return;

    this.applySettings(sceneMaterial, sceneMaterial.savedSettings);
  } // discardChanges

  public deleteMaterial(id: string, objects: THREE.Object3D[]): boolean {
    const sceneMaterial = this.materials.get(id);
    if (!sceneMaterial || this.isProtectedDefaultMaterial(sceneMaterial.id)) {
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
    material.envMapIntensity = settings.envMapIntensity ?? 1.0;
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

    for (const override of this.boxOverrides.get(sceneMaterial.id) ?? []) {
      override.copy(material);
      override.name = `${material.name}_BoxSafe`;
      override.envMapIntensity = material.envMapIntensity;
      override.displacementMap = null;
      override.displacementScale = 0;
      override.needsUpdate = true;
    }

    if (material instanceof THREE.MeshStandardMaterial) {
      if (settings.emissive !== undefined) {
        material.emissive.set(settings.emissive);
      }
      if (settings.emissiveIntensity !== undefined) {
        material.emissiveIntensity = settings.emissiveIntensity;
      }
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
  } // applyMap

  public isGlassMaterial(material: THREE.Material): boolean {
    if (!(material instanceof THREE.MeshPhysicalMaterial)) return false;
    const entry = this.getMaterialByThreeMaterial(material);
    const name = entry?.name ?? material.name;
    const isNamedGlass = name === "Glass Clear" || name === "Blue Glass";
    const strength = entry?.savedSettings.causticsStrength ?? 0;
    return isNamedGlass || material.transmission > 0.2 || strength > 0;
  } // isGlassMaterial

  public getLampBulbMaterial(): SceneMaterial | undefined {
    return this.lampBulbMaterialId
      ? this.materials.get(this.lampBulbMaterialId)
      : undefined;
  } // getLampBulbMaterial

  private createLampBulbPreset(): void {
    const name = "Lamp Bulb";
    const sceneMaterial = this.createMaterial(name, "Lit");
    const physical = sceneMaterial.material as THREE.MeshPhysicalMaterial;

    physical.transparent = true;
    physical.opacity = 0.92;
    physical.transmission = 0.35;
    physical.ior = 1.48;
    physical.thickness = 0.06;
    physical.clearcoat = 0.4;
    physical.clearcoatRoughness = 0.12;

    const settings: MaterialSettings = {
      ...sceneMaterial.savedSettings,
      name,
      shader: "Lit",
      color: "#fff1d6",
      metalness: 0.0,
      roughness: 0.15,
      envMapIntensity: 1.2,
      causticsStrength: 0,
      emissive: "#ffb36b",
      emissiveIntensity: 2.5,
    };

    sceneMaterial.savedSettings = { ...settings };
    this.applySettings(sceneMaterial, settings);
    physical.needsUpdate = true;
    this.lampBulbMaterialId = sceneMaterial.id;
  } // createLampBulbPreset
}
