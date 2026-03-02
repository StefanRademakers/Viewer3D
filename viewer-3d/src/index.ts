import { Viewer3DElement } from "./Viewer3DElement";

declare global {
  interface HTMLElementTagNameMap {
    "viewer-3d": Viewer3DElement;
  }
}

if (!customElements.get("viewer-3d")) {
  customElements.define("viewer-3d", Viewer3DElement);
}

export { Viewer3DElement };
