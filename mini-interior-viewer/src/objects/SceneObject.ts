import * as THREE from "three";

export type SceneItemType =
  | "chair"
  | "sphere"
  | "cube"
  | "desk"
  | "cup"
  | "directionalLight"
  | "hemisphereLight"
  | "camera";

export type SceneItemCategory = "object" | "light" | "camera";

export interface SceneItem {
  id: string;
  name: string;
  type: SceneItemType;
  category: SceneItemCategory;
  object: THREE.Object3D;
}

export type ObjectType = "chair" | "sphere" | "cube" | "desk" | "cup";

export interface SceneObject extends SceneItem {
  category: SceneItemCategory;
}
