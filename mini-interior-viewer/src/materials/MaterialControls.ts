import GUI from "lil-gui";

export interface MaterialPropertyState {
  baseTexture: string | null;
  color: string;
  metallic: number;
  roughness: number;
  metallicMap: string | null;
  roughnessMap: string | null;
  normalMap: string | null;
  aoMap: string | null;
  displacementMap: string | null;
  normalScale: number;
  aoIntensity: number;
  displacementScale: number;
  tileX: number;
  tileY: number;
}

export interface MaterialTextureOptions {
  base: Record<string, string | null>;
  metallic: Record<string, string | null>;
  roughness: Record<string, string | null>;
  normal: Record<string, string | null>;
  ao: Record<string, string | null>;
  displacement: Record<string, string | null>;
}

export function addMaterialPropertyControls(
  gui: GUI,
  state: MaterialPropertyState,
  textureOptions: MaterialTextureOptions,
  onChange: (state: MaterialPropertyState) => void,
): void {
  gui
    .add(state, "baseTexture", textureOptions.base)
    .name("Base Texture")
    .onChange(() => onChange(state));

  gui
    .addColor(state, "color")
    .name("Base Color")
    .onChange(() => onChange(state));

  gui
    .add(state, "metallic", 0, 1, 0.01)
    .name("Metallic")
    .onChange(() => onChange(state));
  gui
    .add(state, "metallicMap", textureOptions.metallic)
    .name("Metallic Map")
    .onChange(() => onChange(state));

  gui
    .add(state, "roughness", 0, 1, 0.01)
    .name("Roughness")
    .onChange(() => onChange(state));
  gui
    .add(state, "roughnessMap", textureOptions.roughness)
    .name("Roughness Map")
    .onChange(() => onChange(state));

  gui
    .add(state, "normalMap", textureOptions.normal)
    .name("Normal Map")
    .onChange(() => onChange(state));
  gui
    .add(state, "normalScale", 0, 2, 0.01)
    .name("Normal Scale")
    .onChange(() => onChange(state));

  gui
    .add(state, "aoMap", textureOptions.ao)
    .name("Ambient Occlusion")
    .onChange(() => onChange(state));
  gui
    .add(state, "aoIntensity", 0, 2, 0.01)
    .name("AO Intensity")
    .onChange(() => onChange(state));

  gui
    .add(state, "displacementMap", textureOptions.displacement)
    .name("Displacement")
    .onChange(() => onChange(state));
  gui
    .add(state, "displacementScale", 0, 2, 0.01)
    .name("Displacement Scale")
    .onChange(() => onChange(state));

  const tiling = gui.addFolder("Texture Tiling");
  tiling
    .add(state, "tileX", 0.01, 100, 0.01)
    .name("Tile X")
    .onChange(() => onChange(state));
  tiling
    .add(state, "tileY", 0.01, 100, 0.01)
    .name("Tile Y")
    .onChange(() => onChange(state));
}
