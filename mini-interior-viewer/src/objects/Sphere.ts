import * as THREE from "three";

export class Sphere {
  public create(): THREE.Mesh {
    const geometry = new THREE.SphereGeometry(0.75, 32, 32);

    const material = new THREE.MeshStandardMaterial({
      color: 0x6699ff,
      roughness: 0.5,
    });

    const mesh = new THREE.Mesh(geometry, material);

    mesh.castShadow = true;
    mesh.receiveShadow = true;

    mesh.name = "Sphere";

    return mesh;
  }
}
