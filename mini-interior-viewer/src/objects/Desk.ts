import * as THREE from "three";

export class Desk {
  public create(): THREE.Group {
    const desk = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({
      color: 0x9a6338,
      roughness: 0.65,
    });

    const top = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.12, 1),
      wood,
    );
    top.position.y = 1.05;
    top.castShadow = true;
    top.receiveShadow = true;
    desk.add(top);

    for (const x of [-0.92, 0.92]) {
      for (const z of [-0.38, 0.38]) {
        const leg = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 1, 0.12),
          wood,
        );
        leg.position.set(x, 0.5, z);
        leg.castShadow = true;
        leg.receiveShadow = true;
        desk.add(leg);
      }
    }

    desk.name = "Desk";
    return desk;
  }
}
