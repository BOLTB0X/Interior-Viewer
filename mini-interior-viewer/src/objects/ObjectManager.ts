import * as THREE from "three";

import { Chair } from "./Chair";
import { Cube } from "./Cube";
import { Desk } from "./Desk";
import { Sphere } from "./Sphere";
import { Cup } from "./Cup";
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

  constructor(scene: THREE.Scene, materialManager?: MaterialManager) {
    this.scene = scene;
    this.materialManager = materialManager ?? null;
  }

  public setMaterialManager(materialManager: MaterialManager): void {
    this.materialManager = materialManager;
  } // setMaterialManager

  public createObject(type: ObjectType): SceneObject {
    const id = crypto.randomUUID();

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
    } // createObject

    const name = `${type}_${this.objects.size + 1}`;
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

    return sceneObject;
  } // createObject

  public getObjects(): SceneObject[] {
    return Array.from(this.objects.values());
  } // getObjects

  public getObject(id: string): SceneObject | undefined {
    return this.objects.get(id);
  } // getObject

  public removeObject(id: string): void {
    const sceneObject = this.objects.get(id);

    if (!sceneObject) return;

    this.scene.remove(sceneObject.object);
    this.objects.delete(id);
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
    if (object.parent !== this.scene) {
      this.scene.add(object);
    }

    return sceneObject;
  } // registerObject
}
