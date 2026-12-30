// import ambientLightIconUrl from "../assets/ambientLight.png";
// import cameraIconUrl from "../assets/camera.png";
// import directionalLightIconUrl from "../assets/directionalLight.png";

// import { ObjectManager } from "../objects/ObjectManager";
// import type { ObjectType, SceneObject } from "../objects/SceneObject";
// import {
//   MaterialManager,
//   type SceneMaterial,
// } from "../materials/MaterialManager";

// type CategoryKey = "objects" | "lights" | "cameras" | "materials";

// export class HierarchyPanel {
//   private container: HTMLElement;
//   private objectManager: ObjectManager;
//   private materialManager: MaterialManager;
//   private folderElements = new Map<string, HTMLElement>();

//   private selectedId: string | null = null;
//   private suppressInspectorId: string | null = null;
//   private movingId: string | null = null;
//   private deletedObjects = new Map<string, SceneObject>();
//   private sceneOpen = true;
//   private openCategories = new Set<CategoryKey>([
//     "objects",
//     "lights",
//     "cameras",
//     "materials",
//   ]);

//   private onInspectorOpen?: (object: SceneObject) => void;
//   private onMaterialOpen?: (material: SceneMaterial) => void;
//   private onSelect?: (object: SceneObject | null) => void;
//   private onMoveStart?: (object: SceneObject) => void;
//   private onMoveEnd?: (object: SceneObject) => void;

//   private environmentEnabled = true;
//   private onEnvironmentToggle?: (enabled: boolean) => void;
//   private onEnvironmentBake?: () => void;
//   private onPostProcessOpen?: () => void;

//   constructor(
//     container: HTMLElement,
//     objectManager: ObjectManager,
//     materialManager: MaterialManager,
//     onSelect?: (object: SceneObject | null) => void,
//     onMoveStart?: (object: SceneObject) => void,
//     onMoveEnd?: (object: SceneObject) => void,
//     onInspectorOpen?: (object: SceneObject) => void,
//     onMaterialOpen?: (material: SceneMaterial) => void,
//     onEnvironmentToggle?: (enabled: boolean) => void,
//     onEnvironmentBake?: () => void,
//     onPostProcessOpen?: () => void,
//   ) {
//     this.container = container;
//     this.objectManager = objectManager;
//     this.materialManager = materialManager;
//     this.onSelect = onSelect;
//     this.onMoveStart = onMoveStart;
//     this.onMoveEnd = onMoveEnd;
//     this.onInspectorOpen = onInspectorOpen;
//     this.onMaterialOpen = onMaterialOpen;
//     this.onEnvironmentToggle = onEnvironmentToggle;
//     this.onEnvironmentBake = onEnvironmentBake;
//     this.onPostProcessOpen = onPostProcessOpen;
//     this.render();
//   }

//   public render(): void {
//     this.container.replaceChildren();
//     this.container.classList.add("scene-hierarchy-tree");
//     this.folderElements.clear();

//     const tree = document.createElement("div");
//     tree.className = "unity-hierarchy";

//     const title = document.createElement("div");
//     title.className = "unity-hierarchy-title";
//     title.textContent = "Hierarchy";
//     tree.appendChild(title);

//     const sceneRow = this.createFolderRow("Scene", "scene", this.sceneOpen);
//     sceneRow.addEventListener("click", () => {
//       this.sceneOpen = !this.sceneOpen;
//       this.render();
//     });
//     tree.appendChild(sceneRow);

//     if (this.sceneOpen) {
//       this.addCategory(tree, "objects", "Objects");
//       this.addCategory(tree, "lights", "Lights");
//       this.addCategory(tree, "cameras", "Cameras");
//       this.addCategory(tree, "materials", "Materials");
//       this.addEnvironmentRow(tree);
//       this.addPostProcessRow(tree);
//     }

//     this.container.appendChild(tree);
//   } // render

//   private addCategory(
//     tree: HTMLElement,
//     key: CategoryKey,
//     label: string,
//   ): void {
//     const isOpen = this.openCategories.has(key);
//     const folder = this.createFolderRow(
//       label,
//       "category",
//       isOpen,
//       1,
//       key === "objects"
//         ? () => this.showCreateMenu(folder)
//         : key === "materials"
//           ? () => this.showMaterialCreateMenu(folder)
//           : undefined,
//     );
//     folder.addEventListener("click", () => {
//       if (isOpen) this.openCategories.delete(key);
//       else this.openCategories.add(key);
//       this.render();
//     });
//     tree.appendChild(folder);

//     if (!isOpen) return;

//     if (key === "materials") {
//       for (const material of this.materialManager.getMaterials()) {
//         tree.appendChild(this.createMaterialRow(material));
//       }
//       return;
//     }

//     const items = this.objectManager.getObjects().filter((item) => {
//       if (key === "objects") return item.category === "object";
//       if (key === "lights") return item.category === "light";
//       return item.category === "camera";
//     });

//     for (const item of items) {
//       tree.appendChild(this.createItemRow(item));
//     }
//   } // addCategory

//   private createFolderRow(
//     label: string,
//     kind: "scene" | "category",
//     isOpen: boolean,
//     depth = 0,
//     onAdd?: () => void,
//   ): HTMLElement {
//     const row = document.createElement("div");
//     row.className = `unity-folder-row unity-${kind}-row`;
//     row.style.paddingLeft = `${12 + depth * 22}px`;

//     const caret = document.createElement("span");
//     caret.className = "unity-caret";
//     caret.textContent = isOpen ? "⌄" : "›";

//     const folderIcon = document.createElement("span");
//     folderIcon.className = "unity-folder-icon";
//     folderIcon.textContent = "▰";

//     const name = document.createElement("span");
//     name.className = "unity-folder-name";
//     name.textContent = label;

//     row.append(caret, folderIcon, name);

//     if (onAdd) {
//       const add = document.createElement("button");
//       add.className = "unity-add-button";
//       add.textContent = "+";
//       add.title = "Create object";
//       add.addEventListener("click", (event) => {
//         event.stopPropagation();
//         onAdd();
//       });
//       row.appendChild(add);
//     }
//     return row;
//   } // createFolderRow

//   private showCreateMenu(folder: HTMLElement): void {
//     folder.querySelector(".unity-create-menu")?.remove();

//     const menu = document.createElement("div");
//     menu.className = "unity-create-menu";

//     const options: Array<{ label: string; type: ObjectType }> = [
//       { label: "Sphere", type: "sphere" },
//       { label: "Cube", type: "cube" },
//       { label: "Chair", type: "chair" },
//       { label: "Desk", type: "desk" },
//       { label: "Cup", type: "cup" },
//       { label: "Lamp", type: "lamp" },
//     ];

//     for (const option of options) {
//       const item = document.createElement("button");
//       item.type = "button";
//       item.textContent = option.label;
//       item.addEventListener("click", (event) => {
//         event.stopPropagation();
//         this.createAndMove(option.type);
//       });
//       menu.appendChild(item);
//     }

//     folder.appendChild(menu);
//   } // showCreateMenu

//   private showMaterialCreateMenu(folder: HTMLElement): void {
//     folder.querySelector(".unity-create-menu")?.remove();

//     const menu = document.createElement("div");
//     menu.className = "unity-create-menu";

//     for (const shader of ["Standard", "Lit"] as const) {
//       const item = document.createElement("button");
//       item.type = "button";
//       item.textContent =
//         shader === "Lit" ? "Lit (Standard preview)" : "Standard";
//       item.addEventListener("click", (event) => {
//         event.stopPropagation();
//         const count = this.materialManager.getMaterials().length + 1;
//         const material = this.materialManager.createMaterial(
//           `${shader} Material ${count}`,
//           shader,
//         );
//         this.render();
//         this.onMaterialOpen?.(material);
//       });
//       menu.appendChild(item);
//     }

//     folder.appendChild(menu);
//   } // showMaterialCreateMenu

//   private createMaterialRow(sceneMaterial: SceneMaterial): HTMLElement {
//     const row = document.createElement("div");
//     row.className = "unity-item-row unity-material-row";
//     row.style.paddingLeft = "58px";

//     const icon = document.createElement("span");
//     icon.className = "unity-object-icon";
//     icon.textContent = "●";

//     const name = document.createElement("span");
//     name.className = "unity-item-name";
//     name.textContent = sceneMaterial.name;

//     row.append(icon, name);

//     if (!this.materialManager.isProtectedDefaultMaterial(sceneMaterial.id)) {
//       const remove = document.createElement("button");
//       remove.className = "unity-row-action unity-delete";
//       remove.textContent = "×";
//       remove.title = "Delete Material";
//       remove.style.display = "block";
//       remove.addEventListener("click", (event) => {
//         event.stopPropagation();
//         this.materialManager.deleteMaterial(
//           sceneMaterial.id,
//           this.objectManager.getObjects().map((item) => item.object),
//         );
//         this.render();
//       });
//       row.append(remove);
//     }

//     row.addEventListener("click", () => {
//       this.onMaterialOpen?.(sceneMaterial);
//     });
//     return row;
//   } // createMaterialRow

//   private createAndMove(type: ObjectType): void {
//     const sceneObject = this.objectManager.createObject(type);
//     this.selectedId = sceneObject.id;
//     this.onSelect?.(sceneObject);
//     this.movingId = sceneObject.id;
//     this.onMoveStart?.(sceneObject);
//     this.openCategories.add("objects");
//     this.render();
//   } // createAndMove

//   private createItemRow(sceneObject: SceneObject): HTMLElement {
//     const row = document.createElement("div");
//     row.className = "unity-item-row";
//     row.classList.toggle("is-selected", sceneObject.id === this.selectedId);
//     row.classList.toggle("is-moving", sceneObject.id === this.movingId);
//     row.dataset.objectId = sceneObject.id;
//     row.style.paddingLeft = sceneObject.category === "object" ? "58px" : "76px";
//     this.folderElements.set(sceneObject.id, row);

//     const icon = document.createElement("span");
//     icon.className = "unity-object-icon";

//     const imageUrl = this.getIconUrl(sceneObject);
//     if (imageUrl) {
//       const image = document.createElement("img");
//       image.src = imageUrl;
//       image.alt = "";
//       icon.appendChild(image);
//     } else {
//       icon.textContent = this.getObjectIcon(sceneObject);
//     }

//     const name = document.createElement("span");
//     name.className = "unity-item-name";
//     name.textContent = sceneObject.name;

//     const eye = document.createElement("button");
//     eye.className = "unity-eye";
//     eye.textContent = sceneObject.object.visible ? "◉" : "○";
//     eye.title = sceneObject.object.visible ? "Hide" : "Show";
//     eye.addEventListener("click", (event) => {
//       event.stopPropagation();
//       const nextVisible = !sceneObject.object.visible;
//       this.setObjectVisibilitySynced(sceneObject, nextVisible);
//       this.render();
//     });

//     row.append(icon, name);

//     if (sceneObject.category === "object") {
//       const move = document.createElement("button");
//       move.className = "unity-row-action unity-move";
//       move.textContent = sceneObject.id === this.movingId ? "Finish" : "Move";
//       move.title = move.textContent;
//       move.addEventListener("click", (event) => {
//         event.preventDefault();
//         event.stopPropagation();
//         event.stopImmediatePropagation();

//         this.suppressInspectorId = sceneObject.id;
//         this.selectObject(sceneObject.id);
//         this.toggleMove(sceneObject);
//         if (this.movingId === sceneObject.id) {
//           this.render();
//         }
//       });

//       const remove = document.createElement("button");
//       remove.className = "unity-row-action unity-delete";
//       remove.textContent = "×";
//       remove.title = "Delete";
//       remove.addEventListener("click", (event) => {
//         event.stopPropagation();
//         this.deleteObject(sceneObject.id);
//       });
//       row.append(move, remove);
//     }

//     row.append(eye);
//     row.addEventListener("click", () => {
//       this.selectObject(sceneObject.id);
//       if (this.suppressInspectorId === sceneObject.id) {
//         this.suppressInspectorId = null;
//         return;
//       }
//       this.onInspectorOpen?.(sceneObject);
//     });

//     return row;
//   } // createItemRow

//   private getIconUrl(sceneObject: SceneObject): string | null {
//     if (sceneObject.type === "camera") return cameraIconUrl;
//     if (sceneObject.type === "hemisphereLight") return ambientLightIconUrl;
//     if (
//       sceneObject.type === "directionalLight" ||
//       sceneObject.type === "pointLight"
//     ) {
//       return directionalLightIconUrl;
//     }
//     return null;
//   } // getIconUrl

//   private getObjectIcon(sceneObject: SceneObject): string {
//     if (sceneObject.type === "pointLight") return "✦";
//     if (sceneObject.type === "sphere") return "●";
//     if (sceneObject.type === "chair") return "🪑";
//     if (sceneObject.type === "desk") return "┏━┓";
//     return "◇";
//   } // getObjectIcon

//   private selectObject(id: string): void {
//     this.selectedId = id;
//     const object = this.objectManager.getObject(id);
//     this.onSelect?.(object ?? null);
//     this.updateSelectionStyle();
//   } // selectObject

//   private toggleMove(sceneObject: SceneObject): void {
//     if (this.movingId === sceneObject.id) {
//       this.finishMove(sceneObject);
//       return;
//     }
//     if (this.movingId !== null) {
//       const previousObject = this.objectManager.getObject(this.movingId);
//       if (previousObject) this.finishMove(previousObject);
//     }
//     this.movingId = sceneObject.id;
//     this.onMoveStart?.(sceneObject);
//   } // toggleMove

//   public finishMove(sceneObject: SceneObject): void {
//     if (this.movingId !== sceneObject.id) return;
//     this.movingId = null;
//     this.onMoveEnd?.(sceneObject);
//     this.render();
//   } // finishMove

//   private deleteObject(id: string): void {
//     const sceneObject = this.objectManager.getObject(id);
//     const linkedLightId = sceneObject?.object.userData.linkedLightId as
//       | string
//       | undefined;

//     if (sceneObject) this.deletedObjects.set(id, sceneObject);
//     if (linkedLightId) {
//       const linkedLight = this.objectManager.getObject(linkedLightId);
//       if (linkedLight) this.deletedObjects.set(linkedLightId, linkedLight);
//     }

//     this.objectManager.removeObject(id);

//     if (
//       this.movingId === id ||
//       (linkedLightId && this.movingId === linkedLightId)
//     ) {
//       this.movingId = null;
//       if (sceneObject) this.onMoveEnd?.(sceneObject);
//     }
//     if (
//       this.selectedId === id ||
//       (linkedLightId && this.selectedId === linkedLightId)
//     ) {
//       this.selectedId = null;
//       this.onSelect?.(null);
//     }
//     this.render();
//   } // deleteObject

//   public refresh(): void {
//     this.render();
//   } // refresh

//   public getSelectedId(): string | null {
//     return this.selectedId;
//   } // getSelectedId

//   private updateSelectionStyle(): void {
//     for (const [id, element] of this.folderElements) {
//       element.classList.toggle("is-selected", id === this.selectedId);
//     }
//   } // updateSelectionStyle

//   private addEnvironmentRow(tree: HTMLElement): void {
//     const row = document.createElement("div");
//     row.className = "unity-item-row unity-environment-row";
//     row.style.paddingLeft = "34px";

//     const icon = document.createElement("span");
//     icon.className = "unity-object-icon";
//     icon.textContent = "◐";

//     const name = document.createElement("span");
//     name.className = "unity-item-name";
//     name.textContent = "Environment Map";

//     const bake = document.createElement("button");
//     bake.type = "button";
//     bake.className = "unity-row-action unity-bake";
//     bake.textContent = "Bake";
//     bake.title = "Bake Environment Map";
//     bake.style.display = "inline-flex";
//     bake.style.alignItems = "center";
//     bake.addEventListener("click", (event) => {
//       event.stopPropagation();
//       this.onEnvironmentBake?.();
//     });

//     const eye = document.createElement("button");
//     eye.type = "button";
//     eye.className = "unity-eye";
//     eye.textContent = this.environmentEnabled ? "◉" : "○";
//     eye.title = this.environmentEnabled
//       ? "Disable Environment Map"
//       : "Enable Environment Map";
//     eye.addEventListener("click", (event) => {
//       event.stopPropagation();
//       this.environmentEnabled = !this.environmentEnabled;
//       this.onEnvironmentToggle?.(this.environmentEnabled);
//       this.render();
//     });

//     row.append(icon, name, bake, eye);
//     tree.appendChild(row);
//   } // addEnvironmentRow

//   private setObjectVisibilitySynced(
//     sceneObject: SceneObject,
//     visible: boolean,
//   ): void {
//     sceneObject.object.visible = visible;

//     const lampController = sceneObject.object.userData.lampController as
//       | { SetEnabled?: (enabled: boolean) => void }
//       | undefined;
//     lampController?.SetEnabled?.(visible);

//     const linkedLightId = sceneObject.object.userData.linkedLightId as
//       | string
//       | undefined;
//     if (linkedLightId) {
//       const linkedLight = this.objectManager.getObject(linkedLightId);
//       if (linkedLight) {
//         linkedLight.object.visible = visible;
//       }
//     }

//     const ownerLampId = sceneObject.object.userData.ownerLampId as
//       | string
//       | undefined;
//     if (ownerLampId) {
//       const ownerLamp = this.objectManager.getObject(ownerLampId);
//       if (ownerLamp) {
//         const ownerController = ownerLamp.object.userData.lampController as
//           | { SetEnabled?: (enabled: boolean) => void }
//           | undefined;
//         ownerController?.SetEnabled?.(visible);
//       }
//     }
//   } // setObjectVisibilitySynced

//   private addPostProcessRow(tree: HTMLElement): void {
//     const row = document.createElement("div");
//     row.className = "unity-item-row unity-postprocess-row";
//     row.style.paddingLeft = "34px";

//     const icon = document.createElement("span");
//     icon.className = "unity-object-icon";
//     icon.textContent = "🪄";

//     const name = document.createElement("span");
//     name.className = "unity-item-name";
//     name.textContent = "Post Process";

//     row.addEventListener("click", (event) => {
//       event.stopPropagation();
//       this.onPostProcessOpen?.();
//     });

//     row.append(icon, name);
//     tree.appendChild(row);
//   } // addPostProcessRow
// }
import ambientLightIconUrl from "../assets/ambientLight.png";
import cameraIconUrl from "../assets/camera.png";
import directionalLightIconUrl from "../assets/directionalLight.png";

import { ObjectManager } from "../objects/ObjectManager";
import type { ObjectType, SceneObject } from "../objects/SceneObject";
import {
  MaterialManager,
  type SceneMaterial,
} from "../materials/MaterialManager";

type CategoryKey = "objects" | "lights" | "cameras" | "materials";

export class HierarchyPanel {
  private container: HTMLElement;
  private objectManager: ObjectManager;
  private materialManager: MaterialManager;
  private folderElements = new Map<string, HTMLElement>();

  private isCollapsed = false;
  private selectedId: string | null = null;
  private suppressInspectorId: string | null = null;
  private movingId: string | null = null;
  private deletedObjects = new Map<string, SceneObject>();
  private sceneOpen = true;
  private openCategories = new Set<CategoryKey>([
    "objects",
    "lights",
    "cameras",
    "materials",
  ]);

  private onInspectorOpen?: (object: SceneObject) => void;
  private onMaterialOpen?: (material: SceneMaterial) => void;
  private onSelect?: (object: SceneObject | null) => void;
  private onMoveStart?: (object: SceneObject) => void;
  private onMoveEnd?: (object: SceneObject) => void;

  private environmentEnabled = true;
  private onEnvironmentToggle?: (enabled: boolean) => void;
  private onEnvironmentBake?: () => void;
  private onPostProcessOpen?: () => void;
  private onCollapseChange?: (collapsed: boolean) => void;

  constructor(
    container: HTMLElement,
    objectManager: ObjectManager,
    materialManager: MaterialManager,
    onSelect?: (object: SceneObject | null) => void,
    onMoveStart?: (object: SceneObject) => void,
    onMoveEnd?: (object: SceneObject) => void,
    onInspectorOpen?: (object: SceneObject) => void,
    onMaterialOpen?: (material: SceneMaterial) => void,
    onEnvironmentToggle?: (enabled: boolean) => void,
    onEnvironmentBake?: () => void,
    onPostProcessOpen?: () => void,
    onCollapseChange?: (collapsed: boolean) => void,
  ) {
    this.container = container;
    this.objectManager = objectManager;
    this.materialManager = materialManager;
    this.onSelect = onSelect;
    this.onMoveStart = onMoveStart;
    this.onMoveEnd = onMoveEnd;
    this.onInspectorOpen = onInspectorOpen;
    this.onMaterialOpen = onMaterialOpen;
    this.onEnvironmentToggle = onEnvironmentToggle;
    this.onEnvironmentBake = onEnvironmentBake;
    this.onPostProcessOpen = onPostProcessOpen;
    this.onCollapseChange = onCollapseChange;
    this.render();
  }

  public SetCollapsed(collapsed: boolean): void {
    if (this.isCollapsed === collapsed) return;
    this.isCollapsed = collapsed;
    this.onCollapseChange?.(this.isCollapsed);
    this.render();
  } // SetCollapsed

  public IsCollapsed(): boolean {
    return this.isCollapsed;
  } // IsCollapsed

  public render(): void {
    this.container.replaceChildren();
    this.container.classList.add("scene-hierarchy-tree");
    this.folderElements.clear();

    const tree = document.createElement("div");
    tree.className = "unity-hierarchy";
    tree.classList.toggle("is-collapsed", this.isCollapsed);

    const title = document.createElement("div");
    title.className = "unity-hierarchy-title";

    const titleText = document.createElement("span");
    titleText.textContent = "Hierarchy";

    const collapseButton = document.createElement("button");
    collapseButton.type = "button";
    collapseButton.className = "unity-collapse-button";
    collapseButton.textContent = this.isCollapsed ? "+" : "−";
    collapseButton.title = this.isCollapsed
      ? "Expand Hierarchy"
      : "Collapse Hierarchy";
    collapseButton.addEventListener("click", (event) => {
      event.stopPropagation();
      this.SetCollapsed(!this.isCollapsed);
    });

    title.append(titleText, collapseButton);
    tree.appendChild(title);

    if (this.isCollapsed) {
      this.container.appendChild(tree);
      return;
    }

    const sceneRow = this.createFolderRow("Scene", "scene", this.sceneOpen);
    sceneRow.addEventListener("click", () => {
      this.sceneOpen = !this.sceneOpen;
      this.render();
    });
    tree.appendChild(sceneRow);

    if (this.sceneOpen) {
      this.addCategory(tree, "objects", "Objects");
      this.addCategory(tree, "lights", "Lights");
      this.addCategory(tree, "cameras", "Cameras");
      this.addCategory(tree, "materials", "Materials");
      this.addEnvironmentRow(tree);
      this.addPostProcessRow(tree);
    }

    this.container.appendChild(tree);
  } // render

  private addCategory(
    tree: HTMLElement,
    key: CategoryKey,
    label: string,
  ): void {
    const isOpen = this.openCategories.has(key);
    const folder = this.createFolderRow(
      label,
      "category",
      isOpen,
      1,
      key === "objects"
        ? () => this.showCreateMenu(folder)
        : key === "materials"
          ? () => this.showMaterialCreateMenu(folder)
          : undefined,
    );
    folder.addEventListener("click", () => {
      if (isOpen) this.openCategories.delete(key);
      else this.openCategories.add(key);
      this.render();
    });
    tree.appendChild(folder);

    if (!isOpen) return;

    if (key === "materials") {
      for (const material of this.materialManager.getMaterials()) {
        tree.appendChild(this.createMaterialRow(material));
      }
      return;
    }

    const items = this.objectManager.getObjects().filter((item) => {
      if (key === "objects") return item.category === "object";
      if (key === "lights") return item.category === "light";
      return item.category === "camera";
    });

    for (const item of items) {
      tree.appendChild(this.createItemRow(item));
    }
  } // addCategory

  private createFolderRow(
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

    const folderIcon = document.createElement("span");
    folderIcon.className = "unity-folder-icon";
    folderIcon.textContent = "▰";

    const name = document.createElement("span");
    name.className = "unity-folder-name";
    name.textContent = label;

    row.append(caret, folderIcon, name);

    if (onAdd) {
      const add = document.createElement("button");
      add.className = "unity-add-button";
      add.textContent = "+";
      add.title = "Create object";
      add.addEventListener("click", (event) => {
        event.stopPropagation();
        onAdd();
      });
      row.appendChild(add);
    }
    return row;
  } // createFolderRow

  private showCreateMenu(folder: HTMLElement): void {
    folder.querySelector(".unity-create-menu")?.remove();

    const menu = document.createElement("div");
    menu.className = "unity-create-menu";

    const options: Array<{ label: string; type: ObjectType }> = [
      { label: "Sphere", type: "sphere" },
      { label: "Cube", type: "cube" },
      { label: "Chair", type: "chair" },
      { label: "Desk", type: "desk" },
      { label: "Cup", type: "cup" },
      { label: "Lamp", type: "lamp" },
    ];

    for (const option of options) {
      const item = document.createElement("button");
      item.type = "button";
      item.textContent = option.label;
      item.addEventListener("click", (event) => {
        event.stopPropagation();
        this.createAndMove(option.type);
      });
      menu.appendChild(item);
    }

    folder.appendChild(menu);
  } // showCreateMenu

  private showMaterialCreateMenu(folder: HTMLElement): void {
    folder.querySelector(".unity-create-menu")?.remove();

    const menu = document.createElement("div");
    menu.className = "unity-create-menu";

    for (const shader of ["Standard", "Lit"] as const) {
      const item = document.createElement("button");
      item.type = "button";
      item.textContent =
        shader === "Lit" ? "Lit (Standard preview)" : "Standard";
      item.addEventListener("click", (event) => {
        event.stopPropagation();
        const count = this.materialManager.getMaterials().length + 1;
        const material = this.materialManager.createMaterial(
          `${shader} Material ${count}`,
          shader,
        );
        this.render();
        this.onMaterialOpen?.(material);
      });
      menu.appendChild(item);
    }

    folder.appendChild(menu);
  } // showMaterialCreateMenu

  private createMaterialRow(sceneMaterial: SceneMaterial): HTMLElement {
    const row = document.createElement("div");
    row.className = "unity-item-row unity-material-row";
    row.style.paddingLeft = "58px";

    const icon = document.createElement("span");
    icon.className = "unity-object-icon";
    icon.textContent = "●";

    const name = document.createElement("span");
    name.className = "unity-item-name";
    name.textContent = sceneMaterial.name;

    row.append(icon, name);

    if (!this.materialManager.isProtectedDefaultMaterial(sceneMaterial.id)) {
      const remove = document.createElement("button");
      remove.className = "unity-row-action unity-delete";
      remove.textContent = "×";
      remove.title = "Delete Material";
      remove.style.display = "block";
      remove.addEventListener("click", (event) => {
        event.stopPropagation();
        this.materialManager.deleteMaterial(
          sceneMaterial.id,
          this.objectManager.getObjects().map((item) => item.object),
        );
        this.render();
      });
      row.append(remove);
    }

    row.addEventListener("click", () => {
      this.onMaterialOpen?.(sceneMaterial);
    });
    return row;
  } // createMaterialRow

  private createAndMove(type: ObjectType): void {
    const sceneObject = this.objectManager.createObject(type);
    this.selectedId = sceneObject.id;
    this.onSelect?.(sceneObject);
    this.movingId = sceneObject.id;
    this.onMoveStart?.(sceneObject);
    this.openCategories.add("objects");
    this.render();
  } // createAndMove

  private createItemRow(sceneObject: SceneObject): HTMLElement {
    const row = document.createElement("div");
    row.className = "unity-item-row";
    row.classList.toggle("is-selected", sceneObject.id === this.selectedId);
    row.classList.toggle("is-moving", sceneObject.id === this.movingId);
    row.dataset.objectId = sceneObject.id;
    row.style.paddingLeft = sceneObject.category === "object" ? "58px" : "76px";
    this.folderElements.set(sceneObject.id, row);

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
      const nextVisible = !sceneObject.object.visible;
      this.setObjectVisibilitySynced(sceneObject, nextVisible);
      this.render();
    });

    row.append(icon, name);

    if (sceneObject.category === "object") {
      const move = document.createElement("button");
      move.className = "unity-row-action unity-move";
      move.textContent = sceneObject.id === this.movingId ? "Finish" : "Move";
      move.title = move.textContent;
      move.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();

        this.suppressInspectorId = sceneObject.id;
        this.selectObject(sceneObject.id);
        this.toggleMove(sceneObject);
        if (this.movingId === sceneObject.id) {
          this.render();
        }
      });

      const remove = document.createElement("button");
      remove.className = "unity-row-action unity-delete";
      remove.textContent = "×";
      remove.title = "Delete";
      remove.addEventListener("click", (event) => {
        event.stopPropagation();
        this.deleteObject(sceneObject.id);
      });
      row.append(move, remove);
    }

    row.append(eye);
    row.addEventListener("click", () => {
      this.selectObject(sceneObject.id);
      if (this.suppressInspectorId === sceneObject.id) {
        this.suppressInspectorId = null;
        return;
      }
      this.onInspectorOpen?.(sceneObject);
    });

    return row;
  } // createItemRow

  private getIconUrl(sceneObject: SceneObject): string | null {
    if (sceneObject.type === "camera") return cameraIconUrl;
    if (sceneObject.type === "hemisphereLight") return ambientLightIconUrl;
    if (
      sceneObject.type === "directionalLight" ||
      sceneObject.type === "pointLight"
    ) {
      return directionalLightIconUrl;
    }
    return null;
  } // getIconUrl

  private getObjectIcon(sceneObject: SceneObject): string {
    if (sceneObject.type === "pointLight") return "✦";
    if (sceneObject.type === "sphere") return "●";
    if (sceneObject.type === "chair") return "🪑";
    if (sceneObject.type === "desk") return "┏━┓";
    return "◇";
  } // getObjectIcon

  private selectObject(id: string): void {
    this.selectedId = id;
    const object = this.objectManager.getObject(id);
    this.onSelect?.(object ?? null);
    this.updateSelectionStyle();
  } // selectObject

  private toggleMove(sceneObject: SceneObject): void {
    if (this.movingId === sceneObject.id) {
      this.finishMove(sceneObject);
      return;
    }
    if (this.movingId !== null) {
      const previousObject = this.objectManager.getObject(this.movingId);
      if (previousObject) this.finishMove(previousObject);
    }
    this.movingId = sceneObject.id;
    this.onMoveStart?.(sceneObject);
  } // toggleMove

  public finishMove(sceneObject: SceneObject): void {
    if (this.movingId !== sceneObject.id) return;
    this.movingId = null;
    this.onMoveEnd?.(sceneObject);
    this.render();
  } // finishMove

  private deleteObject(id: string): void {
    const sceneObject = this.objectManager.getObject(id);
    const linkedLightId = sceneObject?.object.userData.linkedLightId as
      | string
      | undefined;

    if (sceneObject) this.deletedObjects.set(id, sceneObject);
    if (linkedLightId) {
      const linkedLight = this.objectManager.getObject(linkedLightId);
      if (linkedLight) this.deletedObjects.set(linkedLightId, linkedLight);
    }

    this.objectManager.removeObject(id);

    if (
      this.movingId === id ||
      (linkedLightId && this.movingId === linkedLightId)
    ) {
      this.movingId = null;
      if (sceneObject) this.onMoveEnd?.(sceneObject);
    }
    if (
      this.selectedId === id ||
      (linkedLightId && this.selectedId === linkedLightId)
    ) {
      this.selectedId = null;
      this.onSelect?.(null);
    }
    this.render();
  } // deleteObject

  public refresh(): void {
    this.render();
  } // refresh

  public getSelectedId(): string | null {
    return this.selectedId;
  } // getSelectedId

  private updateSelectionStyle(): void {
    for (const [id, element] of this.folderElements) {
      element.classList.toggle("is-selected", id === this.selectedId);
    }
  } // updateSelectionStyle

  private addEnvironmentRow(tree: HTMLElement): void {
    const row = document.createElement("div");
    row.className = "unity-item-row unity-environment-row";
    row.style.paddingLeft = "34px";

    const icon = document.createElement("span");
    icon.className = "unity-object-icon";
    icon.textContent = "◐";

    const name = document.createElement("span");
    name.className = "unity-item-name";
    name.textContent = "Environment Map";

    const bake = document.createElement("button");
    bake.type = "button";
    bake.className = "unity-row-action unity-bake";
    bake.textContent = "Bake";
    bake.title = "Bake Environment Map";
    bake.style.display = "inline-flex";
    bake.style.alignItems = "center";
    bake.addEventListener("click", (event) => {
      event.stopPropagation();
      this.onEnvironmentBake?.();
    });

    const eye = document.createElement("button");
    eye.type = "button";
    eye.className = "unity-eye";
    eye.textContent = this.environmentEnabled ? "◉" : "○";
    eye.title = this.environmentEnabled
      ? "Disable Environment Map"
      : "Enable Environment Map";
    eye.addEventListener("click", (event) => {
      event.stopPropagation();
      this.environmentEnabled = !this.environmentEnabled;
      this.onEnvironmentToggle?.(this.environmentEnabled);
      this.render();
    });

    row.append(icon, name, bake, eye);
    tree.appendChild(row);
  } // addEnvironmentRow

  private setObjectVisibilitySynced(
    sceneObject: SceneObject,
    visible: boolean,
  ): void {
    sceneObject.object.visible = visible;

    const lampController = sceneObject.object.userData.lampController as
      | { SetEnabled?: (enabled: boolean) => void }
      | undefined;
    lampController?.SetEnabled?.(visible);

    const linkedLightId = sceneObject.object.userData.linkedLightId as
      | string
      | undefined;
    if (linkedLightId) {
      const linkedLight = this.objectManager.getObject(linkedLightId);
      if (linkedLight) {
        linkedLight.object.visible = visible;
      }
    }

    const ownerLampId = sceneObject.object.userData.ownerLampId as
      | string
      | undefined;
    if (ownerLampId) {
      const ownerLamp = this.objectManager.getObject(ownerLampId);
      if (ownerLamp) {
        const ownerController = ownerLamp.object.userData.lampController as
          | { SetEnabled?: (enabled: boolean) => void }
          | undefined;
        ownerController?.SetEnabled?.(visible);
      }
    }
  } // setObjectVisibilitySynced

  private addPostProcessRow(tree: HTMLElement): void {
    const row = document.createElement("div");
    row.className = "unity-item-row unity-postprocess-row";
    row.style.paddingLeft = "34px";

    const icon = document.createElement("span");
    icon.className = "unity-object-icon";
    icon.textContent = "🪄";

    const name = document.createElement("span");
    name.className = "unity-item-name";
    name.textContent = "Post Process";

    row.addEventListener("click", (event) => {
      event.stopPropagation();
      this.onPostProcessOpen?.();
    });

    row.append(icon, name);
    tree.appendChild(row);
  } // addPostProcessRow
}
