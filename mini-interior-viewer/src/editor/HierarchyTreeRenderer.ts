import type { ObjectManager } from "../objects/ObjectManager";
import type { MaterialManager } from "../materials/MaterialManager";
import type { HierarchyState } from "./HierarchyState";
import type { HierarchyRowFactory } from "./HierarchyRowFactory";
import type { HierarchyMenus } from "./HierarchyMenus";
import type { ObjectType } from "../objects/SceneObject";

export type CategoryKey = "objects" | "lights" | "cameras" | "materials";

export interface HierarchyTreeCallbacks {
  onCreateObject: (type: ObjectType) => void;
  onCreateMaterial: () => void;
  onCollapseChange: (collapsed: boolean) => void;
  onRender: () => void;
}

export class HierarchyTreeRenderer {
  private readonly container: HTMLElement;
  private readonly objectManager: ObjectManager;
  private readonly materialManager: MaterialManager;
  private readonly state: HierarchyState;
  private readonly rowFactory: HierarchyRowFactory;
  private readonly menus: HierarchyMenus;
  private readonly callbacks: HierarchyTreeCallbacks;

  constructor(
    container: HTMLElement,
    objectManager: ObjectManager,
    materialManager: MaterialManager,
    state: HierarchyState,
    rowFactory: HierarchyRowFactory,
    menus: HierarchyMenus,
    callbacks: HierarchyTreeCallbacks,
  ) {
    this.container = container;
    this.objectManager = objectManager;
    this.materialManager = materialManager;
    this.state = state;
    this.rowFactory = rowFactory;
    this.menus = menus;
    this.callbacks = callbacks;
  } // constructor

  public render(): void {
    this.container.replaceChildren();
    this.container.classList.add("scene-hierarchy-tree");
    const tree = document.createElement("div");
    tree.className = "unity-hierarchy";
    tree.classList.toggle("is-collapsed", this.state.isCollapsed);
    const title = document.createElement("div");
    title.className = "unity-hierarchy-title";
    const titleText = document.createElement("span");
    titleText.textContent = "Hierarchy";
    const collapse = document.createElement("button");
    collapse.type = "button";
    collapse.className = "unity-collapse-button";
    collapse.textContent = this.state.isCollapsed ? "+" : "−";
    collapse.title = this.state.isCollapsed
      ? "Expand Hierarchy"
      : "Collapse Hierarchy";
    collapse.addEventListener("click", (event) => {
      event.stopPropagation();
      this.state.isCollapsed = !this.state.isCollapsed;
      this.callbacks.onCollapseChange(this.state.isCollapsed);
      this.callbacks.onRender();
    });
    title.append(titleText, collapse);
    tree.appendChild(title);
    if (this.state.isCollapsed) {
      this.container.appendChild(tree);
      return;
    }

    const sceneRow = this.rowFactory.createFolder(
      "Scene",
      "scene",
      this.state.sceneOpen,
    );
    sceneRow.addEventListener("click", () => {
      this.state.sceneOpen = !this.state.sceneOpen;
      this.callbacks.onRender();
    });
    tree.appendChild(sceneRow);
    if (this.state.sceneOpen) {
      this.addCategory(tree, "objects", "Objects");
      this.addCategory(tree, "lights", "Lights");
      this.addCategory(tree, "cameras", "Cameras");
      this.addCategory(tree, "materials", "Materials");
      tree.appendChild(this.rowFactory.createEnvironmentRow());
      tree.appendChild(this.rowFactory.createPostProcessRow());
    }
    this.container.appendChild(tree);
  } // render

  private addCategory(
    tree: HTMLElement,
    key: CategoryKey,
    label: string,
  ): void {
    const isOpen = this.state.openCategories.has(key);
    const folder = this.rowFactory.createFolder(
      label,
      "category",
      isOpen,
      1,
      key === "objects"
        ? () => this.menus.showObjectMenu(folder, this.callbacks.onCreateObject)
        : key === "materials"
          ? () =>
              this.menus.showMaterialMenu(folder, () =>
                this.callbacks.onCreateMaterial(),
              )
          : undefined,
    );
    folder.addEventListener("click", () => {
      this.state.toggleCategory(key);
      this.callbacks.onRender();
    });
    tree.appendChild(folder);
    if (!isOpen) return;
    if (key === "materials") {
      for (const material of this.materialManager.getMaterials()) {
        tree.appendChild(this.rowFactory.createMaterialRow(material));
      }
      return;
    }
    const items = this.objectManager
      .getObjects()
      .filter(
        (item) =>
          item.category ===
          (key === "objects"
            ? "object"
            : key === "lights"
              ? "light"
              : "camera"),
      );
    for (const item of items)
      tree.appendChild(this.rowFactory.createItemRow(item));
  } // addCategory
}
