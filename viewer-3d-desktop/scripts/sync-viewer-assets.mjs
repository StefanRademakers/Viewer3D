import { cpSync, existsSync, mkdirSync, rmSync, copyFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const desktopRoot = resolve(__dirname, "..");
const webRoot = resolve(desktopRoot, "..", "viewer-3d");
const appRoot = resolve(desktopRoot, "app");

const bundleSource = resolve(webRoot, "dist", "viewer-3d-full.v0.1.0.js");
const modelSourceDir = resolve(webRoot, "assets");
const worldSourceDir = resolve(webRoot, "world");
const htmlSource = resolve(desktopRoot, "app-template", "index.html");

if (!existsSync(bundleSource)) {
  throw new Error(`Viewer bundle not found: ${bundleSource}`);
}

rmSync(appRoot, { recursive: true, force: true });
mkdirSync(appRoot, { recursive: true });

copyFileSync(bundleSource, resolve(appRoot, "viewer-3d-full.v0.1.0.js"));

if (existsSync(modelSourceDir)) {
  cpSync(modelSourceDir, resolve(appRoot, "assets"), { recursive: true });
}
if (existsSync(worldSourceDir)) {
  cpSync(worldSourceDir, resolve(appRoot, "world"), { recursive: true });
}

copyFileSync(htmlSource, resolve(appRoot, "index.html"));

console.log("[sync] Desktop app assets synced.");
console.log(`[sync] App root: ${appRoot}`);
