import GUI from "lil-gui";
import * as THREE from "three";

import type { SceneObject } from "../objects/SceneObject";
import { ObjectManager } from "../objects/ObjectManager";
import { MaterialManager } from "../materials/MaterialManager";
import { addMaterialPropertyControls } from "../materials/MaterialControls";

interface CupLiquidState {
  fillLevel: number;
  liquidColor: string;
  liquidIor: number;
  causticsStrength: number;
}

interface CupControllerHandle {
  SetFillLevel(level: number): void;
  SetLiquidColor(color: THREE.ColorRepresentation): void;
  SetLiquidState(partial: Partial<CupLiquidState>): void;
  GetLiquidState(): CupLiquidState;
}

interface LampControllerHandle {
  SyncBulbWithLight(): void;
  SetEnabled?(enabled: boolean): void;
}

export class InspectorPanel {
  private container: HTMLElement;
  private gui: GUI | null = null;
  private sceneObject: SceneObject | null = null;
  private isVisible = false;
  private onRename?: (sceneObject: SceneObject, name: string) => boolean;
  private materialManager: MaterialManager | null;
  private objectManager: ObjectManager | null;
  private onSceneChange?: () => void;

  private closeButton: HTMLButtonElement;

  constructor(
    container: HTMLElement,
    onRename?: (sceneObject: SceneObject, name: string) => boolean,
    materialManager?: MaterialManager,
    objectManager?: ObjectManager,
    onSceneChange?: () => void,
  ) {
    this.container = container;
    this.onRename = onRename;
    this.materialManager = materialManager ?? null;
    this.objectManager = objectManager ?? null;
    this.onSceneChange = onSceneChange;

    this.closeButton = document.createElement("button");
    this.closeButton.className = "inspector-close";
    this.closeButton.textContent = "×";
    this.closeButton.setAttribute("aria-label", "Close Inspector");

    this.closeButton.addEventListener("click", () => {
      this.close();
    });

    this.container.appendChild(this.closeButton);
  } // constructor

  // 편집 대상만 변경
  public select(sceneObject: SceneObject | null): void {
    this.sceneObject = sceneObject;

    if (!sceneObject) {
      this.close();
      return;
    }

    if (this.isVisible) {
      this.render();
    }
  } // select

  // Inspector 열기
  public open(): void {
    if (!this.sceneObject) return;

    this.isVisible = true;
    this.render();
  } // open

  // Inspector 닫기
  public close(): void {
    this.isVisible = false;

    this.gui?.destroy();
    this.gui = null;

    this.container.classList.remove("is-visible");
  } // close

  private getCupController(
    object: THREE.Object3D,
  ): CupControllerHandle | undefined {
    const candidate = object.userData.cupController as
      | Partial<CupControllerHandle>
      | undefined;
    if (
      candidate &&
      typeof candidate.SetFillLevel === "function" &&
      typeof candidate.SetLiquidColor === "function" &&
      typeof candidate.SetLiquidState === "function" &&
      typeof candidate.GetLiquidState === "function"
    ) {
      return candidate as CupControllerHandle;
    }
    return undefined;
  } // getCupController

  public render(): void {
    this.gui?.destroy();
    this.gui = null;

    if (!this.sceneObject || !this.isVisible) {
      this.container.classList.remove("is-visible");
      return;
    }

    const object = this.sceneObject.object;

    const firstMaterial = this.getMaterials()[0];
    const color =
      firstMaterial instanceof THREE.MeshStandardMaterial
        ? `#${firstMaterial.color.getHexString()}`
        : "#ffffff";

    const position = {
      x: object.position.x,
      y: object.position.y,
      z: object.position.z,
    };

    const rotation = {
      x: THREE.MathUtils.radToDeg(object.rotation.x),
      y: THREE.MathUtils.radToDeg(object.rotation.y),
      z: THREE.MathUtils.radToDeg(object.rotation.z),
    };

    const scale = {
      x: object.scale.x,
      y: object.scale.y,
      z: object.scale.z,
    };

    const appearance = { color };

    this.gui = new GUI({
      container: this.container,
      title: `${this.sceneObject.type} - ${this.sceneObject.name}`,
    });

    this.gui.domElement.classList.add("scene-inspector-gui");
    this.container.classList.add("is-visible");

    const nameState = { name: this.sceneObject.name };
    const nameController = this.gui
      .add(nameState, "name")
      .name("Name")
      .onFinishChange((newName: string) => {
        const trimmedName = newName.trim();

        if (
          trimmedName.length > 0 &&
          this.onRename?.(this.sceneObject!, trimmedName)
        ) {
          nameState.name = trimmedName;
          nameController.updateDisplay();
          this.gui?.title(`${this.sceneObject!.type} - ${trimmedName}`);
        } else {
          nameState.name = this.sceneObject!.name;
          nameController.updateDisplay();
        }
      });

    const positionFolder = this.gui.addFolder("Position");

    positionFolder
      .add(position, "x", -100, 100, 0.01)
      .name("X")
      .onChange((value: number) => {
        object.position.x = value;
      });

    positionFolder
      .add(position, "y", -100, 100, 0.01)
      .name("Y")
      .onChange((value: number) => {
        object.position.y = value;
      });

    positionFolder
      .add(position, "z", -100, 100, 0.01)
      .name("Z")
      .onChange((value: number) => {
        object.position.z = value;
      });

    const rotationFolder = this.gui.addFolder("Rotation");

    rotationFolder
      .add(rotation, "x", -360, 360, 0.1)
      .name("X (degrees)")
      .onChange((value: number) => {
        object.rotation.x = THREE.MathUtils.degToRad(value);
      });

    rotationFolder
      .add(rotation, "y", -360, 360, 0.1)
      .name("Y (degrees)")
      .onChange((value: number) => {
        object.rotation.y = THREE.MathUtils.degToRad(value);
      });

    rotationFolder
      .add(rotation, "z", -360, 360, 0.1)
      .name("Z (degrees)")
      .onChange((value: number) => {
        object.rotation.z = THREE.MathUtils.degToRad(value);
      });

    if (this.sceneObject.category === "object") {
      const scaleFolder = this.gui.addFolder("Scale");

      scaleFolder
        .add(scale, "x", 0.01, 100, 0.01)
        .name("X")
        .onChange((value: number) => {
          object.scale.x = value;
        });

      scaleFolder
        .add(scale, "y", 0.01, 100, 0.01)
        .name("Y")
        .onChange((value: number) => {
          object.scale.y = value;
        });

      scaleFolder
        .add(scale, "z", 0.01, 100, 0.01)
        .name("Z")
        .onChange((value: number) => {
          object.scale.z = value;
        });

      const cupController = this.getCupController(object);
      if (cupController) {
        const liquidState = cupController.GetLiquidState();
        const liquidFolder = this.gui.addFolder("Liquid");
        liquidFolder.open();

        liquidFolder
          .add(liquidState, "fillLevel", 0, 1, 0.01)
          .name("Fill Level")
          .onChange((value: number) => {
            cupController.SetFillLevel(value);
          });

        liquidFolder
          .addColor(liquidState, "liquidColor")
          .name("Liquid Color")
          .onChange((value: string) => {
            cupController.SetLiquidColor(value);
          });

        liquidFolder
          .add(liquidState, "liquidIor", 1.0, 2.5, 0.001)
          .name("Liquid IOR")
          .onChange((value: number) => {
            cupController.SetLiquidState({ liquidIor: value });
          });

        liquidFolder
          .add(liquidState, "causticsStrength", 0, 2, 0.01)
          .name("Caustics Strength")
          .onChange((value: number) => {
            cupController.SetLiquidState({ causticsStrength: value });
          });
      }

      if (this.materialManager) {
        const materials = this.materialManager.getMaterials();
        const materialOptions: Record<string, string> = {};
        for (const material of materials) {
          materialOptions[material.name] = material.id;
        }

        let assignedMesh: THREE.Mesh | null = null;
        object.traverse((child: THREE.Object3D) => {
          if (!assignedMesh && child instanceof THREE.Mesh) {
            assignedMesh = child as THREE.Mesh;
          }
        });
        const assignedThreeMaterial =
          assignedMesh !== null ? (assignedMesh as THREE.Mesh).material : null;
        const assignedMaterial =
          assignedThreeMaterial instanceof THREE.Material
            ? this.materialManager.getMaterialByThreeMaterial(
                assignedThreeMaterial,
              )
            : undefined;
        const activeMaterial =
          assignedMaterial ??
          (this.sceneObject.category === "object"
            ? (this.materialManager.initObjectDefault(
                this.sceneObject.type,
                object,
              ) ?? this.materialManager.getDefaultMaterial())
            : this.materialManager.initDefaultFromObject(object));

        this.gui
          .add(
            { material: activeMaterial?.id ?? materials[0]?.id ?? "" },
            "material",
            materialOptions,
          )
          .name("Material")
          .onChange((materialId: string) => {
            this.materialManager?.assignToObject(materialId, object);
            this.render();
          });

        if (activeMaterial) {
          const activeStandard =
            activeMaterial.material instanceof THREE.MeshStandardMaterial
              ? activeMaterial.material
              : null;
          const activeBaseColor = activeStandard
            ? `#${activeStandard.color.getHexString()}`
            : "#ffffff";
          const activeMetallic = activeStandard?.metalness ?? 0;
          const activeRoughness = activeStandard?.roughness ?? 0.5;
          const live = {
            baseTexture: activeMaterial.savedSettings.texturePath,
            color: activeBaseColor,
            metallic: activeMetallic,
            roughness: activeRoughness,
            metallicMap: activeMaterial.savedSettings.metallicMapPath,
            roughnessMap: activeMaterial.savedSettings.roughnessMapPath,
            normalMap: activeMaterial.savedSettings.normalMapPath,
            aoMap: activeMaterial.savedSettings.aoMapPath,
            displacementMap: activeMaterial.savedSettings.displacementMapPath,
            normalScale: activeMaterial.savedSettings.normalScale,
            aoIntensity: activeMaterial.savedSettings.aoIntensity,
            displacementScale: activeMaterial.savedSettings.displacementScale,
            tileX: activeStandard?.map?.repeat.x ?? 1,
            tileY: activeStandard?.map?.repeat.y ?? 1,
          };
          const liveFolder = this.gui.addFolder(
            this.materialManager.isDefaultMaterial(activeMaterial.id)
              ? "Default Material"
              : "Assigned Material",
          );
          liveFolder.open();
          const toOptions = (
            kind:
              | "base"
              | "metallic"
              | "roughness"
              | "normal"
              | "ao"
              | "displacement",
          ): Record<string, string | null> => {
            const options: Record<string, string | null> = { None: null };
            for (const asset of this.materialManager!.getAssetsByKind(kind)) {
              options[asset.name] = asset.path;
            }
            return options;
          };
          const textureOptions = {
            base: toOptions("base"),
            metallic: toOptions("metallic"),
            roughness: toOptions("roughness"),
            normal: toOptions("normal"),
            ao: toOptions("ao"),
            displacement: toOptions("displacement"),
          };
          addMaterialPropertyControls(
            liveFolder,
            live,
            textureOptions,
            (next) => {
              const asset = this.materialManager
                ?.getAssets()
                .find((item) => item.path === next.baseTexture);
              this.materialManager?.updateLive(activeMaterial.id, {
                color: next.color,
                metalness: next.metallic,
                roughness: next.roughness,
                texturePath: next.baseTexture,
                textureAssetName: asset?.name ?? null,
                metallicMapPath: next.metallicMap,
                metallicMapAssetName:
                  this.materialManager
                    ?.getAssets()
                    .find((item) => item.path === next.metallicMap)?.name ??
                  null,
                roughnessMapPath: next.roughnessMap,
                roughnessMapAssetName:
                  this.materialManager
                    ?.getAssets()
                    .find((item) => item.path === next.roughnessMap)?.name ??
                  null,
                normalMapPath: next.normalMap,
                normalMapAssetName:
                  this.materialManager
                    ?.getAssets()
                    .find((item) => item.path === next.normalMap)?.name ?? null,
                aoMapPath: next.aoMap,
                aoMapAssetName:
                  this.materialManager
                    ?.getAssets()
                    .find((item) => item.path === next.aoMap)?.name ?? null,
                displacementMapPath: next.displacementMap,
                displacementMapAssetName:
                  this.materialManager
                    ?.getAssets()
                    .find((item) => item.path === next.displacementMap)?.name ??
                  null,
                normalScale: next.normalScale,
                aoIntensity: next.aoIntensity,
                displacementScale: next.displacementScale,
                tileX: next.tileX,
                tileY: next.tileY,
              });
              this.materialManager?.assignToObject(activeMaterial.id, object);
            },
          );
        }
      }
    }

    const materials = this.getMaterials();
    if (
      materials.length > 0 &&
      !(this.sceneObject.category === "object" && this.materialManager)
    ) {
      this.gui
        .addColor(appearance, "color")
        .name("Color")
        .onChange((value: string) => {
          for (const material of materials) {
            if (material instanceof THREE.MeshStandardMaterial) {
              material.color.set(value);
            }
          }
        });
    }

    if (
      object instanceof THREE.DirectionalLight ||
      object instanceof THREE.PointLight ||
      object instanceof THREE.SpotLight
    ) {
      const lightState = {
        color: `#${object.color.getHexString()}`,
        intensity: object.intensity,
      };

      this.gui
        .addColor(lightState, "color")
        .name("Light Color")
        .onChange((value: string) => {
          object.color.set(value);
          this.onSceneChange?.();
          if (object instanceof THREE.PointLight) {
            this.syncLinkedLampBulb(object);
          }
        });
      this.gui
        .add(lightState, "intensity", 0)
        .name("Intensity")
        .onChange((value: number) => {
          object.intensity = value;
          this.onSceneChange?.();
          if (object instanceof THREE.PointLight) {
            this.syncLinkedLampBulb(object);
          }
        });
    }

    if (object instanceof THREE.PointLight) {
      const pointState = {
        distance: object.distance,
        decay: object.decay,
      };

      this.gui
        .add(pointState, "distance", 0, 50, 0.1)
        .name("Distance")
        .onChange((value: number) => {
          object.distance = value;
          this.onSceneChange?.();
        });
      this.gui
        .add(pointState, "decay", 0, 4, 0.05)
        .name("Decay")
        .onChange((value: number) => {
          object.decay = value;
          this.onSceneChange?.();
        });
    }

    if (object instanceof THREE.HemisphereLight) {
      const lightState = {
        skyColor: `#${object.color.getHexString()}`,
        groundColor: `#${object.groundColor.getHexString()}`,
        intensity: object.intensity,
      };

      this.gui
        .addColor(lightState, "skyColor")
        .name("Sky Color")
        .onChange((value: string) => {
          object.color.set(value);
          this.onSceneChange?.();
        });
      this.gui
        .addColor(lightState, "groundColor")
        .name("Ground Color")
        .onChange((value: string) => {
          object.groundColor.set(value);
          this.onSceneChange?.();
        });
      this.gui
        .add(lightState, "intensity", 0)
        .name("Intensity")
        .onChange((value: number) => {
          object.intensity = value;
          this.onSceneChange?.();
        });
    }

    if (object instanceof THREE.PerspectiveCamera) {
      const cameraState = {
        fov: object.fov,
        near: object.near,
        far: object.far,
      };

      this.gui
        .add(cameraState, "fov", 1, 179)
        .name("Field of View")
        .onChange((value: number) => {
          object.fov = value;
          object.updateProjectionMatrix();
        });
      this.gui
        .add(cameraState, "near", 0.01)
        .name("Near")
        .onChange((value: number) => {
          object.near = value;
          object.updateProjectionMatrix();
        });
      this.gui
        .add(cameraState, "far", 0.1)
        .name("Far")
        .onChange((value: number) => {
          object.far = value;
          object.updateProjectionMatrix();
        });
    }

    this.gui
      .add(
        {
          reset: () => {
            this.resetSelectedObject();
          },
        },
        "reset",
      )
      .name("Reset");
  } // render

  private resetSelectedObject(): void {
    if (!this.sceneObject) return;

    const object = this.sceneObject.object;

    if (this.sceneObject.category === "object") {
      object.position.set(0, 0, 0);
      object.rotation.set(0, 0, 0);
      object.scale.set(1, 1, 1);

      const cupController = this.getCupController(object);
      cupController?.SetLiquidState({
        fillLevel: 0,
        liquidColor: "#e07a5f",
        liquidIor: 1.333,
        causticsStrength: 0.65,
      });
    }

    if (object instanceof THREE.PerspectiveCamera) {
      object.position.set(5, 4, 6);
      object.rotation.set(0, 0, 0);
      object.fov = 60;
      object.near = 0.1;
      object.far = 1000;
      object.updateProjectionMatrix();
    }

    if (object instanceof THREE.DirectionalLight) {
      object.position.set(3, 7, 4);
      object.rotation.set(0, 0, 0);
      object.color.set(0xffffff);
      object.intensity = 3;
    }

    if (object instanceof THREE.HemisphereLight) {
      object.position.set(0, 0, 0);
      object.rotation.set(0, 0, 0);
      object.color.set(0xffffff);
      object.groundColor.set(0x444444);
      object.intensity = 2;
    }

    if (object instanceof THREE.PointLight) {
      object.position.set(0, 0.66, 0);
      object.rotation.set(0, 0, 0);
      object.color.set(0xffb36b);
      object.intensity = 22;
      object.distance = 14;
      object.decay = 2;
    }

    this.onSceneChange?.();
    this.render();
  } // resetSelectedObject

  private getMaterials(): THREE.Material[] {
    const materials: THREE.Material[] = [];

    this.sceneObject?.object.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;

      const childMaterials = Array.isArray(child.material)
        ? child.material
        : [child.material];

      for (const material of childMaterials) {
        if (!materials.includes(material)) {
          materials.push(material);
        }
      }
    });

    return materials;
  } // getMaterials

  private syncLinkedLampBulb(object: THREE.Object3D): void {
    const directController = object.userData.ownerLampController as
      | Partial<LampControllerHandle>
      | undefined;
    if (typeof directController?.SyncBulbWithLight === "function") {
      directController.SyncBulbWithLight();
      return;
    }

    const ownerLampId = object.userData.ownerLampId as string | undefined;
    if (!ownerLampId || !this.objectManager) return;

    const ownerLamp = this.objectManager.getObject(ownerLampId);
    const controller = ownerLamp?.object.userData.lampController as
      | Partial<LampControllerHandle>
      | undefined;
    controller?.SyncBulbWithLight?.();
  } // syncLinkedLampBulb
}
