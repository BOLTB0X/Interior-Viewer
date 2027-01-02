import type { ObjectType } from "../objects/SceneObject";
import type {
  MaterialManager,
  MaterialShader,
  SceneMaterial,
} from "../materials/MaterialManager";

export class HierarchyMenus {
  private readonly materialManager: MaterialManager;

  constructor(materialManager: MaterialManager) {
    this.materialManager = materialManager;
  } // constructor

  public showObjectMenu(
    folder: HTMLElement,
    onCreate: (type: ObjectType) => void,
  ): void {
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
        onCreate(option.type);
      });
      menu.appendChild(item);
    }
    folder.appendChild(menu);
  } // showObjectMenu

  public showMaterialMenu(
    folder: HTMLElement,
    onCreate: (material: SceneMaterial) => void,
  ): void {
    folder.querySelector(".unity-create-menu")?.remove();
    const menu = document.createElement("div");
    menu.className = "unity-create-menu";
    for (const shader of ["Standard", "Lit"] as MaterialShader[]) {
      const item = document.createElement("button");
      item.type = "button";
      item.textContent =
        shader === "Lit" ? "Lit (Standard preview)" : "Standard";
      item.addEventListener("click", (event) => {
        event.stopPropagation();
        const count = this.materialManager.getMaterials().length + 1;
        onCreate(
          this.materialManager.createMaterial(
            `${shader} Material ${count}`,
            shader,
          ),
        );
      });
      menu.appendChild(item);
    }
    folder.appendChild(menu);
  } // showMaterialMenu
}
