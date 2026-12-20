import type { AnimationClip, Object3D } from "three";

export type AssetKind = "mesh" | "splat";

export type ViewerAssetCapabilities = {
  renderModes: boolean;
  animations: boolean;
  outliner: boolean;
  textureInfo: boolean;
};

export type LoadedAsset = {
  kind: AssetKind;
  root: Object3D;
  animations: AnimationClip[];
  dispose?: () => void;
  capabilities: ViewerAssetCapabilities;
};

export type SplatSupport = {
  canLoad: (url: string, explicitType?: string | null) => boolean;
  load: (url: string, explicitType?: string | null) => Promise<LoadedAsset>;
};

let splatSupport: SplatSupport | null = null;

export function registerSplatSupport(support: SplatSupport): void {
  splatSupport = support;
}

export function getSplatSupport(): SplatSupport | null {
  return splatSupport;
}

export const MESH_CAPABILITIES: ViewerAssetCapabilities = {
  renderModes: true,
  animations: true,
  outliner: true,
  textureInfo: true
};

export const SPLAT_CAPABILITIES: ViewerAssetCapabilities = {
  renderModes: false,
  animations: false,
  outliner: false,
  textureInfo: false
};
