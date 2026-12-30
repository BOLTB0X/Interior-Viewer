import * as THREE from "three";
import type { MaterialManager } from "../materials/MaterialManager";

export interface LampOptions {
  color?: THREE.ColorRepresentation;
  intensity?: number;
  distance?: number;
  decay?: number;
  castShadow?: boolean;
}

export class Lamp {
  public readonly group = new THREE.Group();
  public readonly light: THREE.PointLight;
  private readonly bulbMesh: THREE.Mesh;
  private bulbMaterial: THREE.MeshPhysicalMaterial;
  private readonly baseMaterial: THREE.MeshPhysicalMaterial;
  private readonly shadeMaterial: THREE.MeshPhysicalMaterial;
  private readonly geometries: THREE.BufferGeometry[] = [];

  constructor(options: LampOptions = {}) {
    const {
      color = 0xffb36b,
      intensity = 18,
      distance = 12,
      decay = 2,
      castShadow = true,
    } = options;

    this.group.name = "HomeLamp";
    this.group.userData.lampController = this;

    this.baseMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x2b2d33,
      roughness: 0.55,
      metalness: 0.25,
      clearcoat: 0.15,
      clearcoatRoughness: 0.4,
    });

    const baseGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.08, 24);
    this.geometries.push(baseGeo);
    const base = new THREE.Mesh(baseGeo, this.baseMaterial);
    base.position.y = 0.04;
    base.castShadow = true;
    base.receiveShadow = true;
    this.group.add(base);

    const stemGeo = new THREE.CylinderGeometry(0.03, 0.035, 0.55, 16);
    this.geometries.push(stemGeo);
    const stem = new THREE.Mesh(stemGeo, this.baseMaterial);
    stem.position.y = 0.35;
    stem.castShadow = true;
    this.group.add(stem);

    // 폴백용 전구 머티리얼
    const emissiveColor = new THREE.Color(color);
    this.bulbMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xfff1d6,
      emissive: emissiveColor,
      emissiveIntensity: 2.5,
      roughness: 0.15,
      metalness: 0.0,
      transmission: 0.35,
      ior: 1.48,
      thickness: 0.06,
    });

    const bulbGeo = new THREE.SphereGeometry(0.09, 20, 16);
    this.geometries.push(bulbGeo);
    this.bulbMesh = new THREE.Mesh(bulbGeo, this.bulbMaterial);
    this.bulbMesh.name = "LampBulb";
    this.bulbMesh.position.y = 0.66;
    this.bulbMesh.castShadow = false;
    this.bulbMesh.userData.keepOwnMaterial = true;
    this.group.add(this.bulbMesh);

    this.shadeMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x3b352f,
      roughness: 0.8,
      metalness: 0.05,
      sheen: 0.25,
      sheenRoughness: 0.7,
      side: THREE.DoubleSide,
    });

    const shadeGeo = new THREE.CylinderGeometry(0.14, 0.32, 0.28, 28, 1, true);
    this.geometries.push(shadeGeo);
    const shade = new THREE.Mesh(shadeGeo, this.shadeMaterial);
    shade.position.y = 0.72;
    shade.castShadow = true;
    shade.receiveShadow = true;
    this.group.add(shade);

    this.light = new THREE.PointLight(color, intensity, distance, decay);
    this.light.name = "LampPointLight";
    this.light.position.copy(this.bulbMesh.position);
    this.light.castShadow = castShadow;
    this.light.shadow.mapSize.set(1024, 1024);
    this.light.shadow.bias = -0.0005;
    this.light.shadow.normalBias = 0.02;
    this.group.add(this.light);

    this.SyncBulbWithLight();
  } // constructor

  public InitBulbMaterial(materialManager?: MaterialManager): void {
    const preset = materialManager?.getLampBulbMaterial();
    if (preset?.material instanceof THREE.MeshPhysicalMaterial) {
      const cloned = preset.material.clone();
      cloned.name = `${preset.name}_Instance`;
      this.bulbMaterial.dispose();
      this.bulbMaterial = cloned;
      this.bulbMesh.material = this.bulbMaterial;
    }

    this.bulbMesh.userData.keepOwnMaterial = true;
    this.SyncBulbWithLight();
  } // InitBulbMaterial

  public SetEnabled(enabled: boolean): void {
    this.light.visible = enabled;
    this.SyncBulbWithLight();
  } // SetEnabled

  public SyncBulbWithLight(): void {
    this.bulbMaterial.emissive.copy(this.light.color);
    this.bulbMaterial.emissiveIntensity = this.light.visible
      ? THREE.MathUtils.clamp(this.light.intensity * 0.12, 0.25, 4.0)
      : 0;
    this.bulbMaterial.needsUpdate = true;
  } // SyncBulbWithLight

  public Dispose(): void {
    for (const geo of this.geometries) {
      geo.dispose();
    }
    this.geometries.length = 0;
    this.baseMaterial.dispose();
    this.bulbMaterial.dispose();
    this.shadeMaterial.dispose();
  } // Dispose
}
