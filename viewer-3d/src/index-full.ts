import { Viewer3DElement } from "./Viewer3DElement";
import "./splatSupport";

declare global {
  interface Window {
    __VIEWER3D_BUILD__?: "mesh" | "full";
  }

  interface HTMLElementTagNameMap {
    "viewer-3d": Viewer3DElement;
  }
}

window.__VIEWER3D_BUILD__ = "full";

if (!customElements.get("viewer-3d")) {
  customElements.define("viewer-3d", Viewer3DElement);
}

export { Viewer3DElement };
