import { SplatFileType, SplatMesh } from "@sparkjsdev/spark";
import { registerSplatSupport, SPLAT_CAPABILITIES, type LoadedAsset, type SplatSupport } from "./assetSupport";
import { getModelExtension } from "./loader";

const SPLAT_EXTENSIONS = new Set(["ply", "spz", "splat", "ksplat", "sog"]);

function normalizeSplatType(value?: string | null): SplatFileType | undefined {
  const type = value?.trim().toLowerCase();
  switch (type) {
    case "ply":
      return SplatFileType.PLY;
    case "spz":
      return SplatFileType.SPZ;
    case "splat":
      return SplatFileType.SPLAT;
    case "ksplat":
      return SplatFileType.KSPLAT;
    case "sog":
      return SplatFileType.PCSOGSZIP;
    default:
      return undefined;
  }
}

function inferFileName(url: string, explicitType?: string | null): string {
  try {
    const pathname = new URL(url, "http://localhost/").pathname;
    const leaf = pathname.split("/").pop()?.trim();
    if (leaf) return leaf;
  } catch {
    const leaf = url.split(/[/?#]/).filter(Boolean).pop()?.trim();
    if (leaf) return leaf;
  }
  const fallbackExt = explicitType?.trim().toLowerCase() || "spz";
  return `asset.${fallbackExt}`;
}

const support: SplatSupport = {
  canLoad(url, explicitType) {
    const extension = explicitType?.trim().toLowerCase() || getModelExtension(url);
    return SPLAT_EXTENSIONS.has(extension);
  },
  async load(url, explicitType): Promise<LoadedAsset> {
    const fileType = normalizeSplatType(explicitType) ?? normalizeSplatType(getModelExtension(url));
    const mesh = new SplatMesh({
      url,
      fileType,
      fileName: inferFileName(url, explicitType)
    });
    await mesh.initialized;
    mesh.name = mesh.name || inferFileName(url, explicitType);
    return {
      kind: "splat",
      root: mesh,
      animations: [],
      dispose: () => mesh.dispose(),
      capabilities: SPLAT_CAPABILITIES
    };
  }
};

registerSplatSupport(support);
