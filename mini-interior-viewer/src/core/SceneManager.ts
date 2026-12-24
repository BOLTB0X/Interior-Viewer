import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

export class SceneManager {
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private controls: OrbitControls;
  private beforeRender?: () => void;

  constructor() {
    // 1. Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x20252b);

    // 2. Camera
    this.camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      1000,
    );

    this.camera.position.set(5, 4, 6);

    // 3. Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
    });

    this.renderer.setSize(window.innerWidth, window.innerHeight);

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;

    const app = document.getElementById("app");

    if (!app) {
      throw new Error("App element not found.");
    }

    app.appendChild(this.renderer.domElement);

    // 4. Orbit Controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);

    this.controls.enableDamping = true;

    // 5. Resize
    window.addEventListener("resize", () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;

      this.camera.updateProjectionMatrix();

      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // 6. Render Loop
    this.animate();
  }

  public getScene(): THREE.Scene {
    return this.scene;
  } // getScene

  public getCamera(): THREE.PerspectiveCamera {
    return this.camera;
  } // getCamera

  public getRenderer(): THREE.WebGLRenderer {
    return this.renderer;
  } // getRenderer

  public setControlsEnabled(enabled: boolean): void {
    this.controls.enabled = enabled;
  } // setControlsEnabled

  public setBeforeRender(callback: () => void): void {
    this.beforeRender = callback;
  }

  private animate = (): void => {
    requestAnimationFrame(this.animate);

    this.controls.update();
    this.beforeRender?.();

    this.renderer.render(this.scene, this.camera);
  }; // animate
}
