import ambientLightIconUrl from "../assets/ambientLight.png";
import cameraIconUrl from "../assets/camera.png";
import directionalLightIconUrl from "../assets/directionalLight.png";
import pointLightIconUrl from "../assets/pointLight.png";

import type { ObjectManager } from "../objects/ObjectManager";
import type { SceneObject } from "../objects/SceneObject";
import type {
  MaterialManager,
  SceneMaterial,
} from "../materials/MaterialManager";
import type { HierarchyState } from "./HierarchyState";
import type { HierarchyObjectActions } from "./HierarchyObjectActions";

export interface HierarchyRowCallbacks {
  onSelect: (object: SceneObject) => void;
  onInspectorOpen: (object: SceneObject) => void;
  onMoveStart: (object: SceneObject) => void;
  onMoveEnd: (object: SceneObject) => void;
  onMaterialOpen: (material: SceneMaterial) => void;
  onEnvironmentToggle: (enabled: boolean) => void;
  onEnvironmentBake: () => void;
  onEnvironmentOpen: () => void;
  onPostProcessOpen: () => void;
  onPostProcessToggle: (enabled: boolean) => void;
  onSceneChange: () => void;
  onRender: () => void;
  onMoveToggle: (object: SceneObject) => void;
  onDelete: (id: string) => void;
} // HierarchyRowCallbacks

export class HierarchyRowFactory {
  private environmentEnabled = true;
  private postProcessEnabled = true;
  private readonly objectManager: ObjectManager;
  private readonly materialManager: MaterialManager;
  private readonly state: HierarchyState;
  private readonly actions: HierarchyObjectActions;
  private readonly callbacks: HierarchyRowCallbacks;

  constructor(
    objectManager: ObjectManager,
    materialManager: MaterialManager,
    state: HierarchyState,
    actions: HierarchyObjectActions,
    callbacks: HierarchyRowCallbacks,
  ) {
    this.objectManager = objectManager;
    this.materialManager = materialManager;
    this.state = state;
    this.actions = actions;
    this.callbacks = callbacks;
  } // constructor

  public createFolder(
    label: string,
    kind: "scene" | "category",
    isOpen: boolean,
    depth = 0,
    onAdd?: () => void,
  ): HTMLElement {
    const row = document.createElement("div");
    row.className = `unity-folder-row unity-${kind}-row`;
    row.style.paddingLeft = `${12 + depth * 22}px`;
    const caret = document.createElement("span");
    caret.className = "unity-caret";
    caret.textContent = isOpen ? "⌄" : "›";
    const icon = document.createElement("span");
    icon.className = "unity-folder-icon";
    icon.textContent = "▰";
    const name = document.createElement("span");
    name.className = "unity-folder-name";
    name.textContent = label;
    row.append(caret, icon, name);
    if (onAdd) {
      const add = document.createElement("button");
      add.className = "unity-add-button";
      add.textContent = "+";
      add.title = "Create";
      add.addEventListener("click", (event) => {
        event.stopPropagation();
        onAdd();
      });
      row.appendChild(add);
    }
    return row;
  } // createFolder

  public createMaterialRow(material: SceneMaterial): HTMLElement {
    const row = document.createElement("div");
    row.className = "unity-item-row unity-material-row";
    row.style.paddingLeft = "58px";
    const icon = document.createElement("span");
    icon.className = "unity-object-icon unity-material-icon";
    const path = material.texturePath ?? material.savedSettings.texturePath;
    const asset = path
      ? this.materialManager.getAssets().find((item) => item.path === path)
      : undefined;
    if (asset) {
      const image = document.createElement("img");
      image.src = asset.url;
      image.alt = "";
      icon.appendChild(image);
    } else {
      icon.style.backgroundColor = material.material.color.getStyle();
    }
    const name = document.createElement("span");
    name.className = "unity-item-name";
    name.textContent = material.name;
    row.append(icon, name);
    if (!this.materialManager.isProtectedDefaultMaterial(material.id)) {
      const remove = document.createElement("button");
      remove.className = "unity-row-action unity-delete";
      remove.textContent = "×";
      remove.title = "Delete Material";
      remove.addEventListener("click", (event) => {
        event.stopPropagation();
        this.materialManager.deleteMaterial(
          material.id,
          this.objectManager.getObjects().map((item) => item.object),
        );
        this.callbacks.onRender();
      });
      row.appendChild(remove);
    }
    row.addEventListener("click", () =>
      this.callbacks.onMaterialOpen(material),
    );
    return row;
  } // createMaterialRow

  public createItemRow(sceneObject: SceneObject): HTMLElement {
    const row = document.createElement("div");
    row.className = "unity-item-row";
    row.classList.toggle(
      "is-selected",
      sceneObject.id === this.state.selectedId,
    );
    row.classList.toggle("is-moving", sceneObject.id === this.state.movingId);
    row.dataset.objectId = sceneObject.id;
    row.style.paddingLeft = sceneObject.category === "object" ? "58px" : "76px";
    const icon = document.createElement("span");
    icon.className = "unity-object-icon";
    const imageUrl = this.getIconUrl(sceneObject);
    if (imageUrl) {
      const image = document.createElement("img");
      image.src = imageUrl;
      image.alt = "";
      icon.appendChild(image);
    } else {
      icon.textContent = this.getObjectIcon(sceneObject);
    }
    const name = document.createElement("span");
    name.className = "unity-item-name";
    name.textContent = sceneObject.name;
    const eye = document.createElement("button");
    eye.className = "unity-eye";
    eye.textContent = sceneObject.object.visible ? "◉" : "○";
    eye.title = sceneObject.object.visible ? "Hide" : "Show";
    eye.addEventListener("click", (event) => {
      event.stopPropagation();
      const visible = !sceneObject.object.visible;
      this.actions.setVisibility(sceneObject, visible);
      this.callbacks.onSceneChange();
      this.callbacks.onRender();
    });
    row.append(icon, name);
    if (sceneObject.category === "object") {
      const move = document.createElement("button");
      move.className = "unity-row-action unity-move";
      move.textContent =
        sceneObject.id === this.state.movingId ? "Finish" : "Move";
      move.title = move.textContent;
      move.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        this.state.suppressInspectorId = sceneObject.id;
        this.callbacks.onSelect(sceneObject);
        this.callbacks.onMoveToggle(sceneObject);
        if (this.state.movingId === sceneObject.id) this.callbacks.onRender();
      });
      const remove = document.createElement("button");
      remove.className = "unity-row-action unity-delete";
      remove.textContent = "×";
      remove.title = "Delete";
      remove.addEventListener("click", (event) => {
        event.stopPropagation();
        this.callbacks.onDelete(sceneObject.id);
      });
      row.append(move, remove);
    }
    row.append(eye);
    row.addEventListener("click", () => {
      this.callbacks.onSelect(sceneObject);
      if (this.state.suppressInspectorId === sceneObject.id) {
        this.state.suppressInspectorId = null;
        return;
      }
      this.callbacks.onInspectorOpen(sceneObject);
    });
    return row;
  } // createItemRow

  public createEnvironmentRow(): HTMLElement {
    const row = document.createElement("div");
    row.className = "unity-item-row unity-environment-row";
    row.style.paddingLeft = "34px";
    const icon = document.createElement("span");
    icon.className = "unity-object-icon";
    icon.textContent = "◐";
    const name = document.createElement("span");
    name.className = "unity-item-name";
    name.textContent = "Environment Map";
    const eye = document.createElement("button");
    eye.className = "unity-eye";
    eye.textContent = this.environmentEnabled ? "◉" : "○";
    eye.title = this.environmentEnabled ? "Disable" : "Enable";
    eye.addEventListener("click", (event) => {
      event.stopPropagation();
      this.environmentEnabled = !this.environmentEnabled;
      this.callbacks.onEnvironmentToggle(this.environmentEnabled);
      this.callbacks.onRender();
    });
    row.addEventListener("click", (event) => {
      event.stopPropagation();
      this.callbacks.onEnvironmentOpen();
    });
    row.append(icon, name, eye);
    return row;
  } // createEnvironmentRow

  public createPostProcessRow(): HTMLElement {
    const row = document.createElement("div");
    row.className = "unity-item-row unity-postprocess-row";
    row.style.paddingLeft = "34px";
    const icon = document.createElement("span");
    icon.className = "unity-object-icon";
    icon.textContent = "🪄";
    const name = document.createElement("span");
    name.className = "unity-item-name";
    name.textContent = "Post Process";
    const eye = document.createElement("button");
    eye.className = "unity-eye";
    eye.textContent = this.postProcessEnabled ? "◉" : "○";
    eye.title = this.postProcessEnabled ? "Disable" : "Enable";
    eye.addEventListener("click", (event) => {
      event.stopPropagation();
      this.postProcessEnabled = !this.postProcessEnabled;
      this.callbacks.onPostProcessToggle(this.postProcessEnabled);
      this.callbacks.onRender();
    });
    row.addEventListener("click", (event) => {
      event.stopPropagation();
      this.callbacks.onPostProcessOpen();
    });
    row.append(icon, name, eye);
    return row;
  } // createPostProcessRow

  private getIconUrl(sceneObject: SceneObject): string | null {
    if (sceneObject.type === "camera") return cameraIconUrl;
    if (sceneObject.type === "hemisphereLight") return ambientLightIconUrl;
    if (sceneObject.type === "pointLight") return pointLightIconUrl;
    if (sceneObject.type === "directionalLight") return directionalLightIconUrl;
    return null;
  } // getIconUrl

  private getObjectIcon(sceneObject: SceneObject): string {
    if (sceneObject.type === "sphere") return "●";
    if (sceneObject.type === "chair") return "𓀻";
    if (sceneObject.type === "desk") return "𓊳";
    if (sceneObject.type === "cup") return "𖠚";
    if (sceneObject.type === "lamp") return "𖡊";
    if (sceneObject.type === "cube") return "■";
    return "◇";
  } // getObjectIcon
}
