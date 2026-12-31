# Interior Viewer/Editor

<div align="center">
  <img src="https://github.com/BOLTB0X/Interior-Viewer/blob/Demos/demos/main%20%EC%84%A4%EB%AA%85.png?raw=true" width="80%" alt="Interior Viewer preview" />
  <br />
  <p><strong>Three.js 기반의 웹 인테리어 뷰어 및 실시간 씬 에디터</strong></p>
</div>

**Interior Viewer/Editor는 브라우저에서 3D 인테리어 씬을 탐색하고 편집할 수 있는 개인용 실험 프로젝트**

TypeScript와 Three.js로 씬 렌더링과 에디터 UI를 직접 구성하며, 오브젝트 생성·배치부터 머티리얼, 조명, 포스트 프로세싱까지 실시간으로 조정 가능

## 주요 기능

- **씬 탐색**
  - OrbitControls 기반 카메라 회전, 줌, 패닝
  - 반응형 WebGL 렌더링과 그림자 렌더링
  - ACES Filmic 톤 매핑
- **씬 오브젝트 편집**
  - Sphere, Cube, Chair, Desk, Cup, Lamp 생성
  - Hierarchy 패널에서 오브젝트 선택, 이름 변경, 표시/숨김, 이동, 삭제
  - Inspector에서 위치·회전·크기 조정
- **머티리얼 관리**
  - 머티리얼 프리셋 생성 및 선택
  - 색상, 거칠기, 금속성, 환경맵 영향도 등 실시간 조정
  - 라이브 머티리얼 인스펙터
- **라이팅 및 환경**
  - Ambient 및 Directional Light 추가
  - 환경맵 활성화/비활성화
  - 씬 기반 환경맵 베이크
- **렌더링 효과**
  - Unreal Bloom 포스트 프로세싱
  - Bloom 활성화 여부, 임계값, 강도, 반경, 노출 조정
  - 커스텀 GLSL 셰이더 기반 컵 및 유리 코스틱스
- **컵 오브젝트 제어**
  - 액체 채움 수준, 액체 색상, IOR 및 코스틱스 강도 조정

## 기술 스택

- **Language:** TypeScript
- **3D Rendering:** Three.js, WebGL
- **UI:** Vanilla TypeScript, lil-gui
- **Build:** Vite
- **Styling:** HTML5, CSS3
- **Post-processing:** EffectComposer, UnrealBloomPass, OutputPass
- **Shaders:** Custom GLSL

## 프로젝트 구조

```text
.
├── README.md
├── demos/                         # README 및 데모 이미지/GIF
└── mini-interior-viewer/
    ├── package.json
    ├── index.html
    └── src/
        ├── core/                  # 씬, 카메라, 렌더 루프
        ├── editor/                # Hierarchy, Inspector, Post-process 패널
        ├── objects/               # 룸 및 씬 오브젝트 생성/생명주기 관리
        ├── materials/             # 머티리얼 프리셋 및 인스펙터
        ├── effects/               # 포스트 프로세싱 및 코스틱스
        ├── bake/                  # 환경맵 베이크
        ├── shaders/               # 커스텀 GLSL 셰이더
        ├── shaderLibrary/
        ├── assets/
        ├── css/
        └── main.ts                # 애플리케이션 진입점
```

## 실행 방법

### 요구 사항

- Node.js
- npm

### 로컬 개발

```bash
# 저장소 클론
git clone https://github.com/BOLTB0X/Interior-Viewer.git
cd Interior-Viewer/mini-interior-viewer

# 의존성 설치
npm install

# 개발 서버 실행
npm run dev
```

## Demo & Code

<details>
<summary>Hierarchy 및 오브젝트 편집 demo &amp; code</summary>

<div align="center">

| <img src="https://github.com/BOLTB0X/Interior-Viewer/blob/Demos/demos/%EC%98%A4%EB%B8%8C%EC%A0%9D%ED%8A%B8%EC%83%9D%EC%84%B1.gif?raw=true" width="60%" alt="Object creation demo" /> |
| :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: |
|                                                                                  **Object Create**                                                                                   |

| <img src="https://github.com/BOLTB0X/Interior-Viewer/blob/Demos/demos/%EC%98%A4%EB%B8%8C%EC%A0%9D%ED%8A%B8%EC%9D%B4%EB%8F%99.gif?raw=true" width="60%" alt="Object move demo" /> |
| :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: |
|                                                                                 **Object Move**                                                                                  |

| <img src="https://github.com/BOLTB0X/Interior-Viewer/blob/Demos/demos/%EC%98%A4%EB%B8%8C%EC%A0%9D%ED%8A%B8%EC%82%AD%EC%A0%9C.gif?raw=true" width="60%" alt="Object delete demo" /> |
| :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: |
|                                                                                 **Object Delete**                                                                                  |

</div>

오브젝트 생성 요청을 타입별로 분기하고, 생성된 씬 오브젝트를 `ObjectManager`에 등록한 뒤 씬에 추가

```ts
public createObject(type: ObjectType): SceneObject {
  // Lamp는 오브젝트와 연결된 PointLight를 함께 등록
  if (type === "lamp") {
    const lamp = new Lamp({ castShadow: true });
    // ...
  }

  let object: THREE.Object3D;
  switch (type) {
    case "chair": object = new Chair().create(); break;
    case "cube": object = new Cube().create(); break;
    case "sphere": object = new Sphere().create(); break;
    case "desk": object = new Desk().create(); break;
    case "cup": object = new Cup().create(); break;
  }

  const sceneObject: SceneObject = {
    id: crypto.randomUUID(),
    name: `${type}_${this.objects.size + 1}`,
    type,
    category: "object",
    object,
  };

  this.objects.set(sceneObject.id, sceneObject);
  this.scene.add(object);
  return sceneObject;
}
```

전체 구현: [ObjectManager.createObject](./mini-interior-viewer/src/objects/ObjectManager.ts#L32)

</details>

<details>
<summary>Hierarchy 및 Light 편집 demo &amp; code</summary>

<div align="center">

| <img src="https://github.com/BOLTB0X/Interior-Viewer/blob/Demos/demos/%EC%A3%BC%EB%B3%80%EA%B4%91%EC%A1%B0%EC%A0%88.gif?raw=true" width="60%" alt="Object creation demo" /> |
| :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------: |
|                                                                              **Ambient Light**                                                                              |

| <img src="https://github.com/BOLTB0X/Interior-Viewer/blob/Demos/demos/%EB%B0%A9%ED%96%A5%EA%B4%91%EC%A1%B0%EC%A0%88.gif?raw=true" width="60%" alt="Object move demo" /> |
| :---------------------------------------------------------------------------------------------------------------------------------------------------------------------: |
|                                                                          **Directional Light**                                                                          |

| <img src="https://github.com/BOLTB0X/Interior-Viewer/blob/Demos/demos/%ED%8F%AC%EC%9D%B8%ED%8A%B8%EA%B4%91%EC%A1%B0%EC%A0%88.gif?raw=true" width="60%" alt="Object delete demo" /> |
| :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: |
|                                                                                  **Point Light**                                                                                   |

</div>

조명 오브젝트를 생성하고 씬에 추가한 뒤, 에디터 계층 구조에서 선택할 수 있도록 등록

```ts
const ambientLight = new THREE.HemisphereLight(0xffffff, 0x444444, 2.0);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 3.0);
directionalLight.position.set(3, 7, 4);
directionalLight.castShadow = true;
scene.add(directionalLight);

objectManager.registerObject(
  directionalLight,
  "directionalLight",
  "light",
  "Directional Light",
);
```

전체 구현: [main.ts 조명 설정](./mini-interior-viewer/src/main.ts#L65)

</details>

<details>
<summary>Hierarchy 및 Material 편집 demo &amp; code</summary>

<div align="center">

| <img src="https://github.com/BOLTB0X/Interior-Viewer/blob/Demos/demos/%EB%A8%B8%ED%85%8C%EB%A6%AC%EC%96%BC%EB%B3%80%EA%B2%BD.gif?raw=true" width="60%" alt="Object creation demo" /> |
| :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: |
|                                                                                  **머테리얼 변경**                                                                                   |

| <img src="https://github.com/BOLTB0X/Interior-Viewer/blob/Demos/demos/%EB%A8%B8%ED%85%8C%EB%A6%AC%EC%96%BC%EC%84%A4%EC%A0%95-%EB%94%94%ED%8F%B4%ED%8A%B8.gif?raw=true" width="60%" alt="Object move demo" /> |
| :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: |
|                                                                                              **머테리얼 편집**                                                                                               |

| <img src="https://github.com/BOLTB0X/Interior-Viewer/blob/Demos/demos/%EB%A8%B8%ED%85%8C%EB%A6%AC%EC%96%BC%EC%84%A4%EC%A0%95Lit.gif?raw=true" width="60%" alt="Object delete demo" /> |
| :-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: |
|                                                                                 **PBR 머테리얼 편집**                                                                                 |

</div>

머티리얼 인스펙터의 변경 사항을 머티리얼 프리셋에 반영하고, 미리보기와 저장을 분리해 관리

```ts
public previewSettings(id: string, settings: MaterialSettings): void {
  const sceneMaterial = this.materials.get(id);
  if (!sceneMaterial) return;

  this.applySettings(sceneMaterial, settings);
}

public saveSettings(id: string, settings: MaterialSettings): void {
  const sceneMaterial = this.materials.get(id);
  if (!sceneMaterial) return;

  sceneMaterial.savedSettings = { ...settings };
  this.applySettings(sceneMaterial, settings);
}
```

전체 구현: [MaterialManager 머티리얼 설정](./mini-interior-viewer/src/materials/MaterialManager.ts#L533)

</details>

<details>
<summary> Environment Map demo & code </summary>

<div align="center">

| <img src="https://github.com/BOLTB0X/Interior-Viewer/blob/Demos/demos/%EB%A9%94%ED%83%88-%ED%99%98%EA%B2%BD%EB%A7%B5.png?raw=true" width="60%" alt="Object creation demo" /> |
| :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------: |
|                                                                        **메탈 머테리얼에 활용 변경**                                                                         |

| <img src="https://github.com/BOLTB0X/Interior-Viewer/blob/Demos/demos/t_%EB%B0%98%EC%82%AC%ED%99%95%EC%9D%B8.png?raw=true" width="60%" alt="Object creation demo" /> |
| :------------------------------------------------------------------------------------------------------------------------------------------------------------------: |
|                                                                               **바닥**                                                                               |

</div>

환경맵 활성화 여부에 따라 씬의 `environment` 텍스처를 즉시 교체하고, 씬 상태를 기반으로 환경맵을 베이크 가능

```ts
public SetEnvironmentEnabled(enabled: boolean): void {
  this.environmentEnabled = enabled;
  this.scene.environment = enabled ? this.environmentTexture : null;
}

public BakeEnvironment(options: BakeEnvironmentOptions = {}): THREE.Texture {
  return this.environmentMap.BakeFromScene(
    this.renderer,
    this.scene,
    options,
  );
}
```

전체 구현: [SceneManager 환경맵 관리](./mini-interior-viewer/src/core/SceneManager.ts#L102)

</details>

<details>
<summary> Glass, Caustics demo & code </summary>

<div align="center">

| <img src="https://github.com/BOLTB0X/Interior-Viewer/blob/Demos/demos/06-02.png?raw=true" width="220"> | <img src="https://github.com/BOLTB0X/Interior-Viewer/blob/Demos/demos/06-04.png?raw=true" width="220"> | <img src="https://github.com/BOLTB0X/Interior-Viewer/blob/Demos/demos/06-05.png?raw=true" width="220"> |
| :----------------------------------------------------------------------------------------------------: | :----------------------------------------------------------------------------------------------------: | :----------------------------------------------------------------------------------------------------: |
|                                               **Glass**                                                |                                             **Caustics 1**                                             |                                             **Caustics 2**                                             |

</div>

컵 액체의 위치와 상태를 유리 머티리얼의 커스텀 셰이더 유니폼에 전달해, 유리 표면에 코스틱스 효과를 적용

```ts
export class GlassCaustics extends CupCaustics {
  private readonly materialManager?: MaterialLookup;
  private readonly attachedGlassMaterials = new WeakSet<THREE.Material>();

  constructor(options: GlassCausticsOptions = {}) {
    super();
    this.materialManager = options.materialManager;
  }
}
```

전체 구현: [GlassCaustics 셰이더 효과](./mini-interior-viewer/src/effects/GlassCaustics.ts#L34)

</details>

<details>

<summary> Bloom demo & code </summary>

<div align="center">

| <img src="https://github.com/BOLTB0X/Interior-Viewer/blob/Demos/demos/07-%EB%B8%94%EB%A3%B801_X.png?raw=true" width="280"> | <img src="https://github.com/BOLTB0X/Interior-Viewer/blob/Demos/demos/07-%EB%B8%94%EB%A3%B801_O.png?raw=true" width="280"> |
| :------------------------------------------------------------------------------------------------------------------------: | :------------------------------------------------------------------------------------------------------------------------: |
|                                                           **X**                                                            |                                                           **O**                                                            |

</div>

`EffectComposer`에 렌더 패스와 `UnrealBloomPass`를 구성하고, 설정 변경 시 Bloom 활성화 여부와 파라미터를 적용

```ts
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
```

전체 구현: [PostProcessManager Bloom 파이프라인](./mini-interior-viewer/src/effects/PostProcessManager.ts#L39)

</details>

## Ref & Assets

- [Three.js Documentation](https://threejs.org)
- [Three.js 공식 예제: Selective Unreal Bloom](https://threejs.org/examples/webgl_postprocessing_unreal_bloom_selective.html)
- [Three.js 공식 문서: BloomNode (TSL / WebGPU)](https://threejs.org/docs/#BloomNode)
- [Maxime Heckel 블로그: Shining a light on Caustics with Shaders and R3F](https://blog.maximeheckel.com/posts/caustics-in-webgl/)
- [Martin Renou: Three.js Real-time Water Caustics (GitHub)](https://github.com/martinRenou/threejs-caustics)
- [ambientCG](https://ambientcg.com)
- [IconScout](https://iconscout.com)
