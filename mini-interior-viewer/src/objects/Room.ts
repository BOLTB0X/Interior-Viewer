import * as THREE from "three";

export class Room {
  public create(scene: THREE.Scene): void {
    // Floor
    const floorGeometry = new THREE.PlaneGeometry(10, 10);

    const floorMaterial = new THREE.MeshStandardMaterial({
      color: 0x8b7355,
      roughness: 0.8,
    });

    const floor = new THREE.Mesh(floorGeometry, floorMaterial);

    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;

    scene.add(floor);

    // Wall
    const wallMaterial = new THREE.MeshStandardMaterial({
      color: 0xdedede,
      roughness: 0.9,
    });

    // Back Wall
    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 5),
      wallMaterial,
    );

    backWall.position.set(0, 2.5, -5);
    backWall.receiveShadow = true;

    scene.add(backWall);

    // Left Wall
    const leftWall = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 5),
      wallMaterial,
    );

    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-5, 2.5, 0);
    leftWall.receiveShadow = true;

    scene.add(leftWall);
  }
}
