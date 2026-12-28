import GUI from "lil-gui";
import * as THREE from "three";

import { MaterialManager, type SceneMaterial } from "./MaterialManager";
import { addMaterialPropertyControls } from "./MaterialControls";

export class MaterialInspector {
  private container: HTMLElement;
  private manager: MaterialManager;
  private gui: GUI | null = null;
  private sceneMaterial: SceneMaterial | null = null;
  private isVisible = false;
  private closeButton: HTMLButtonElement;

  constructor(container: HTMLElement, manager: MaterialManager) {
    this.container = container;
    this.manager = manager;

    this.closeButton = document.createElement("button");
    this.closeButton.className = "inspector-close";
    this.closeButton.textContent = "×";
    this.closeButton.setAttribute("aria-label", "Close Material Inspector");

    this.closeButton.addEventListener("click", () => {
      this.close();
    });

    this.container.appendChild(this.closeButton);
  }

  public select(sceneMaterial: SceneMaterial | null): void {
    this.sceneMaterial = sceneMaterial;
    if (sceneMaterial && this.isVisible) this.render();
  } // select

  public open(sceneMaterial: SceneMaterial): void {
    this.sceneMaterial = sceneMaterial;
    this.isVisible = true;
    this.render();
  } // select

  public close(): void {
    if (this.sceneMaterial) {
      this.manager.discardChanges(this.sceneMaterial.id);
    }
    this.isVisible = false;
    this.gui?.destroy();
    this.gui = null;
    this.container.classList.remove("is-visible");
  } // close

  public render(): void {
    this.gui?.destroy();
    this.gui = null;

    if (!this.sceneMaterial || !this.isVisible) return;

    const sceneMaterial = this.sceneMaterial;
    const assets = this.manager.getAssets();
    const textureOptions = {
      base: this.toOptions(this.manager.getAssetsByKind("base")),
      metallic: this.toOptions(this.manager.getAssetsByKind("metallic")),
      roughness: this.toOptions(this.manager.getAssetsByKind("roughness")),
      normal: this.toOptions(this.manager.getAssetsByKind("normal")),
      ao: this.toOptions(this.manager.getAssetsByKind("ao")),
      displacement: this.toOptions(
        this.manager.getAssetsByKind("displacement"),
      ),
    };

    const saved = this.manager.getSavedSettings(sceneMaterial.id);
    if (!saved) return;

    const isGlassMaterial =
      (sceneMaterial.material instanceof THREE.MeshPhysicalMaterial &&
        sceneMaterial.material.transmission > 0) ||
      /glass/i.test(sceneMaterial.name);

    const state = {
      name: saved.name,
      shader: saved.shader,
      baseTexture: saved.texturePath,
      color: saved.color,
      metallic: saved.metalness,
      roughness: saved.roughness,
      causticsStrength: saved.causticsStrength,
      metallicMap: saved.metallicMapPath,
      roughnessMap: saved.roughnessMapPath,
      normalMap: saved.normalMapPath,
      aoMap: saved.aoMapPath,
      displacementMap: saved.displacementMapPath,
      normalScale: saved.normalScale,
      aoIntensity: saved.aoIntensity,
      displacementScale: saved.displacementScale,
      tileX: saved.tileX,
      tileY: saved.tileY,
    };

    this.gui = new GUI({
      container: this.container,
      title: `Material - ${sceneMaterial.name}`,
    });
    this.container.classList.add("is-visible");

    this.gui
      .add(state, "name")
      .name("Name")
      .onChange((value: string) => {
        state.name = value;
      });

    this.gui
      .add(state, "shader", ["Standard", "Lit"])
      .name("Shader")
      .onChange((value: "Standard" | "Lit") => {
        state.shader = value;
      });

    addMaterialPropertyControls(
      this.gui,
      state,
      textureOptions,
      () => undefined,
    );

    if (isGlassMaterial) {
      this.gui
        .add(state, "causticsStrength", 0, 2, 0.01)
        .name("Caustics Strength")
        .onChange((value: number) => {
          this.manager.updateLive(sceneMaterial.id, {
            causticsStrength: value,
          });
        });
    }

    this.gui
      .add(
        {
          save: () => {
            const asset = assets.find(
              (item) => item.path === state.baseTexture,
            );
            this.manager.saveSettings(sceneMaterial.id, {
              name: state.name.trim() || sceneMaterial.name,
              shader: state.shader,
              color: state.color,
              metalness: state.metallic,
              roughness: state.roughness,
              envMapIntensity: saved.envMapIntensity,
              causticsStrength: state.causticsStrength,
              texturePath: state.baseTexture,
              textureAssetName: asset?.name ?? null,
              metallicMapPath: state.metallicMap,
              metallicMapAssetName:
                assets.find((item) => item.path === state.metallicMap)?.name ??
                null,
              roughnessMapPath: state.roughnessMap,
              roughnessMapAssetName:
                assets.find((item) => item.path === state.roughnessMap)?.name ??
                null,
              normalMapPath: state.normalMap,
              normalMapAssetName:
                assets.find((item) => item.path === state.normalMap)?.name ??
                null,
              aoMapPath: state.aoMap,
              aoMapAssetName:
                assets.find((item) => item.path === state.aoMap)?.name ?? null,
              displacementMapPath: state.displacementMap,
              displacementMapAssetName:
                assets.find((item) => item.path === state.displacementMap)
                  ?.name ?? null,
              normalScale: state.normalScale,
              aoIntensity: state.aoIntensity,
              displacementScale: state.displacementScale,
              tileX: state.tileX,
              tileY: state.tileY,
            });
            this.manager.renameMaterial(
              sceneMaterial.id,
              state.name.trim() || sceneMaterial.name,
            );
            this.render();
          },
        },
        "save",
      )
      .name("Save");

    this.gui
      .add(
        {
          cancel: () => {
            this.manager.discardChanges(sceneMaterial.id);
            this.close();
          },
        },
        "cancel",
      )
      .name("Cancel");
  } // render

  private toOptions(
    assets: { name: string; path: string }[],
  ): Record<string, string | null> {
    const options: Record<string, string | null> = { None: null };
    for (const asset of assets) options[asset.name] = asset.path;
    return options;
  }
}
