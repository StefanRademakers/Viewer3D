import { Euler, MOUSE, TOUCH, Vector3, type PerspectiveCamera, type WebGLRenderer } from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

export function createOrbitControls(
  camera: PerspectiveCamera,
  renderer: WebGLRenderer
): OrbitControls & {
  setKeyboardSpeedScale?: (value: number) => void;
  setMouseLookEnabled?: (value: boolean) => void;
} {
  const controls = new OrbitControls(camera, renderer.domElement);
  const dom = renderer.domElement;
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
  // LMB look-around (handled below), RMB pan, wheel zoom, and MMB rotate (Blender-style).
  controls.mouseButtons.LEFT = MOUSE.ROTATE;
  controls.mouseButtons.MIDDLE = MOUSE.ROTATE;
  controls.mouseButtons.RIGHT = MOUSE.PAN;

  const pressedKeys = new Set<string>();
  const moveDirection = new Vector3();
  const forward = new Vector3();
  const right = new Vector3();
  const up = new Vector3();
  const lookEuler = new Euler(0, 0, 0, "YXZ");
  const lookForward = new Vector3();
  const worldUp = new Vector3(0, 1, 0);
  const lookState = {
    active: false,
    pointerId: -1,
    lastClientX: 0,
    lastClientY: 0
  };
  let lastKeyboardUpdateMs = performance.now();
  let keyboardSpeedScale = 1;
  let mouseLookEnabled = false;

  function resetKeyboardTiming(): void {
    lastKeyboardUpdateMs = performance.now();
  }

  function isEditableTarget(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    if (target.isContentEditable) return true;
    const tag = target.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "BUTTON";
  }

  function applyKeyboardMotion(): void {
    const now = performance.now();
    const deltaSeconds = Math.min((now - lastKeyboardUpdateMs) / 1000, 0.05);
    lastKeyboardUpdateMs = now;

    if (pressedKeys.size === 0 || deltaSeconds <= 0) {
      return;
    }

    moveDirection.set(0, 0, 0);
    camera.getWorldDirection(forward);
    if (forward.lengthSq() < 1e-6) {
      forward.subVectors(controls.target, camera.position);
    }
    if (forward.lengthSq() < 1e-6) {
      return;
    }
    forward.normalize();
    right.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
    if (right.lengthSq() < 1e-6) {
      return;
    }

    up.setFromMatrixColumn(camera.matrixWorld, 1).normalize();
    if (up.lengthSq() < 1e-6) {
      return;
    }

    if (pressedKeys.has("KeyW")) moveDirection.add(forward);
    if (pressedKeys.has("KeyS")) moveDirection.sub(forward);
    if (pressedKeys.has("KeyD")) moveDirection.add(right);
    if (pressedKeys.has("KeyA")) moveDirection.sub(right);
    if (pressedKeys.has("KeyQ")) moveDirection.add(up);
    if (pressedKeys.has("KeyE")) moveDirection.sub(up);
    if (moveDirection.lengthSq() < 1e-6) {
      return;
    }

    moveDirection.normalize();
    const hasShift = pressedKeys.has("ShiftLeft") || pressedKeys.has("ShiftRight");
    const hasCtrl = pressedKeys.has("ControlLeft") || pressedKeys.has("ControlRight");
    const speedMultiplier = hasShift && hasCtrl ? 5 : hasShift ? 2 : 1;
    const step = keyboardSpeedScale * speedMultiplier * deltaSeconds;
    camera.position.addScaledVector(moveDirection, step);
    controls.target.addScaledVector(moveDirection, step);
  }

  function setKeyboardSpeedScale(value: number): void {
    keyboardSpeedScale = Number.isFinite(value) ? Math.max(0.01, value) : 1;
  }

  function setMouseLookEnabled(value: boolean): void {
    mouseLookEnabled = Boolean(value);
    if (!mouseLookEnabled) {
      stopLookAround();
    }
  }

  function stopLookAround(): void {
    if (!lookState.active) return;
    lookState.active = false;
    lookState.pointerId = -1;
    controls.enabled = true;
    controls.update();
  }

  function updateLookAround(event: PointerEvent): void {
    const dx = event.clientX - lookState.lastClientX;
    const dy = event.clientY - lookState.lastClientY;
    lookState.lastClientX = event.clientX;
    lookState.lastClientY = event.clientY;
    if (dx === 0 && dy === 0) return;

    const lookSensitivity = 0.0035;
    const distanceToTarget = Math.max(camera.position.distanceTo(controls.target), 0.01);
    lookEuler.setFromQuaternion(camera.quaternion);
    lookEuler.y -= dx * lookSensitivity;
    lookEuler.x -= dy * lookSensitivity;
    const pitchLimit = Math.PI * 0.495;
    lookEuler.x = Math.max(-pitchLimit, Math.min(pitchLimit, lookEuler.x));
    lookEuler.z = 0;

    camera.quaternion.setFromEuler(lookEuler);
    camera.up.copy(worldUp);
    lookForward.set(0, 0, -1).applyQuaternion(camera.quaternion);
    controls.target.copy(camera.position).addScaledVector(lookForward, distanceToTarget);
    controls.update();
  }

  // Blender-style MMB modifiers:
  // Shift + MMB => pan, Ctrl + MMB => dolly/zoom.
  const onPointerDownCapture = (event: PointerEvent): void => {
    dom.focus({ preventScroll: true });
    if (mouseLookEnabled && event.pointerType === "mouse" && event.button === 0) {
      lookState.active = true;
      lookState.pointerId = event.pointerId;
      lookState.lastClientX = event.clientX;
      lookState.lastClientY = event.clientY;
      controls.enabled = false;
      dom.setPointerCapture(event.pointerId);
      event.preventDefault();
      event.stopPropagation();
      return;
    }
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

  const onKeyDown = (event: KeyboardEvent): void => {
    if (isEditableTarget(event.target)) return;
    if (!["KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyE", "ShiftLeft", "ShiftRight", "ControlLeft", "ControlRight"].includes(event.code)) return;
    pressedKeys.add(event.code);
    event.preventDefault();
  };

  const onKeyUp = (event: KeyboardEvent): void => {
    if (!pressedKeys.delete(event.code)) return;
    resetKeyboardTiming();
    event.preventDefault();
  };

  const onBlur = (): void => {
    pressedKeys.clear();
    resetKeyboardTiming();
    stopLookAround();
  };

  const onPointerMove = (event: PointerEvent): void => {
    if (!lookState.active || event.pointerId !== lookState.pointerId) return;
    updateLookAround(event);
    event.preventDefault();
  };

  const onPointerUpOrCancel = (event: PointerEvent): void => {
    if (!lookState.active || event.pointerId !== lookState.pointerId) return;
    if (dom.hasPointerCapture(event.pointerId)) {
      dom.releasePointerCapture(event.pointerId);
    }
    stopLookAround();
  };

  dom.addEventListener("pointerdown", onPointerDownCapture, true);
  dom.addEventListener("pointermove", onPointerMove);
  dom.addEventListener("pointerup", onPointerUpOrCancel);
  dom.addEventListener("pointercancel", onPointerUpOrCancel);
  dom.addEventListener("keydown", onKeyDown);
  dom.addEventListener("keyup", onKeyUp);
  dom.addEventListener("blur", onBlur);

  const baseUpdate = controls.update.bind(controls);
  controls.update = (): boolean => {
    applyKeyboardMotion();
    return baseUpdate();
  };

  const baseDispose = controls.dispose.bind(controls);
  controls.dispose = (): void => {
    dom.removeEventListener("pointerdown", onPointerDownCapture, true);
    dom.removeEventListener("pointermove", onPointerMove);
    dom.removeEventListener("pointerup", onPointerUpOrCancel);
    dom.removeEventListener("pointercancel", onPointerUpOrCancel);
    dom.removeEventListener("keydown", onKeyDown);
    dom.removeEventListener("keyup", onKeyUp);
    dom.removeEventListener("blur", onBlur);
    baseDispose();
  };

  controls.setKeyboardSpeedScale = setKeyboardSpeedScale;
  controls.setMouseLookEnabled = setMouseLookEnabled;

  return controls;
}
