import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  EnvironmentMap,
  type BakeEnvironmentOptions,
} from "../bake/EnvironmentMap";

export class SceneManager {
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private controls: OrbitControls;
  private environmentMap = new EnvironmentMap();
  private environmentTexture: THREE.Texture | null = null;
  private environmentEnabled = true;
  private beforeRender?: () => void;
  private renderHandler?: (
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
  ) => void;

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
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;

    // 초기 1회 기본 환경맵 생성
    this.environmentMap.InitDefault(this.renderer, this.scene, 1.0);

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
  } // constructor

  public getScene(): THREE.Scene {
    return this.scene;
  } // getScene

  public getCamera(): THREE.PerspectiveCamera {
    return this.camera;
  } // getCamera

  public getRenderer(): THREE.WebGLRenderer {
    return this.renderer;
  } // getRenderer

  public RequestShadowUpdate(): void {
    this.renderer.shadowMap.needsUpdate = true;
  } // RequestShadowUpdate

  public setControlsEnabled(enabled: boolean): void {
    this.controls.enabled = enabled;
  } // setControlsEnabled

  public setBeforeRender(callback: () => void): void {
    this.beforeRender = callback;
  } // setBeforeRender

  public setRenderHandler(
    handler?: (
      renderer: THREE.WebGLRenderer,
      scene: THREE.Scene,
      camera: THREE.PerspectiveCamera,
    ) => void,
  ): void {
    this.renderHandler = handler;
  } // setRenderHandler

  public SetEnvironmentEnabled(enabled: boolean): void {
    this.environmentEnabled = enabled;
    this.scene.environment = enabled ? this.environmentTexture : null;
  } // SetEnvironmentEnabled

  public IsEnvironmentEnabled(): boolean {
    return this.environmentEnabled;
  } // IsEnvironmentEnabled

  public BakeEnvironment(options: BakeEnvironmentOptions = {}): THREE.Texture {
    return this.environmentMap.BakeFromScene(
      this.renderer,
      this.scene,
      options,
    );
  } // BakeEnvironment

  public Dispose(): void {
    this.environmentMap.Dispose(this.scene);
    this.controls.dispose();
    this.renderer.dispose();
  } // Dispose

  private animate = (): void => {
    requestAnimationFrame(this.animate);

    this.controls.update();
    this.beforeRender?.();

    if (this.renderHandler) {
      this.renderHandler(this.renderer, this.scene, this.camera);
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }; // animate
}
