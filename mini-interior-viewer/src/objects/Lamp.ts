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
  private readonly shadeMesh: THREE.Mesh;
  private bulbMaterial: THREE.MeshPhysicalMaterial;
  private readonly baseMaterial: THREE.MeshPhysicalMaterial;
  private readonly shadeMaterial: THREE.MeshPhysicalMaterial;
  private readonly shadeTexture: THREE.CanvasTexture;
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

    // 1. 받침대 및 기둥 재질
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

    // 2. 전구 머티리얼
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

    // 3. 반투명 전등갓 생성 및 재질 보호 설정
    this.shadeTexture = this.createFabricTexture();
    this.shadeMaterial = this.createTranslucentShadeMaterial(
      color,
      this.shadeTexture,
    );

    const shadeGeo = new THREE.CylinderGeometry(0.14, 0.32, 0.28, 28, 1, true);
    this.geometries.push(shadeGeo);
    this.shadeMesh = new THREE.Mesh(shadeGeo, this.shadeMaterial);
    this.shadeMesh.name = "LampShade";
    this.shadeMesh.position.y = 0.72;
    this.shadeMesh.castShadow = false;
    this.shadeMesh.receiveShadow = false;

    // [핵심] MaterialManager가 이 갓의 재질을 덮어쓰지 못하도록 방지
    this.shadeMesh.userData.keepOwnMaterial = true;
    this.group.add(this.shadeMesh);

    // 4. 포인트 라이트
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

  private createFabricTexture(): THREE.CanvasTexture {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;

    ctx.fillStyle = "#f5ebd6";
    ctx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y += 2) {
      for (let x = 0; x < size; x += 2) {
        const isWarp = (x + y) % 4 === 0;
        const noise = (Math.random() - 0.5) * 16;
        const baseVal = isWarp ? 245 : 225;
        const v = THREE.MathUtils.clamp(Math.round(baseVal + noise), 190, 255);
        ctx.fillStyle = `rgb(${v}, ${Math.round(v * 0.96)}, ${Math.round(v * 0.88)})`;
        ctx.fillRect(x, y, 2, 2);
      }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(6, 3);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  } // createFabricTexture

  private createTranslucentShadeMaterial(
    lightColor: THREE.ColorRepresentation,
    fabricMap: THREE.CanvasTexture,
  ): THREE.MeshPhysicalMaterial {
    const tintColor = new THREE.Color(lightColor);

    return new THREE.MeshPhysicalMaterial({
      color: 0xfff5e4,
      map: fabricMap,
      bumpMap: fabricMap,
      bumpScale: 0.006,
      roughness: 0.85,
      metalness: 0.0,

      // 알파 블렌딩 기반 반투명 처리 (transmission보다 안정적으로 내부 전구가 비침)
      transparent: true,
      opacity: 0.82,
      depthWrite: false,

      // 전등갓 자체가 빛을 머금고 발산하는 효과
      emissive: tintColor,
      emissiveMap: fabricMap,
      emissiveIntensity: 0.85,

      side: THREE.DoubleSide,
    });
  } // createTranslucentShadeMaterial

  public InitBulbMaterial(materialManager?: MaterialManager): void {
    const preset = materialManager?.getLampBulbMaterial();
    if (preset?.material instanceof THREE.MeshPhysicalMaterial) {
      const cloned = preset.material.clone();
      cloned.name = `${preset.name}_Instance`;
      this.bulbMaterial.dispose();
      this.bulbMaterial = cloned;
      this.bulbMesh.material = this.bulbMaterial;
    } // InitBulbMaterial

    this.bulbMesh.userData.keepOwnMaterial = true;
    this.shadeMesh.userData.keepOwnMaterial = true;
    this.SyncBulbWithLight();
  }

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

    // 갓 발광 및 투명도 동기화
    this.shadeMaterial.emissive.copy(this.light.color);
    this.shadeMaterial.emissiveIntensity = this.light.visible
      ? THREE.MathUtils.clamp(this.light.intensity * 0.05, 0.4, 1.2)
      : 0;
    this.shadeMaterial.opacity = this.light.visible ? 0.82 : 0.96;
    this.shadeMaterial.needsUpdate = true;
  } // SyncBulbWithLight

  public Dispose(): void {
    for (const geo of this.geometries) {
      geo.dispose();
    }
    this.geometries.length = 0;
    this.shadeTexture.dispose();
    this.baseMaterial.dispose();
    this.bulbMaterial.dispose();
    this.shadeMaterial.dispose();
  } // Dispose
}
