import * as THREE from "three";

export type WindowSide = "left" | "back";

export interface WindowSlotConfig {
  width: number;
  height: number;
  bottomY: number;
  centerOffset: number;
  frameThickness: number;
  frameDepth: number;
}

export interface RoomMaterials {
  floor?: THREE.Material;
  wall?: THREE.Material;
  frame?: THREE.Material;
}

export interface RoomCreateOptions {
  glass?: Partial<Record<WindowSide, THREE.Material>>;
  materials?: RoomMaterials;
  floorTilePerMeter?: number;
  wallTilePerMeter?: number;
}

export interface RoomWindowHandles {
  side: WindowSide;
  group: THREE.Group;
  glassMesh: THREE.Mesh;
  frameMaterial: THREE.Material;
}

export class Room {
  private roomGroup = new THREE.Group();
  private windows = new Map<WindowSide, RoomWindowHandles>();
  private defaultGlassMaterial: THREE.MeshPhysicalMaterial;
  private fallbackFloorMaterial: THREE.MeshStandardMaterial;
  private fallbackWallMaterial: THREE.MeshStandardMaterial;
  private fallbackFrameMaterial: THREE.MeshStandardMaterial;
  private floorMesh: THREE.Mesh | null = null;

  private readonly defaultConfig: WindowSlotConfig = {
    width: 3.2,
    height: 2.2,
    bottomY: 1.25,
    centerOffset: 0,
    frameThickness: 0.14,
    frameDepth: 0.24,
  };

  constructor() {
    this.defaultGlassMaterial = new THREE.MeshPhysicalMaterial({
      name: "DefaultStainedGlass",
      color: 0xaad8ff,
      roughness: 0.08,
      metalness: 0.0,
      transmission: 0.75,
      thickness: 0.12,
      ior: 1.52,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    });

    this.fallbackFloorMaterial = new THREE.MeshStandardMaterial({
      name: "FallbackRoomFloor",
      color: 0x8b7355,
      roughness: 0.8,
    });

    this.fallbackWallMaterial = new THREE.MeshStandardMaterial({
      name: "FallbackRoomWall",
      color: 0xdedede,
      roughness: 0.9,
    });

    this.fallbackFrameMaterial = new THREE.MeshStandardMaterial({
      name: "FallbackWindowFrame",
      color: 0x2a2d34,
      roughness: 0.55,
      metalness: 0.25,
    });
  } // constructor

  public create(
    scene: THREE.Scene,
    glassOrOptions?:
      | Partial<Record<WindowSide, THREE.Material>>
      | RoomCreateOptions,
  ): void {
    const options: RoomCreateOptions =
      this.normalizeCreateOptions(glassOrOptions);

    this.disposeOwnedGeometries();
    this.roomGroup.clear();
    this.windows.clear();
    this.floorMesh = null;

    const floorTilePerMeter = options.floorTilePerMeter ?? 0.45;
    const wallTilePerMeter = options.wallTilePerMeter ?? 0.45;

    const floorMaterial =
      options.materials?.floor ?? this.fallbackFloorMaterial;
    const wallMaterial = options.materials?.wall ?? this.fallbackWallMaterial;
    const frameMaterial =
      options.materials?.frame ?? this.fallbackFrameMaterial;

    const floorGeometry = new THREE.PlaneGeometry(10, 10);
    this.scaleGeometryUv(floorGeometry, 10, 10, floorTilePerMeter);
    const floor = new THREE.Mesh(floorGeometry, floorMaterial);
    floor.name = "RoomFloor";
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.floorMesh = floor;
    this.roomGroup.add(floor);

    // Back Wall (z = -5, width = 10, height = 5) with window
    const backWallGroup = this.BuildWallWithWindow(
      "back",
      wallMaterial,
      frameMaterial,
      options.glass?.back ?? this.defaultGlassMaterial,
      this.defaultConfig,
      wallTilePerMeter,
    );
    backWallGroup.position.set(0, 0, -5);
    this.roomGroup.add(backWallGroup);

    // Left Wall (x = -5, width = 10, height = 5) with window
    const leftWallGroup = this.BuildWallWithWindow(
      "left",
      wallMaterial,
      frameMaterial,
      options.glass?.left ?? this.defaultGlassMaterial,
      this.defaultConfig,
      wallTilePerMeter,
    );
    leftWallGroup.position.set(-5, 0, 0);
    leftWallGroup.rotation.y = Math.PI / 2;
    this.roomGroup.add(leftWallGroup);

    if (!this.roomGroup.parent) {
      scene.add(this.roomGroup);
    }
  } // create

  public SetRoomMaterials(materials: RoomMaterials): void {
    if (materials.floor && this.floorMesh) {
      this.floorMesh.material = materials.floor;
      materials.floor.needsUpdate = true;
    }

    if (materials.wall) {
      for (const side of ["back", "left"] as const) {
        const wallGroup = this.roomGroup.getObjectByName(`RoomWall_${side}`);
        wallGroup?.traverse((child) => {
          if (
            child instanceof THREE.Mesh &&
            child.userData.roomPart === "wall"
          ) {
            child.material = materials.wall!;
          }
        });
      }
      materials.wall.needsUpdate = true;
    }

    if (materials.frame) {
      for (const handle of this.windows.values()) {
        handle.frameMaterial = materials.frame;
        handle.group.traverse((child) => {
          if (
            child instanceof THREE.Mesh &&
            child.userData.roomPart === "frame"
          ) {
            child.material = materials.frame!;
          }
        });
      }
      materials.frame.needsUpdate = true;
    }
  } // SetRoomMaterials

  public SetWindowGlassMaterial(
    side: WindowSide,
    material: THREE.Material,
  ): void {
    const handle = this.windows.get(side);
    if (!handle) return;
    handle.glassMesh.material = material;
    material.needsUpdate = true;
  } // SetWindowGlassMaterial

  public SetAllWindowGlassMaterial(material: THREE.Material): void {
    this.SetWindowGlassMaterial("left", material);
    this.SetWindowGlassMaterial("back", material);
  } // SetAllWindowGlassMaterial

  public GetWindowGlassMesh(side: WindowSide): THREE.Mesh | undefined {
    return this.windows.get(side)?.glassMesh;
  } // GetWindowGlassMesh

  public GetWindowHandles(side: WindowSide): RoomWindowHandles | undefined {
    return this.windows.get(side);
  } // GetWindowHandles

  public GetFloorMesh(): THREE.Mesh | null {
    return this.floorMesh;
  } // GetFloorMesh

  public dispose(): void {
    this.disposeOwnedGeometries();
    this.roomGroup.clear();
    this.windows.clear();
    this.floorMesh = null;

    this.defaultGlassMaterial.dispose();
    this.fallbackFloorMaterial.dispose();
    this.fallbackWallMaterial.dispose();
    this.fallbackFrameMaterial.dispose();
  } // dispose

  private normalizeCreateOptions(
    glassOrOptions?:
      | Partial<Record<WindowSide, THREE.Material>>
      | RoomCreateOptions,
  ): RoomCreateOptions {
    if (!glassOrOptions) return {};
    if ("glass" in glassOrOptions || "materials" in glassOrOptions) {
      return glassOrOptions as RoomCreateOptions;
    }
    return {
      glass: glassOrOptions as Partial<Record<WindowSide, THREE.Material>>,
    };
  } // normalizeCreateOptions

  private scaleGeometryUv(
    geometry: THREE.BufferGeometry,
    width: number,
    height: number,
    tilePerMeter: number,
  ): void {
    const uv = geometry.getAttribute("uv");
    if (!uv) return;
    const scaleX = Math.max(width * tilePerMeter, 0.001);
    const scaleY = Math.max(height * tilePerMeter, 0.001);
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * scaleX, uv.getY(i) * scaleY);
    }
    uv.needsUpdate = true;
  } // scaleGeometryUv

  private disposeOwnedGeometries(): void {
    this.roomGroup.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
      }
    });
  } // disposeOwnedGeometries

  private BuildWallWithWindow(
    side: WindowSide,
    wallMaterial: THREE.Material,
    frameMaterial: THREE.Material,
    glassMaterial: THREE.Material,
    cfg: WindowSlotConfig,
    wallTilePerMeter: number,
  ): THREE.Group {
    const wallWidth = 10;
    const wallHeight = 5;

    const winLeft = cfg.centerOffset - cfg.width * 0.5;
    const winRight = cfg.centerOffset + cfg.width * 0.5;
    const winBottom = cfg.bottomY;
    const winTop = cfg.bottomY + cfg.height;

    const group = new THREE.Group();
    group.name = `RoomWall_${side}`;

    const addWallPanel = (
      w: number,
      h: number,
      x: number,
      y: number,
      z = 0,
    ): void => {
      if (w <= 0.001 || h <= 0.001) return;
      const geometry = new THREE.PlaneGeometry(w, h);
      this.scaleGeometryUv(geometry, w, h, wallTilePerMeter);
      const mesh = new THREE.Mesh(geometry, wallMaterial);
      mesh.userData.roomPart = "wall";
      mesh.position.set(x, y, z);
      mesh.receiveShadow = true;
      group.add(mesh);
    };

    // Bottom apron (full width)
    addWallPanel(wallWidth, winBottom, 0, winBottom * 0.5);

    // Top header (full width)
    const topHeight = wallHeight - winTop;
    addWallPanel(wallWidth, topHeight, 0, winTop + topHeight * 0.5);

    // Left & Right piers (between bottom and top)
    const sideHeight = cfg.height;
    const leftWidth = winLeft + wallWidth * 0.5;
    const rightWidth = wallWidth * 0.5 - winRight;
    addWallPanel(
      leftWidth,
      sideHeight,
      -wallWidth * 0.5 + leftWidth * 0.5,
      winBottom + sideHeight * 0.5,
    );
    addWallPanel(
      rightWidth,
      sideHeight,
      winRight + rightWidth * 0.5,
      winBottom + sideHeight * 0.5,
    );

    // Window frame (outer border + cross mullions)
    const frameGroup = new THREE.Group();
    frameGroup.name = `WindowFrame_${side}`;

    const addFrameBar = (
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
    ): void => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), frameMaterial);
      bar.userData.roomPart = "frame";
      bar.position.set(x, y, 0);
      bar.castShadow = true;
      bar.receiveShadow = true;
      frameGroup.add(bar);
    };

    const t = cfg.frameThickness;
    const d = cfg.frameDepth;
    const cy = winBottom + cfg.height * 0.5;

    addFrameBar(cfg.width + t * 2, t, d, cfg.centerOffset, winBottom - t * 0.5);
    addFrameBar(cfg.width + t * 2, t, d, cfg.centerOffset, winTop + t * 0.5);
    addFrameBar(t, cfg.height, d, winLeft - t * 0.5, cy);
    addFrameBar(t, cfg.height, d, winRight + t * 0.5, cy);

    // Mullions (stained-glass grid feel)
    addFrameBar(t * 0.45, cfg.height, d * 0.55, cfg.centerOffset, cy);
    addFrameBar(cfg.width, t * 0.45, d * 0.55, cfg.centerOffset, cy);

    group.add(frameGroup);

    // Glass slot (swappable material from outside)
    const glassMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(cfg.width, cfg.height),
      glassMaterial,
    );
    glassMesh.name = `WindowGlass_${side}`;
    glassMesh.userData.roomPart = "glass";
    glassMesh.position.set(cfg.centerOffset, cy, 0);
    group.add(glassMesh);

    this.windows.set(side, {
      side,
      group,
      glassMesh,
      frameMaterial,
    });

    return group;
  } // BuildWallWithWindow
}
