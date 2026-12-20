import { Box3, MathUtils, Vector3, type Object3D, type PerspectiveCamera } from "three";
import type { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

export function getRenderableBounds(object3d: Object3D): Box3 {
  const customBoundsSource = object3d as Object3D & { getBoundingBox?: (centers_only?: boolean) => Box3 };
  if (typeof customBoundsSource.getBoundingBox === "function") {
    const bounds = customBoundsSource.getBoundingBox();
    if (bounds && !bounds.isEmpty()) {
      return bounds;
    }
  }

  object3d.updateWorldMatrix(true, true);
  const worldBox = new Box3();
  const tempBox = new Box3();
  let hasMesh = false;

  object3d.traverse((node) => {
    const mesh = node as Object3D & {
      isMesh?: boolean;
      geometry?: { boundingBox?: Box3 | null; computeBoundingBox?: () => void };
      matrixWorld: unknown;
    };
    if (!mesh.isMesh || !mesh.geometry) {
      return;
    }
    const geom = mesh.geometry;
    if (!geom.boundingBox && geom.computeBoundingBox) {
      geom.computeBoundingBox();
    }
    if (!geom.boundingBox) {
      return;
    }

    tempBox.copy(geom.boundingBox);
    tempBox.applyMatrix4(mesh.matrixWorld as never);
    if (hasMesh) {
      worldBox.union(tempBox);
    } else {
      worldBox.copy(tempBox);
      hasMesh = true;
    }
  });

  if (hasMesh) {
    return worldBox;
  }
  return new Box3().setFromObject(object3d);
}

export function getObjectMovementSpeedScale(object3d: Object3D): number {
  const box = getRenderableBounds(object3d);
  if (box.isEmpty()) {
    return 1;
  }
  const size = box.getSize(new Vector3());
  const longestEdge = Math.max(size.x, size.y, size.z, 0.01);
  return Math.min(Math.max(longestEdge * 0.05, 0.08), 12);
}

export function fitCameraToObject(
  camera: PerspectiveCamera,
  controls: OrbitControls,
  object: Object3D,
  fill = 0.72
): void {
  const box = getRenderableBounds(object);
  if (box.isEmpty()) {
    return;
  }

  const size = box.getSize(new Vector3());
  const center = box.getCenter(new Vector3());

  const fitOffset = 1.08;
  const vfov = MathUtils.degToRad(camera.fov);
  const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
  const fitHeightDistance = (size.y * 0.5) / Math.tan(vfov / 2);
  const fitWidthDistance = (size.x * 0.5) / Math.tan(hfov / 2);
  const distance = (fitOffset / Math.max(fill, 0.1)) * Math.max(fitHeightDistance, fitWidthDistance, size.z, 0.35);

  const maxSize = Math.max(size.x, size.y, size.z, 0.01);
  const direction = new Vector3(0.95, 0.32, 1.0).normalize();
  camera.position.copy(center).add(direction.multiplyScalar(distance));

  // Splats often contain detail very close to the viewpoint, so a smaller
  // near plane avoids overly aggressive clipping after framing.
  camera.near = Math.max(distance / 1000, 0.001);
  camera.far = Math.max(distance * 100, 100);
  camera.updateProjectionMatrix();

  controls.target.copy(center);
  controls.minDistance = Math.max(maxSize * 0.15, 0.05);
  controls.maxDistance = Math.max(distance * 8, 4);
  controls.update();
}
