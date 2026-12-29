import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

export interface BakeEnvironmentOptions {
  position?: THREE.Vector3;
  size?: number;
  near?: number;
  far?: number;
  intensity?: number;
  excludeObjects?: THREE.Object3D[];
}

export class EnvironmentMap {
  private envRT: THREE.WebGLRenderTarget | null = null;

  public InitDefault(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    intensity = 1.0,
  ): THREE.Texture {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();

    const roomEnv = new RoomEnvironment();
    const nextRT = pmrem.fromScene(roomEnv, 0.04);

    this.ReplaceEnvironment(scene, nextRT, intensity);

    roomEnv.dispose();
    pmrem.dispose();

    return nextRT.texture;
  } // InitDefault

  public BakeFromScene(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    options: BakeEnvironmentOptions = {},
  ): THREE.Texture {
    const {
      position = new THREE.Vector3(0, 1.5, 0),
      size = 256,
      near = 0.1,
      far = 100,
      intensity = 1.0,
      excludeObjects = [],
    } = options;

    const cubeRT = new THREE.WebGLCubeRenderTarget(size, {
      type: THREE.HalfFloatType,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });

    const cubeCamera = new THREE.CubeCamera(near, far, cubeRT);
    cubeCamera.position.copy(position);

    const prevVisibility = excludeObjects.map((obj) => obj.visible);
    for (const obj of excludeObjects) {
      obj.visible = false;
    }

    const prevEnv = scene.environment;
    scene.environment = null;
    cubeCamera.update(renderer, scene);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const nextRT = pmrem.fromCubemap(cubeRT.texture);

    this.ReplaceEnvironment(scene, nextRT, intensity);

    for (let i = 0; i < excludeObjects.length; i += 1) {
      excludeObjects[i].visible = prevVisibility[i];
    }

    cubeRT.dispose();
    pmrem.dispose();
    void prevEnv;

    return nextRT.texture;
  } // BakeFromScene

  public Dispose(scene?: THREE.Scene): void {
    if (scene && scene.environment === this.envRT?.texture) {
      scene.environment = null;
    }
    this.envRT?.dispose();
    this.envRT = null;
  } // Dispose

  private ReplaceEnvironment(
    scene: THREE.Scene,
    nextRT: THREE.WebGLRenderTarget,
    intensity: number,
  ): void {
    const prevRT = this.envRT;
    this.envRT = nextRT;
    scene.environment = nextRT.texture;
    scene.environmentIntensity = intensity;
    prevRT?.dispose();
  } // ReplaceEnvironment
}
