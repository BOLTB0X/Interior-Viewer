import * as THREE from "three";

export class Chair {
  public create(): THREE.Group {
    const group = new THREE.Group();

    group.name = "Chair";

    const woodMaterial = new THREE.MeshStandardMaterial({
      color: 0x8b4513,
      roughness: 0.65,
      metalness: 0.0,
    });

    const createBox = (
      width: number,
      height: number,
      depth: number,
      x: number,
      y: number,
      z: number,
    ): THREE.Mesh => {
      const geometry = new THREE.BoxGeometry(width, height, depth);

      const mesh = new THREE.Mesh(geometry, woodMaterial);

      mesh.position.set(x, y, z);

      mesh.castShadow = true;
      mesh.receiveShadow = true;

      group.add(mesh);

      return mesh;
    };

    // Seat
    createBox(1.5, 0.15, 1.5, 0, 1.1, 0);

    // Backrest
    createBox(1.5, 1.2, 0.15, 0, 1.75, -0.675);

    // Legs
    createBox(0.15, 1.0, 0.15, -0.6, 0.5, -0.6);
    createBox(0.15, 1.0, 0.15, 0.6, 0.5, -0.6);
    createBox(0.15, 1.0, 0.15, -0.6, 0.5, 0.6);
    createBox(0.15, 1.0, 0.15, 0.6, 0.5, 0.6);

    return group;
  }
}
