import type { AnimationClip, Group, PerspectiveCamera, Scene, WebGLRenderer } from "three";
import type { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

export type ViewerState = "idle" | "loading" | "ready" | "error";
export type RenderMode = "original" | "unlit" | "normals" | "wireframe";

export interface SceneBundle {
  renderer: WebGLRenderer;
  scene: Scene;
  camera: PerspectiveCamera;
  controls: OrbitControls;
  setAutoRotate: (enabled: boolean) => void;
  setAmbientIntensity: (value: number) => void;
  setViewHelperVisible: (enabled: boolean) => void;
  handleViewHelperClick: (event: PointerEvent) => boolean;
  setFrameUpdate: (update: ((deltaSeconds: number) => void) | null) => void;
  updateSize: () => void;
  start: () => void;
  stop: () => void;
  dispose: () => void;
}

export interface LoadedModel {
  root: Group;
  animations: AnimationClip[];
}
