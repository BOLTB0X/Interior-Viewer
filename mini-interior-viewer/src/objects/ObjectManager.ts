import * as THREE from "three";

import { Chair } from "./Chair";
import { Cube } from "./Cube";
import { Desk } from "./Desk";
import { Sphere } from "./Sphere";
import { Cup } from "./Cup";
import { Lamp } from "./Lamp";
import type { MaterialManager } from "../materials/MaterialManager";

import type {
  SceneObject,
  ObjectType,
  SceneItemType,
  SceneItemCategory,
} from "./SceneObject";

export class ObjectManager {
  private scene: THREE.Scene;
  private objects: Map<string, SceneObject> = new Map();
  private materialManager: MaterialManager | null;
  private onObjectAdded?: (object: THREE.Object3D) => void;

  constructor(
    scene: THREE.Scene,
    materialManager?: MaterialManager,
    onObjectAdded?: (object: THREE.Object3D) => void,
  ) {
    this.scene = scene;
    this.materialManager = materialManager ?? null;
    this.onObjectAdded = onObjectAdded;
  }

  public setMaterialManager(materialManager: MaterialManager): void {
    this.materialManager = materialManager;
  } // setMaterialManager

  public createObject(type: ObjectType): SceneObject {
    const id = crypto.randomUUID();
    const name = `${type}_${this.objects.size + 1}`;

    if (type === "lamp") {
      const lamp = new Lamp({ castShadow: true });
      lamp.group.name = name;
      lamp.InitBulbMaterial(this.materialManager ?? undefined);

      this.materialManager?.initObjectDefault(type, lamp.group);

      const lampEntry: SceneObject = {
        id,
        name,
        type: "lamp",
        category: "object",
        object: lamp.group,
      };

      const lightId = crypto.randomUUID();
      const lightEntry: SceneObject = {
        id: lightId,
        name: `${name} Light`,
        type: "pointLight",
        category: "light",
        object: lamp.light,
      };

      lamp.group.userData.linkedLightId = lightId;
      lamp.group.userData.lampController = lamp;
      lamp.light.userData.ownerLampId = id;

      this.objects.set(id, lampEntry);
      this.objects.set(lightId, lightEntry);
      this.scene.add(lamp.group);
      this.onObjectAdded?.(lamp.group);

      return lampEntry;
    }

    let object: THREE.Object3D;

    switch (type) {
      case "chair":
        object = new Chair().create();
        break;
      case "cube":
        object = new Cube().create();
        break;
      case "sphere":
        object = new Sphere().create();
        break;
      case "desk":
        object = new Desk().create();
        break;
      case "cup":
        object = new Cup().create();
        break;
    }

    object.name = name;
    this.materialManager?.initObjectDefault(type, object);

    const sceneObject: SceneObject = {
      id,
      name,
      type,
      category: "object",
      object,
    };

    this.objects.set(id, sceneObject);
    this.scene.add(object);
    this.onObjectAdded?.(object);

    return sceneObject;
  } // createObject

  public getObjects(): SceneObject[] {
    return Array.from(this.objects.values());
  } // getObjects

  public getObject(id: string): SceneObject | undefined {
    return this.objects.get(id);
  } // getObject

  public removeObject(id: string, visited = new Set<string>()): boolean {
    if (visited.has(id)) return false;
    visited.add(id);

    const entry = this.objects.get(id);
    if (!entry) return false;

    const linkedLightId = entry.object.userData.linkedLightId as
      | string
      | undefined;

    entry.object.parent?.remove(entry.object);
    this.objects.delete(id);

    const lampController = entry.object.userData.lampController as
      | { Dispose?: () => void }
      | undefined;
    lampController?.Dispose?.();

    if (linkedLightId) {
      this.removeObject(linkedLightId, visited);
    }

    return true;
  } // removeObject

  public renameObject(id: string, newName: string): boolean {
    const sceneObject = this.objects.get(id);

    if (!sceneObject) {
      return false;
    }

    const trimmedName = newName.trim();

    if (trimmedName.length === 0) {
      return false;
    }

    sceneObject.name = trimmedName;
    sceneObject.object.name = trimmedName;

    return true;
  } // renameObject

  public registerObject(
    object: THREE.Object3D,
    type: SceneItemType,
    category: SceneItemCategory,
    name: string,
  ): SceneObject {
    const sceneObject: SceneObject = {
      id: crypto.randomUUID(),
      name,
      type,
      category,
      object,
    };

    object.name = name;

    if (category === "object") {
      this.materialManager?.initObjectDefault(type, object);
    }

    this.objects.set(sceneObject.id, sceneObject);

    // Scene에 이미 등록된 객체라면 중복 추가하지 않아도 됌
    if (!object.parent) {
      this.scene.add(object);
    }

    // if (object.parent !== this.scene) {
    //   this.scene.add(object);
    // }

    return sceneObject;
  } // registerObject
}
