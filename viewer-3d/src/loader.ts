import { LoadingManager } from "three";
import { Group } from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { getSplatSupport, MESH_CAPABILITIES, type LoadedAsset } from "./assetSupport";

const manager = new LoadingManager();
const gltfLoader = new GLTFLoader(manager);
const fbxLoader = new FBXLoader(manager);

function normalizeError(err: unknown): Error {
  if (err instanceof Error) {
    return err;
  }
  if (typeof err === "string") {
    return new Error(err);
  }
  return new Error("Unknown model loading error.");
}

export async function loadGlb(url: string): Promise<LoadedAsset> {
  return new Promise((resolve, reject) => {
    gltfLoader.load(
      url,
      (gltf) => resolve({ root: gltf.scene, animations: gltf.animations ?? [], kind: "mesh", capabilities: MESH_CAPABILITIES }),
      undefined,
      (err) => reject(normalizeError(err))
    );
  });
}

export async function loadFbx(url: string): Promise<LoadedAsset> {
  return new Promise((resolve, reject) => {
    fbxLoader.load(
      url,
      (fbx) => {
        const root = new Group();
        root.name = fbx.name || "FBX Scene";
        root.add(fbx);
        resolve({ root, animations: fbx.animations ?? [], kind: "mesh", capabilities: MESH_CAPABILITIES });
      },
      undefined,
      (err) => reject(normalizeError(err))
    );
  });
}

async function parseGlbBuffer(buffer: ArrayBuffer, url: string): Promise<LoadedAsset> {
  return new Promise((resolve, reject) => {
    gltfLoader.parse(
      buffer,
      url,
      (gltf) => resolve({ root: gltf.scene, animations: gltf.animations ?? [], kind: "mesh", capabilities: MESH_CAPABILITIES }),
      (err) => reject(normalizeError(err))
    );
  });
}

async function parseFbxBuffer(buffer: ArrayBuffer, url: string): Promise<LoadedAsset> {
  return new Promise((resolve, reject) => {
    try {
      const fbx = fbxLoader.parse(buffer, url);
      const root = new Group();
      root.name = fbx.name || "FBX Scene";
      root.add(fbx);
      resolve({ root, animations: fbx.animations ?? [], kind: "mesh", capabilities: MESH_CAPABILITIES });
    } catch (err) {
      reject(normalizeError(err));
    }
  });
}

export function getModelExtension(url: string): string {
  try {
    const normalized = new URL(url, "http://localhost/");
    const pathname = normalized.pathname.toLowerCase();
    const match = pathname.match(/\.([a-z0-9]+)$/);
    return match ? match[1] : "";
  } catch {
    const cleaned = url.split(/[?#]/, 1)[0].toLowerCase();
    const match = cleaned.match(/\.([a-z0-9]+)$/);
    return match ? match[1] : "";
  }
}

export async function loadModel(url: string, explicitType?: string | null): Promise<LoadedAsset> {
  const extension = explicitType?.trim().toLowerCase() || getModelExtension(url);
  const splatSupport = getSplatSupport();
  if (splatSupport?.canLoad(url, extension)) {
    return splatSupport.load(url, extension);
  }
  if (extension === "glb" || extension === "gltf") {
    return loadGlb(url);
  }
  if (extension === "fbx") {
    return loadFbx(url);
  }

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch model: ${response.status} ${response.statusText}`);
  }

  const buffer = await response.arrayBuffer();
  try {
    return await parseGlbBuffer(buffer, url);
  } catch {
    return parseFbxBuffer(buffer, url);
  }
}
