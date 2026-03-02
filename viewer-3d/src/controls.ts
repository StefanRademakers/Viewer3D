import { MOUSE, TOUCH, type PerspectiveCamera, type WebGLRenderer } from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

export function createOrbitControls(
  camera: PerspectiveCamera,
  renderer: WebGLRenderer
): OrbitControls {
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.rotateSpeed = 0.75;
  controls.zoomSpeed = 1.0;
  controls.panSpeed = 0.85;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.55;
  controls.screenSpacePanning = true;

  // Keep gestures intuitive on touch devices.
  controls.touches.ONE = TOUCH.ROTATE;
  controls.touches.TWO = TOUCH.DOLLY_PAN;

  // Base desktop mapping:
  // LMB rotate, RMB pan, wheel zoom, and MMB rotate (Blender-style).
  controls.mouseButtons.LEFT = MOUSE.ROTATE;
  controls.mouseButtons.MIDDLE = MOUSE.ROTATE;
  controls.mouseButtons.RIGHT = MOUSE.PAN;

  // Blender-style MMB modifiers:
  // Shift + MMB => pan, Ctrl + MMB => dolly/zoom.
  const dom = renderer.domElement;
  const onPointerDownCapture = (event: PointerEvent): void => {
    if (event.button !== 1) return;
    if (event.shiftKey) {
      controls.mouseButtons.MIDDLE = MOUSE.PAN;
      return;
    }
    if (event.ctrlKey) {
      controls.mouseButtons.MIDDLE = MOUSE.DOLLY;
      return;
    }
    controls.mouseButtons.MIDDLE = MOUSE.ROTATE;
  };
  dom.addEventListener("pointerdown", onPointerDownCapture, true);

  const baseDispose = controls.dispose.bind(controls);
  controls.dispose = (): void => {
    dom.removeEventListener("pointerdown", onPointerDownCapture, true);
    baseDispose();
  };

  return controls;
}
