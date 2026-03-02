import {
  CanvasTexture,
  Color,
  Euler,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  OrthographicCamera,
  Quaternion,
  Raycaster,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  Vector2,
  Vector3,
  Vector4,
  CylinderGeometry,
  type Material,
  type Texture,
  type WebGLRenderer
} from "three";

type ViewHelperOptions = {
  size?: number;
  margin?: number;
  turnRate?: number;
};

function createCanvas(width: number, height: number): OffscreenCanvas | HTMLCanvasElement {
  if (typeof OffscreenCanvas !== "undefined") {
    const canvas = new OffscreenCanvas(width, height);
    return canvas;
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function createSpriteMaterial(color: Color, text = "", radius = 14, textColor = "#000000"): SpriteMaterial {
  const canvas = createCanvas(64, 64);
  const ctx = canvas.getContext("2d") as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (!ctx) {
    return new SpriteMaterial({ color, toneMapped: false });
  }

  ctx.clearRect(0, 0, 64, 64);
  ctx.beginPath();
  ctx.arc(32, 32, radius, 0, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = color.getStyle();
  ctx.fill();

  if (text) {
    ctx.font = "700 23px Segoe UI";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = textColor;
    ctx.fillText(text, 32, 34);
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return new SpriteMaterial({ map: texture, toneMapped: false });
}

export class CustomViewHelper extends Object3D {
  public animating = false;
  public readonly center = new Vector3();

  private readonly size: number;
  private readonly margin: number;
  private readonly turnRate: number;
  private readonly domElement: HTMLElement;
  private readonly camera: { position: Vector3; quaternion: Quaternion };
  private readonly orthoCamera: OrthographicCamera;
  private readonly interactiveObjects: Object3D[] = [];
  private readonly raycaster = new Raycaster();
  private readonly mouse = new Vector2();
  private readonly viewport = new Vector4();
  private readonly targetPosition = new Vector3();
  private readonly targetQuaternion = new Quaternion();
  private readonly q1 = new Quaternion();
  private readonly q2 = new Quaternion();
  private readonly dummy = new Object3D();
  private radius = 0;

  constructor(camera: { position: Vector3; quaternion: Quaternion }, domElement: HTMLElement, options: ViewHelperOptions = {}) {
    super();
    this.camera = camera;
    this.domElement = domElement;
    this.size = options.size ?? 64;
    this.margin = options.margin ?? 12;
    this.turnRate = options.turnRate ?? Math.PI * 1.2;

    this.orthoCamera = new OrthographicCamera(-2, 2, 2, -2, 0, 4);
    this.orthoCamera.position.set(0, 0, 2);

    const colorX = new Color("#ff4466");
    const colorY = new Color("#88ff44");
    const colorZ = new Color("#4488ff");

    const axisGeom = new CylinderGeometry(0.04, 0.04, 0.8, 7).rotateZ(-Math.PI / 2).translate(0.4, 0, 0);
    const xAxis = new Mesh(axisGeom, new MeshBasicMaterial({ color: colorX, toneMapped: false }));
    const yAxis = new Mesh(axisGeom, new MeshBasicMaterial({ color: colorY, toneMapped: false }));
    const zAxis = new Mesh(axisGeom, new MeshBasicMaterial({ color: colorZ, toneMapped: false }));
    yAxis.rotation.z = Math.PI / 2;
    zAxis.rotation.y = -Math.PI / 2;
    this.add(xAxis, yAxis, zAxis);

    const posX = new Sprite(createSpriteMaterial(colorX, "X", 13, "#000000"));
    const posY = new Sprite(createSpriteMaterial(colorY, "Y", 13, "#000000"));
    const posZ = new Sprite(createSpriteMaterial(colorZ, "Z", 13, "#000000"));
    const negX = new Sprite(createSpriteMaterial(new Color("#f84359"), "", 10));
    const negY = new Sprite(createSpriteMaterial(new Color("#add643"), "", 10));
    const negZ = new Sprite(createSpriteMaterial(new Color("#489fe2"), "", 10));

    posX.position.x = 1;
    posY.position.y = 1;
    posZ.position.z = 1;
    negX.position.x = -1;
    negY.position.y = -1;
    negZ.position.z = -1;
    const circleControlSize = 1.35;
    posX.scale.setScalar(circleControlSize);
    posY.scale.setScalar(circleControlSize);
    posZ.scale.setScalar(circleControlSize);
    negX.scale.setScalar(circleControlSize);
    negY.scale.setScalar(circleControlSize);
    negZ.scale.setScalar(circleControlSize);

    posX.userData.type = "posX";
    posY.userData.type = "posY";
    posZ.userData.type = "posZ";
    negX.userData.type = "negX";
    negY.userData.type = "negY";
    negZ.userData.type = "negZ";

    this.add(posX, posY, posZ, negX, negY, negZ);
    this.interactiveObjects.push(posX, posY, posZ, negX, negY, negZ);
  }

  private prepareAnimationData(type: string): void {
    switch (type) {
      case "posX":
        this.targetPosition.set(1, 0, 0);
        this.targetQuaternion.setFromEuler(new Euler(0, Math.PI * 0.5, 0));
        break;
      case "posY":
        this.targetPosition.set(0, 1, 0);
        this.targetQuaternion.setFromEuler(new Euler(-Math.PI * 0.5, 0, 0));
        break;
      case "posZ":
        this.targetPosition.set(0, 0, 1);
        this.targetQuaternion.setFromEuler(new Euler());
        break;
      case "negX":
        this.targetPosition.set(-1, 0, 0);
        this.targetQuaternion.setFromEuler(new Euler(0, -Math.PI * 0.5, 0));
        break;
      case "negY":
        this.targetPosition.set(0, -1, 0);
        this.targetQuaternion.setFromEuler(new Euler(Math.PI * 0.5, 0, 0));
        break;
      case "negZ":
        this.targetPosition.set(0, 0, -1);
        this.targetQuaternion.setFromEuler(new Euler(0, Math.PI, 0));
        break;
      default:
        return;
    }

    this.radius = this.camera.position.distanceTo(this.center);
    this.targetPosition.multiplyScalar(this.radius).add(this.center);

    this.dummy.position.copy(this.center);
    this.dummy.lookAt(this.camera.position);
    this.q1.copy(this.dummy.quaternion);
    this.dummy.lookAt(this.targetPosition);
    this.q2.copy(this.dummy.quaternion);
    this.animating = true;
  }

  public handleClick(event: PointerEvent): boolean {
    if (this.animating) {
      return false;
    }
    const rect = this.domElement.getBoundingClientRect();
    const offsetX = rect.left + (this.domElement.offsetWidth - this.size - this.margin);
    const offsetY = rect.top + this.margin;

    this.mouse.x = ((event.clientX - offsetX) / this.size) * 2 - 1;
    this.mouse.y = -((event.clientY - offsetY) / this.size) * 2 + 1;
    if (this.mouse.x < -1 || this.mouse.x > 1 || this.mouse.y < -1 || this.mouse.y > 1) {
      return false;
    }

    this.raycaster.setFromCamera(this.mouse, this.orthoCamera);
    const intersects = this.raycaster.intersectObjects(this.interactiveObjects);
    if (!intersects.length) {
      return false;
    }

    this.prepareAnimationData(intersects[0].object.userData.type as string);
    return true;
  }

  public update(delta: number): void {
    if (!this.animating) {
      return;
    }
    const step = delta * this.turnRate;
    this.q1.rotateTowards(this.q2, step);
    this.camera.position.set(0, 0, 1).applyQuaternion(this.q1).multiplyScalar(this.radius).add(this.center);
    this.camera.quaternion.rotateTowards(this.targetQuaternion, step);
    if (this.q1.angleTo(this.q2) === 0) {
      this.animating = false;
    }
  }

  public render(renderer: WebGLRenderer): void {
    this.quaternion.copy(this.camera.quaternion).invert();
    this.updateMatrixWorld();

    const x = this.domElement.offsetWidth - this.size - this.margin;
    const y = this.domElement.offsetHeight - this.size - this.margin;

    renderer.clearDepth();
    renderer.getViewport(this.viewport);
    renderer.setViewport(x, y, this.size, this.size);
    renderer.render(this, this.orthoCamera);
    renderer.setViewport(this.viewport.x, this.viewport.y, this.viewport.z, this.viewport.w);
  }

  public dispose(): void {
    this.traverse((node) => {
      const mesh = node as Object3D & { material?: Material | Material[]; geometry?: { dispose: () => void } };
      if (mesh.geometry) {
        mesh.geometry.dispose();
      }
      if (mesh.material) {
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => {
            const mm = m as Material & { map?: Texture | null };
            mm.map?.dispose();
            mm.dispose();
          });
        } else {
          const mm = mesh.material as Material & { map?: Texture | null };
          mm.map?.dispose();
          mm.dispose();
        }
      }
    });
  }
}
