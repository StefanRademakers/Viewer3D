import { LoadingManager } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { LoadedModel } from "./types";

const manager = new LoadingManager();
const gltfLoader = new GLTFLoader(manager);

function normalizeError(err: unknown): Error {
  if (err instanceof Error) {
    return err;
  }
  if (typeof err === "string") {
    return new Error(err);
  }
  return new Error("Unknown model loading error.");
}

export async function loadGlb(url: string): Promise<LoadedModel> {
  return new Promise((resolve, reject) => {
    gltfLoader.load(
      url,
      (gltf) => resolve({ root: gltf.scene, animations: gltf.animations ?? [] }),
      undefined,
      (err) => reject(normalizeError(err))
    );
  });
}
