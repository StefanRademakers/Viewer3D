import type { PerspectiveCamera, Scene, WebGLRenderer } from "three";
import type { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
export type { LoadedAsset, AssetKind, ViewerAssetCapabilities } from "./assetSupport";

export type ViewerState = "idle" | "loading" | "ready" | "error";
export type RenderMode = "original" | "unlit" | "normals" | "wireframe";

export interface SceneBundle {
  renderer: WebGLRenderer;
  scene: Scene;
  camera: PerspectiveCamera;
  controls: OrbitControls;
  setAutoRotate: (enabled: boolean) => void;
  setMouseLookEnabled: (enabled: boolean) => void;
  setMovementSpeedScale: (value: number) => void;
  setAmbientIntensity: (value: number) => void;
  setViewHelperVisible: (enabled: boolean) => void;
  handleViewHelperClick: (event: PointerEvent) => boolean;
  setFrameUpdate: (update: ((deltaSeconds: number) => void) | null) => void;
  updateSize: () => void;
  start: () => void;
  stop: () => void;
  dispose: () => void;
}
