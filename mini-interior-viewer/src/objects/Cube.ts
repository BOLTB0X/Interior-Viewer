import * as THREE from "three";

export class Cube {
  public create(): THREE.Mesh {
    const geometry = new THREE.BoxGeometry(1, 1, 1);

    const material = new THREE.MeshStandardMaterial({
      color: 0xffaa55,
      roughness: 0.5,
    });

    const mesh = new THREE.Mesh(geometry, material);

    mesh.castShadow = true;
    mesh.receiveShadow = true;

    mesh.name = "Cube";

    return mesh;
  }
}
