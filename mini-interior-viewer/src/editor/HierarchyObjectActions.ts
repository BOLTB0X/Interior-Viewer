import type { ObjectManager } from "../objects/ObjectManager";
import type { SceneObject } from "../objects/SceneObject";

export class HierarchyObjectActions {
  private readonly objectManager: ObjectManager;

  constructor(objectManager: ObjectManager) {
    this.objectManager = objectManager;
  } // constructor

  public setVisibility(sceneObject: SceneObject, visible: boolean): void {
    sceneObject.object.visible = visible;

    const lampController = sceneObject.object.userData.lampController as
      | { SetEnabled?: (enabled: boolean) => void }
      | undefined;
    lampController?.SetEnabled?.(visible);

    const linkedLightId = sceneObject.object.userData.linkedLightId as
      | string
      | undefined;
    if (linkedLightId) {
      const linkedLight = this.objectManager.getObject(linkedLightId)?.object;
      if (linkedLight) linkedLight.visible = visible;
    }

    const ownerLampId = sceneObject.object.userData.ownerLampId as
      | string
      | undefined;
    if (ownerLampId) {
      const ownerController = this.objectManager.getObject(ownerLampId)?.object
        .userData.lampController as
        | { SetEnabled?: (enabled: boolean) => void }
        | undefined;
      ownerController?.SetEnabled?.(visible);
    }
  } // setVisibility

  public delete(id: string): {
    sceneObject?: SceneObject;
    linkedLightId?: string;
  } {
    const sceneObject = this.objectManager.getObject(id);
    const linkedLightId = sceneObject?.object.userData.linkedLightId as
      | string
      | undefined;
    this.objectManager.removeObject(id);
    return { sceneObject, linkedLightId };
  } // delete
}
