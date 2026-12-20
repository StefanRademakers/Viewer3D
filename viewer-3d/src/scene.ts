import {
  ACESFilmicToneMapping,
  AmbientLight,
  Clock,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  WebGLRenderer
} from "three";
import { CustomViewHelper } from "./CustomViewHelper";
import { createOrbitControls } from "./controls";
import type { SceneBundle } from "./types";

export function createScene(mount: HTMLElement): SceneBundle {
  const scene = new Scene();

  const camera = new PerspectiveCamera(50, 1, 0.01, 2000);
  camera.position.set(2.4, 1.8, 2.4);

  const renderer = new WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  renderer.domElement.style.display = "block";
  renderer.domElement.tabIndex = 0;
  renderer.domElement.setAttribute("aria-label", "3D viewer canvas");

  mount.appendChild(renderer.domElement);

  const controls = createOrbitControls(camera, renderer);
  const ambientLight = new AmbientLight("#ffffff", 0);
  scene.add(ambientLight);
  const viewHelper = new CustomViewHelper(camera, mount, { size: 96, margin: 4, turnRate: Math.PI * 1.15 });
  const clock = new Clock();
  let viewHelperVisible = false;

  let isUserInteracting = false;
  controls.addEventListener("start", () => {
    isUserInteracting = true;
  });
  controls.addEventListener("end", () => {
    isUserInteracting = false;
  });

  function updateSize(): void {
    const rect = mount.getBoundingClientRect();
    const width = Math.max(10, rect.width);
    const height = Math.max(10, rect.height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  let rafId = 0;
  let allowAutoRotate = true;
  let frameUpdate: ((deltaSeconds: number) => void) | null = null;
  const tick = () => {
    const delta = clock.getDelta();
    frameUpdate?.(delta);
    controls.autoRotate = allowAutoRotate && !isUserInteracting;
    controls.update();
    renderer.render(scene, camera);

    if (viewHelperVisible) {
      if (viewHelper.animating) {
        viewHelper.update(delta);
      }
      const prevAutoClear = renderer.autoClear;
      renderer.autoClear = false;
      viewHelper.render(renderer);
      renderer.autoClear = prevAutoClear;
    }

    rafId = window.requestAnimationFrame(tick);
  };

  function setAutoRotate(enabled: boolean): void {
    allowAutoRotate = enabled;
  }
  function setMouseLookEnabled(enabled: boolean): void {
    controls.setMouseLookEnabled?.(enabled);
  }
  function setMovementSpeedScale(value: number): void {
    controls.setKeyboardSpeedScale?.(value);
  }
  function setAmbientIntensity(value: number): void {
    ambientLight.intensity = Math.max(0, value);
  }

  function setViewHelperVisible(enabled: boolean): void {
    viewHelperVisible = enabled;
  }

  function handleViewHelperClick(event: PointerEvent): boolean {
    if (!viewHelperVisible) {
      return false;
    }
    return viewHelper.handleClick(event);
  }
  function setFrameUpdate(update: ((deltaSeconds: number) => void) | null): void {
    frameUpdate = update;
  }

  function start(): void {
    if (rafId === 0) {
      rafId = window.requestAnimationFrame(tick);
    }
  }

  function stop(): void {
    if (rafId !== 0) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function dispose(): void {
    stop();
    viewHelper.dispose();
    controls.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode === mount) {
      mount.removeChild(renderer.domElement);
    }
  }

  return {
    renderer,
    scene,
    camera,
    controls,
    setAutoRotate,
    setMouseLookEnabled,
    setMovementSpeedScale,
    setAmbientIntensity,
    setViewHelperVisible,
    handleViewHelperClick,
    setFrameUpdate,
    updateSize,
    start,
    stop,
    dispose
  };
}
