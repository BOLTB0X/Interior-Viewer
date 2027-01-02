import "./css/style.css";
import "./css/hierarchyPanel.css";

import * as THREE from "three";

import { SceneManager } from "./core/SceneManager";
// Editor Panels
import { HierarchyPanel } from "./editor/HierarchyPanel";
import { InspectorPanel } from "./editor/InspectorPanel";
import { PostProcessPanel } from "./editor/PostProcessPanel";
// Types
import type { SceneObject } from "./objects/SceneObject";
import { Room } from "./objects/Room";
import { ObjectManager } from "./objects/ObjectManager";
// Materials
import { MaterialManager } from "./materials/MaterialManager";
import { MaterialInspector } from "./materials/MaterialInspector";
// Assets
import ambientLightIconUrl from "./assets/ambientLight.png";
import directionalLightIconUrl from "./assets/directionalLight.png";
import cameraIconUrl from "./assets/camera.png";
// effects
import { GlassCaustics } from "./effects/GlassCaustics";
import { PostProcessManager } from "./effects/PostProcessManager";
import { EnvironmentPanel } from "./editor/EnvironmentPanel";

// Initialize Scene
const sceneManager = new SceneManager();
const renderer = sceneManager.getRenderer();
const scene = sceneManager.getScene();
const materialManager = new MaterialManager();
const camera = sceneManager.getCamera();
let environmentPanel: EnvironmentPanel | null = null;

function requestSceneUpdate(): void {
  sceneManager.RequestShadowUpdate();
  if (environmentPanel?.IsAutoBakeEnabled()) bakeRoomEnvironment();
}

const objectManager = new ObjectManager(scene, materialManager, (object) => {
  glassCaustics.AttachToGlasses([object]);
  glassCaustics.AttachToSceneReceivers([object]);
  requestSceneUpdate();
});

// Create Room
const room = new Room();
//room.create(scene);
const blueGlass = materialManager
  .getMaterials()
  .find((m) => m.name === "Blue Glass")?.material;
const clearGlass = materialManager
  .getMaterials()
  .find((m) => m.name === "Glass Clear")?.material;

const woodLit = materialManager
  .getMaterials()
  .find((m) => m.name === "Wood Lit")?.material;
const plasterLit = materialManager
  .getMaterials()
  .find((m) => m.name === "Plaster Lit")?.material;

room.create(scene, {
  glass: { left: blueGlass, back: clearGlass },
  materials: { floor: woodLit, wall: plasterLit },
});

const glassCaustics = new GlassCaustics({ materialManager });
const floorMesh = room.GetFloorMesh();
if (floorMesh) glassCaustics.AttachToFloor(floorMesh);
if (blueGlass) glassCaustics.AttachToGlassMaterial(blueGlass);
if (clearGlass) glassCaustics.AttachToGlassMaterial(clearGlass);
glassCaustics.AttachToSceneReceivers([], [scene]);

// Lighting
const ambientLight = new THREE.HemisphereLight(0xffffff, 0x444444, 2.0);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 3.0);
directionalLight.position.set(3, 7, 4);
directionalLight.castShadow = true;
directionalLight.shadow.mapSize.set(1024, 1024);
scene.add(directionalLight);

const textureLoader = new THREE.TextureLoader();
const createSceneIcon = (
  iconUrl: string,
  source: THREE.Object3D,
  size = 0.65,
): THREE.Sprite => {
  const icon = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textureLoader.load(iconUrl),
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }),
  );
  icon.position.copy(source.position);
  icon.scale.set(size, size, 1);
  icon.renderOrder = 1000;
  scene.add(icon);
  return icon;
};

const ambientLightIcon = createSceneIcon(ambientLightIconUrl, ambientLight);
const directionalLightIcon = createSceneIcon(
  directionalLightIconUrl,
  directionalLight,
);
const cameraIcon = createSceneIcon(
  cameraIconUrl,
  sceneManager.getCamera(),
  0.75,
);

objectManager.registerObject(
  ambientLight,
  "hemisphereLight",
  "light",
  "Ambient Light",
);
objectManager.registerObject(
  directionalLight,
  "directionalLight",
  "light",
  "Directional Light",
);
objectManager.registerObject(
  sceneManager.getCamera(),
  "camera",
  "camera",
  "Camera",
);

const hierarchyContainer = document.getElementById("hierarchy-panel");
if (!hierarchyContainer) {
  throw new Error("Hierarchy panel element not found.");
}

let selectedObject: SceneObject | null = null;
let movingObject: SceneObject | null = null;

const inspectorContainer = document.getElementById("inspector-panel");
if (!inspectorContainer) {
  throw new Error("Inspector panel element not found.");
}

const inspectorPanel = new InspectorPanel(
  inspectorContainer,
  (object, name) => {
    const renamed = objectManager.renameObject(object.id, name);
    if (renamed) {
      hierarchyPanel.refresh();
    }
    return renamed;
  },
  materialManager,
  undefined,
  requestSceneUpdate,
);

const materialInspectorContainer = document.getElementById(
  "material-inspector-panel",
);
if (!materialInspectorContainer) {
  throw new Error("Material inspector panel element not found.");
}

const materialInspector = new MaterialInspector(
  materialInspectorContainer,
  materialManager,
);

const postProcessContainer = document.getElementById("postprocess-panel");
if (!postProcessContainer) {
  throw new Error("Post-process panel element not found.");
}

const postProcessManager = new PostProcessManager(renderer, scene, camera);
const postProcessPanel = new PostProcessPanel(
  postProcessContainer,
  postProcessManager,
);

const environmentContainer = document.getElementById("environment-panel");
if (!environmentContainer) {
  throw new Error("Environment panel element not found.");
}

const bakeRoomEnvironment = (): void => {
  const beforeUuid = scene.environment?.uuid;
  const baked = sceneManager.BakeEnvironment({
    position: new THREE.Vector3(0, 1.5, 0),
    size: 256,
    intensity: 1.0,
    excludeObjects: collectBakeExcludeObjects(),
  });
  console.log("[EnvBake]", beforeUuid, "->", baked.uuid);
};

environmentPanel = new EnvironmentPanel(
  environmentContainer,
  bakeRoomEnvironment,
);

const collectBakeExcludeObjects = (): THREE.Object3D[] => {
  const excludes: THREE.Object3D[] = [
    ambientLightIcon,
    directionalLightIcon,
    cameraIcon,
  ];

  for (const item of objectManager.getObjects()) {
    if (item.category !== "object") continue;

    let hasMetalMaterial = false;
    item.object.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const mats = Array.isArray(child.material)
        ? child.material
        : [child.material];
      for (const mat of mats) {
        const sceneMat = materialManager.getMaterialByThreeMaterial(mat);
        if (
          sceneMat?.name === "Metal Lit" ||
          (sceneMat?.savedSettings.metalness ?? 0) >= 0.8 ||
          (mat instanceof THREE.MeshStandardMaterial && mat.metalness >= 0.8)
        ) {
          hasMetalMaterial = true;
        }
      }
    });

    if (hasMetalMaterial) {
      excludes.push(item.object);
    }
  }

  return excludes;
};

sceneManager.setRenderHandler(() => {
  postProcessManager.Render();
});

window.addEventListener("resize", () => {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  postProcessManager.Resize(size.x, size.y);
});

const hierarchyPanel = new HierarchyPanel(
  hierarchyContainer,
  objectManager,
  materialManager,
  (object) => {
    selectedObject = object;
    materialInspector.close();
    postProcessPanel.Close();
    environmentPanel?.Close();
    inspectorPanel.select(object);
    console.log("Selected Object:", selectedObject);
  },
  (object) => {
    movingObject = object;
    sceneManager.setControlsEnabled(false);
  },
  () => {
    movingObject = null;
    sceneManager.setControlsEnabled(true);
    requestSceneUpdate();
  },
  () => {
    materialInspector.close();
    postProcessPanel.Close();
    environmentPanel?.Close();
    inspectorPanel.open();
  },
  (material) => {
    inspectorPanel.close();
    postProcessPanel.Close();
    environmentPanel?.Close();
    materialInspector.open(material);
  },
  (enabled) => {
    sceneManager.SetEnvironmentEnabled(enabled);
  },
  () => {
    bakeRoomEnvironment();
  },
  () => {
    console.log("[PostProcess] open clicked");
    inspectorPanel.close();
    materialInspector.close();
    environmentPanel?.Close();
    postProcessPanel.Open();
  },
  undefined,
  requestSceneUpdate,
  () => {
    postProcessPanel.Close();
    inspectorPanel.close();
    materialInspector.close();
    environmentPanel?.Open();
  },
  (enabled) => {
    postProcessManager.ApplySettings({
      blooms: { bloomEnabled: enabled },
    });
  },
);

requestAnimationFrame(() => {
  bakeRoomEnvironment();
});

const raycaster = new THREE.Raycaster();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const groundPoint = new THREE.Vector3();
const canvas = sceneManager.getRenderer().domElement;

const getGroundPoint = (event: MouseEvent): THREE.Vector3 | null => {
  const rect = canvas.getBoundingClientRect();
  const pointer = new THREE.Vector2(
    ((event.clientX - rect.left) / rect.width) * 2 - 1,
    -((event.clientY - rect.top) / rect.height) * 2 + 1,
  );

  raycaster.setFromCamera(pointer, sceneManager.getCamera());

  return raycaster.ray.intersectPlane(groundPlane, groundPoint)
    ? groundPoint.clone()
    : null;
};

const getGroundOffset = (object: SceneObject): number => {
  switch (object.type) {
    case "chair":
      return 0;
    case "cube":
      return 0.5;
    case "sphere":
      return 0.75;
    default:
      return 0;
  }
};

canvas.addEventListener("pointermove", (event) => {
  if (!movingObject) return;

  const point = getGroundPoint(event);
  if (!point) return;

  movingObject.object.position.x = point.x;
  movingObject.object.position.z = point.z;
  movingObject.object.position.y = getGroundOffset(movingObject);
});

canvas.addEventListener("click", (event) => {
  if (!movingObject) return;

  const point = getGroundPoint(event);
  if (point) {
    movingObject.object.position.x = point.x;
    movingObject.object.position.z = point.z;
  }

  hierarchyPanel.finishMove(movingObject);
});

const syncSceneIcons = (): void => {
  ambientLightIcon.position.copy(ambientLight.position);
  directionalLightIcon.position.copy(directionalLight.position);
  cameraIcon.position.copy(sceneManager.getCamera().position);
};

syncSceneIcons();
const startTime = performance.now();
sceneManager.setBeforeRender(() => {
  syncSceneIcons();
  materialManager.updateShaderGlobals(sceneManager.getCamera());

  const elapsed = (performance.now() - startTime) * 0.001;
  const sceneObjects = objectManager.getObjects().map((item) => item.object);
  glassCaustics.UpdateGlasses(
    elapsed,
    directionalLight,
    directionalLight.visible ? sceneObjects : [],
  );
});

// Debug
console.log(objectManager.getObjects());
