import type { ObjectType, SceneObject } from "../objects/SceneObject";
import type {
  MaterialManager,
  SceneMaterial,
} from "../materials/MaterialManager";
import type { ObjectManager } from "../objects/ObjectManager";
import { HierarchyState } from "./HierarchyState";
import { HierarchyObjectActions } from "./HierarchyObjectActions";
import { HierarchyMenus } from "./HierarchyMenus";
import {
  HierarchyRowFactory,
  type HierarchyRowCallbacks,
} from "./HierarchyRowFactory";
import { HierarchyTreeRenderer } from "./HierarchyTreeRenderer";

export class HierarchyPanel {
  private readonly state = new HierarchyState();
  private readonly objectManager: ObjectManager;
  private readonly actions: HierarchyObjectActions;
  private readonly menus: HierarchyMenus;
  private readonly rowFactory: HierarchyRowFactory;
  private readonly renderer: HierarchyTreeRenderer;

  private onInspectorOpen?: (object: SceneObject) => void;
  private onMaterialOpen?: (material: SceneMaterial) => void;
  private onSelect?: (object: SceneObject | null) => void;
  private onMoveStart?: (object: SceneObject) => void;
  private onMoveEnd?: (object: SceneObject) => void;
  private onEnvironmentToggle?: (enabled: boolean) => void;
  private onEnvironmentBake?: () => void;
  private onEnvironmentOpen?: () => void;
  private onPostProcessOpen?: () => void;
  private onPostProcessToggle?: (enabled: boolean) => void;
  private onCollapseChange?: (collapsed: boolean) => void;
  private onSceneChange?: () => void;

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
    onSceneChange?: () => void,
    onEnvironmentOpen?: () => void,
    onPostProcessToggle?: (enabled: boolean) => void,
  ) {
    this.objectManager = objectManager;
    this.onSelect = onSelect;
    this.onMoveStart = onMoveStart;
    this.onMoveEnd = onMoveEnd;
    this.onInspectorOpen = onInspectorOpen;
    this.onMaterialOpen = onMaterialOpen;
    this.onEnvironmentToggle = onEnvironmentToggle;
    this.onEnvironmentBake = onEnvironmentBake;
    this.onEnvironmentOpen = onEnvironmentOpen;
    this.onPostProcessOpen = onPostProcessOpen;
    this.onPostProcessToggle = onPostProcessToggle;
    this.onCollapseChange = onCollapseChange;
    this.onSceneChange = onSceneChange;
    this.actions = new HierarchyObjectActions(objectManager);
    this.menus = new HierarchyMenus(materialManager);

    const rowCallbacks: HierarchyRowCallbacks = {
      onSelect: (object) => this.selectObject(object.id),
      onInspectorOpen: (object) => this.onInspectorOpen?.(object),
      onMoveStart: (object) => this.onMoveStart?.(object),
      onMoveEnd: (object) => this.onMoveEnd?.(object),
      onMaterialOpen: (material) => this.onMaterialOpen?.(material),
      onEnvironmentToggle: (enabled) => this.onEnvironmentToggle?.(enabled),
      onEnvironmentBake: () => this.onEnvironmentBake?.(),
      onEnvironmentOpen: () => this.onEnvironmentOpen?.(),
      onPostProcessOpen: () => this.onPostProcessOpen?.(),
      onPostProcessToggle: (enabled) =>
        this.onPostProcessToggle?.(enabled),
      onSceneChange: () => this.onSceneChange?.(),
      onRender: () => this.render(),
      onMoveToggle: (object) => this.toggleMove(object),
      onDelete: (id) => this.deleteObject(id),
    };
    this.rowFactory = new HierarchyRowFactory(
      objectManager,
      materialManager,
      this.state,
      this.actions,
      rowCallbacks,
    );
    this.renderer = new HierarchyTreeRenderer(
      container,
      objectManager,
      materialManager,
      this.state,
      this.rowFactory,
      this.menus,
      {
        onCreateObject: (type) => this.createAndMove(type),
        onCreateMaterial: () => this.render(),
        onCollapseChange: (collapsed) => this.onCollapseChange?.(collapsed),
        onRender: () => this.render(),
      },
    );
    this.render();
  }

  public SetCollapsed(collapsed: boolean): void {
    if (this.state.isCollapsed === collapsed) return;
    this.state.isCollapsed = collapsed;
    this.onCollapseChange?.(collapsed);
    this.render();
  } // SetCollapsed

  public IsCollapsed(): boolean {
    return this.state.isCollapsed;
  } // IsCollapsed

  public render(): void {
    this.renderer.render();
  } // render

  public finishMove(sceneObject: SceneObject): void {
    if (this.state.movingId !== sceneObject.id) return;
    this.state.finishMoving();
    this.onMoveEnd?.(sceneObject);
    this.render();
  } // finishMove

  public refresh(): void {
    this.render();
  } // refresh

  public getSelectedId(): string | null {
    return this.state.selectedId;
  } // getSelectedId

  private createAndMove(type: ObjectType): void {
    const sceneObject = this.objectManager.createObject(type);
    this.state.select(sceneObject.id);
    this.onSelect?.(sceneObject);
    this.state.startMoving(sceneObject.id);
    this.onMoveStart?.(sceneObject);
    this.state.openCategories.add("objects");
    this.render();
  } // createAndMove

  private selectObject(id: string): void {
    this.state.select(id);
    this.onSelect?.(this.objectManager.getObject(id) ?? null);
  } // selectObject

  private toggleMove(sceneObject: SceneObject): void {
    if (this.state.movingId === sceneObject.id) {
      this.finishMove(sceneObject);
      return;
    }
    if (this.state.movingId !== null) {
      const previous = this.objectManager.getObject(this.state.movingId);
      if (previous) this.finishMove(previous);
    }
    this.state.startMoving(sceneObject.id);
    this.onMoveStart?.(sceneObject);
  } // toggleMove

  private deleteObject(id: string): void {
    const result = this.actions.delete(id);
    const sceneObject = result.sceneObject;
    const linkedLightId = result.linkedLightId;
    this.onSceneChange?.();
    if (
      this.state.movingId === id ||
      (linkedLightId && this.state.movingId === linkedLightId)
    ) {
      this.state.finishMoving();
      if (sceneObject) this.onMoveEnd?.(sceneObject);
    }
    if (
      this.state.selectedId === id ||
      (linkedLightId && this.state.selectedId === linkedLightId)
    ) {
      this.state.clearSelection();
      this.onSelect?.(null);
    }
    this.render();
  } // deleteObject
}
