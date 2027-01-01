import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

export interface BloomSettings {
  bloomEnabled: boolean;
  threshold: number;
  strength: number;
  radius: number;
  exposure: number;
} // BloomSettings

export interface PostProcessSettings {
  blooms: BloomSettings;
} // PostProcessSettings

export type PartialPostProcessSettings = {
  blooms?: Partial<BloomSettings>;
};

const HALF_RES_SCALE = 0.5;

export class PostProcessManager {
  public readonly composer: EffectComposer;
  public readonly bloomPass: UnrealBloomPass;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly settings: PostProcessSettings;

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
    initial: PartialPostProcessSettings = {},
  ) {
    this.renderer = renderer;
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    const halfW = Math.max(1, Math.round(size.x * HALF_RES_SCALE));
    const halfH = Math.max(1, Math.round(size.y * HALF_RES_SCALE));
    const initBlooms = initial.blooms ?? {};

    this.settings = {
      blooms: {
        bloomEnabled: initBlooms.bloomEnabled ?? true,
        threshold: initBlooms.threshold ?? 1.05,
        strength: initBlooms.strength ?? 0.25,
        radius: initBlooms.radius ?? 0.4,
        exposure: initBlooms.exposure ?? renderer.toneMappingExposure ?? 1.0,
      },
    };

    const rt = new THREE.WebGLRenderTarget(halfW, halfH, {
      type: THREE.HalfFloatType,
      samples: 0,
    });

    this.composer = new EffectComposer(renderer, rt);
    this.composer.setPixelRatio(1);
    this.composer.setSize(halfW, halfH);
    this.composer.addPass(new RenderPass(scene, camera));

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(halfW, halfH),
      this.settings.blooms.strength,
      this.settings.blooms.radius,
      this.settings.blooms.threshold,
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    this.ApplySettings(this.settings);
  } // constructor

  public ApplySettings(partial: PartialPostProcessSettings): void {
    if (partial.blooms) {
      Object.assign(this.settings.blooms, partial.blooms);
    }

    const { bloomEnabled, threshold, strength, radius, exposure } =
      this.settings.blooms;

    this.bloomPass.enabled = bloomEnabled;
    this.bloomPass.threshold = threshold;
    this.bloomPass.strength = strength;
    this.bloomPass.radius = radius;
    this.renderer.toneMappingExposure = exposure;
  } // ApplySettings

  public GetSettings(): PostProcessSettings {
    return {
      blooms: { ...this.settings.blooms },
    };
  } // GetSettings

  public Resize(width: number, height: number): void {
    const halfW = Math.max(1, Math.round(width * HALF_RES_SCALE));
    const halfH = Math.max(1, Math.round(height * HALF_RES_SCALE));
    this.composer.setPixelRatio(1);
    this.composer.setSize(halfW, halfH);
    this.bloomPass.setSize(halfW, halfH);
  } // Resize

  public Render(): void {
    this.composer.render();
  } // Render

  public Dispose(): void {
    this.bloomPass.dispose();
    this.composer.renderTarget1.dispose();
    this.composer.renderTarget2.dispose();
    this.composer.dispose();
  } // Dispose
} // PostProcessManager
