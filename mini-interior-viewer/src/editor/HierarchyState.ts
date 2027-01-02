import type { CategoryKey } from "./HierarchyTreeRenderer";

export class HierarchyState {
  public isCollapsed = false;
  public sceneOpen = true;
  public selectedId: string | null = null;
  public suppressInspectorId: string | null = null;
  public movingId: string | null = null;
  public readonly openCategories = new Set<CategoryKey>([
    "objects",
    "lights",
    "cameras",
    "materials",
  ]);

  public toggleCategory(key: CategoryKey): void {
    if (this.openCategories.has(key)) this.openCategories.delete(key);
    else this.openCategories.add(key);
  } // toggleCategory

  public select(id: string): void {
    this.selectedId = id;
  } // select

  public clearSelection(): void {
    this.selectedId = null;
  } // clearSelection

  public startMoving(id: string): void {
    this.movingId = id;
  } // startMoving

  public finishMoving(): void {
    this.movingId = null;
  } // finishMoving
}
