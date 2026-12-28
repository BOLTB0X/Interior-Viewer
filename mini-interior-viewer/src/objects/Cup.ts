import * as THREE from "three";

export interface CupOptions {
  height?: number;
  bottomRadius?: number;
  topRadius?: number;
  wallThickness?: number;
  radialSegments?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
  fillLevel?: number;
  liquidColor?: THREE.ColorRepresentation;
  liquidIor?: number;
  causticsStrength?: number;
}

export interface CupLiquidState {
  fillLevel: number; // 0 = empty, 1 = full
  liquidColor: string;
  liquidIor: number;
  causticsStrength: number;
}

export class Cup {
  private group: THREE.Group | null = null;
  private bodyGeometry: THREE.LatheGeometry | null = null;
  private handleGeometry: THREE.TubeGeometry | null = null;
  private liquidGeometry: THREE.CylinderGeometry | null = null;
  private liquidMaterial: THREE.MeshPhysicalMaterial | null = null;
  private liquidMesh: THREE.Mesh | null = null;

  private baseY = 0;
  private maxLiquidHeight = 0;
  private state: CupLiquidState = {
    fillLevel: 0,
    liquidColor: "#e07a5f",
    liquidIor: 1.333,
    causticsStrength: 0,
  };

  public create(options: CupOptions = {}): THREE.Group {
    const {
      height = 1.15,
      bottomRadius = 0.42,
      topRadius = 0.52,
      wallThickness = 0.055,
      radialSegments = 48,
      castShadow = true,
      receiveShadow = true,
      fillLevel = 0,
      liquidColor = "#e07a5f",
      liquidIor = 1.333,
      causticsStrength = 0.65,
    } = options;

    const group = new THREE.Group();
    group.name = "Cup";

    const innerBottomR = Math.max(0.08, bottomRadius - wallThickness);
    const innerTopR = Math.max(0.1, topRadius - wallThickness);
    const floorThickness = wallThickness * 1.4;

    // Lathe profile: outer base -> outer wall -> rim -> inner wall -> inner floor
    const points: THREE.Vector2[] = [
      new THREE.Vector2(bottomRadius * 0.85, 0),
      new THREE.Vector2(bottomRadius, 0.04),
      new THREE.Vector2(topRadius, height),
      new THREE.Vector2(innerTopR, height),
      new THREE.Vector2(innerBottomR, floorThickness),
      new THREE.Vector2(0, floorThickness),
    ];

    const bodyGeometry = new THREE.LatheGeometry(points, radialSegments);
    bodyGeometry.computeVertexNormals();
    this.bodyGeometry = bodyGeometry;

    const bodyMesh = new THREE.Mesh(bodyGeometry);
    bodyMesh.name = "CupBody";
    bodyMesh.castShadow = castShadow;
    bodyMesh.receiveShadow = receiveShadow;
    group.add(bodyMesh);

    // Handle (C-curve tube attached to outer wall)
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(topRadius * 0.94, height * 0.78, 0),
      new THREE.Vector3(topRadius + 0.34, height * 0.72, 0),
      new THREE.Vector3(topRadius + 0.36, height * 0.36, 0),
      new THREE.Vector3(bottomRadius * 0.95, height * 0.24, 0),
    ]);

    const handleGeometry = new THREE.TubeGeometry(
      handleCurve,
      24,
      wallThickness * 0.78,
      14,
      false,
    );
    this.handleGeometry = handleGeometry;

    const handleMesh = new THREE.Mesh(handleGeometry);
    handleMesh.name = "CupHandle";
    handleMesh.castShadow = castShadow;
    handleMesh.receiveShadow = receiveShadow;
    group.add(handleMesh);

    // Internal drink/liquid mesh
    this.baseY = floorThickness + 0.005;
    this.maxLiquidHeight = Math.max(0.05, height - this.baseY - 0.06);

    const liquidGeometry = new THREE.CylinderGeometry(
      innerTopR * 0.955,
      innerBottomR * 0.955,
      1,
      Math.min(radialSegments, 36),
      1,
      false,
    );
    liquidGeometry.translate(0, 0.5, 0);
    this.liquidGeometry = liquidGeometry;
    const initialColor = new THREE.Color(liquidColor);
    const liquidMaterial = new THREE.MeshPhysicalMaterial({
      name: "CupLiquid",
      color: initialColor,
      attenuationColor: initialColor.clone(),
      attenuationDistance: 0.45,
      roughness: 0.08,
      metalness: 0,
      transmission: 0.45,
      ior: liquidIor,
      thickness: 0.4,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });

    this.liquidMaterial = liquidMaterial;

    const liquidMesh = new THREE.Mesh(liquidGeometry, liquidMaterial);
    liquidMesh.name = "CupLiquid";
    liquidMesh.userData.keepOwnMaterial = true;
    liquidMesh.castShadow = false;
    liquidMesh.receiveShadow = false;
    this.liquidMesh = liquidMesh;
    group.add(liquidMesh);

    this.group = group;
    group.userData.cupController = this;

    this.SetLiquidState({
      fillLevel,
      liquidColor: new THREE.Color(liquidColor).getStyle(),
      liquidIor,
      causticsStrength,
    });

    return group;
  } // create

  public SetFillLevel(level: number): void {
    const clamped = Math.max(0, Math.min(1, level));
    this.state.fillLevel = clamped;

    if (!this.liquidMesh) return;
    const visible = clamped > 0.001;
    this.liquidMesh.visible = visible;
    if (!visible) return;

    const h = this.maxLiquidHeight * clamped;
    this.liquidMesh.scale.set(1, h, 1);
    this.liquidMesh.position.y = this.baseY;
  } // SetFillLevel

  public SetLiquidColor(color: THREE.ColorRepresentation): void {
    const parsed = new THREE.Color(color);
    this.state.liquidColor = `#${parsed.getHexString()}`;

    if (!this.liquidMaterial) return;
    this.liquidMaterial.color.copy(parsed);
    this.liquidMaterial.attenuationColor?.copy(parsed);
    this.liquidMaterial.needsUpdate = true;
  } // SetLiquidColor

  public SetLiquidState(partial: Partial<CupLiquidState>): void {
    if (partial.liquidColor !== undefined) {
      this.SetLiquidColor(partial.liquidColor);
    }
    if (partial.liquidIor !== undefined) {
      this.state.liquidIor = Math.max(1.0, partial.liquidIor);
      if (this.liquidMaterial) {
        this.liquidMaterial.ior = this.state.liquidIor;
        this.liquidMaterial.needsUpdate = true;
      }
    }
    if (partial.causticsStrength !== undefined) {
      this.state.causticsStrength = Math.max(0, partial.causticsStrength);
    }
    if (partial.fillLevel !== undefined) {
      this.SetFillLevel(partial.fillLevel);
    }
  } // SetLiquidState

  public GetLiquidState(): CupLiquidState {
    return { ...this.state };
  } // GetLiquidState

  public GetEffectiveCausticsStrength(): number {
    if (this.state.fillLevel <= 0.001) {
      return this.state.causticsStrength * 0.35; // 빈 컵: 림/굴곡 위주의 약한 커스틱스
    }
    return this.state.causticsStrength * (0.55 + this.state.fillLevel * 0.45);
  } // GetEffectiveCausticsStrength

  public Dispose(): void {
    this.bodyGeometry?.dispose();
    this.handleGeometry?.dispose();
    this.liquidGeometry?.dispose();
    this.liquidMaterial?.dispose();
    this.group = null;
    this.liquidMesh = null;
    this.liquidMaterial = null;
  } // Dispose
}
