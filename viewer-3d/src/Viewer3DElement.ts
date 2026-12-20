import { AnimationMixer, Box3, CanvasTexture, FrontSide, LoopRepeat, MathUtils, MeshBasicMaterial, MeshNormalMaterial, Raycaster, SRGBColorSpace, Vector2, Vector3, type AnimationAction, type AnimationClip, type Material, type Object3D, type Texture } from "three";
import { MESH_CAPABILITIES, type AssetKind, type LoadedAsset, type ViewerAssetCapabilities } from "./assetSupport";
import { loadEnvironmentMap } from "./environment";
import { fitCameraToObject, getObjectMovementSpeedScale } from "./fit";
import { loadModel } from "./loader";
import { createScene } from "./scene";
import type { RenderMode, SceneBundle, ViewerState } from "./types";

type EnvOption = { id: string; label: string; hdr: string; preview?: string };
type ThumbnailOptions = {
  width?: number;
  height?: number;
  type?: "image/png" | "image/jpeg" | "image/webp";
  quality?: number;
};
const RENDER_MODES: RenderMode[] = ["original", "unlit", "normals", "wireframe"];
const GRADIENT_CENTER_COLOR = "#55585b";
const GRADIENT_EDGE_COLOR = "#0e0e10";
const INTEGER_FORMATTER = new Intl.NumberFormat("en-US");
const gradientTextureCache = new Map<string, CanvasTexture>();
const ICON_LIST = `<svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="currentColor"><path d="M280-600v-80h560v80H280Zm0 160v-80h560v80H280Zm0 160v-80h560v80H280ZM160-600q-17 0-28.5-11.5T120-640q0-17 11.5-28.5T160-680q17 0 28.5 11.5T200-640q0 17-11.5 28.5T160-600Zm0 160q-17 0-28.5-11.5T120-480q0-17 11.5-28.5T160-520q17 0 28.5 11.5T200-480q0 17-11.5 28.5T160-440Zm0 160q-17 0-28.5-11.5T120-320q0-17 11.5-28.5T160-360q17 0 28.5 11.5T200-320q0 17-11.5 28.5T160-280Z"/></svg>`;
const ICON_EYE_ON = `<svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="currentColor"><path d="M607.5-372.5Q660-425 660-500t-52.5-127.5Q555-680 480-680t-127.5 52.5Q300-575 300-500t52.5 127.5Q405-320 480-320t127.5-52.5Zm-204-51Q372-455 372-500t31.5-76.5Q435-608 480-608t76.5 31.5Q588-545 588-500t-31.5 76.5Q525-392 480-392t-76.5-31.5ZM214-281.5Q94-363 40-500q54-137 174-218.5T480-800q146 0 266 81.5T920-500q-54 137-174 218.5T480-200q-146 0-266-81.5ZM480-500Zm207.5 160.5Q782-399 832-500q-50-101-144.5-160.5T480-720q-113 0-207.5 59.5T128-500q50 101 144.5 160.5T480-280q113 0 207.5-59.5Z"/></svg>`;
const ICON_EYE_OFF = `<svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="currentColor"><path d="m644-428-58-58q9-47-27-88t-93-32l-58-58q17-8 34.5-12t37.5-4q75 0 127.5 52.5T660-500q0 20-4 37.5T644-428Zm128 126-58-56q38-29 67.5-63.5T832-500q-50-101-143.5-160.5T480-720q-29 0-57 4t-55 12l-62-62q41-17 84-25.5t90-8.5q151 0 269 83.5T920-500q-23 59-60.5 109.5T772-302Zm20 246L624-222q-35 11-70.5 16.5T480-200q-151 0-269-83.5T40-500q21-53 53-98.5t73-81.5L56-792l56-56 736 736-56 56ZM222-624q-29 26-53 57t-41 67q50 101 143.5 160.5T480-280q20 0 39-2.5t39-5.5l-36-38q-11 3-21 4.5t-21 1.5q-75 0-127.5-52.5T300-500q0-11 1.5-21t4.5-21l-84-82Zm319 93Zm-151 75Z"/></svg>`;
const ICON_FRAME = `<svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="currentColor"><path d="M200-120q-33 0-56.5-23.5T120-200v-160h80v160h160v80H200Zm400 0v-80h160v-160h80v160q0 33-23.5 56.5T760-120H600ZM120-600v-160q0-33 23.5-56.5T200-840h160v80H200v160h-80Zm640 0v-160H600v-80h160q33 0 56.5 23.5T840-760v160h-80Z"/></svg>`;
const ICON_FLIP = `<svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 0 24 24" width="24px" fill="currentColor"><path d="M0 0h24v24H0z" fill="none"/><path d="M16 17.01V10h-2v7.01h-3L15 21l4-3.99h-3zM9 3L5 6.99h3V14h2V6.99h3L9 3z"/></svg>`;
const ICON_CENTER = `<svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 0 24 24" width="24px" fill="currentColor"><path d="M0 0h24v24H0z" fill="none"/><path d="M12 8c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm-7 7H3v4c0 1.1.9 2 2 2h4v-2H5v-4zM5 5h4V3H5c-1.1 0-2 .9-2 2v4h2V5zm14-2h-4v2h4v4h2V5c0-1.1-.9-2-2-2zm0 16h-4v2h4c1.1 0 2-.9 2-2v-4h-2v4z"/></svg>`;
const ICON_PLAY = `<svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="currentColor"><path d="M320-200v-560l440 280-440 280Zm80-280Zm0 134 210-134-210-134v268Z"/></svg>`;

function createGradientBackgroundTexture(centerColor: string, edgeColor: string): CanvasTexture {
  const key = `${centerColor}|${edgeColor}`;
  const cached = gradientTextureCache.get(key);
  if (cached) return cached;

  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    const fallback = new CanvasTexture(canvas);
    fallback.colorSpace = SRGBColorSpace;
    gradientTextureCache.set(key, fallback);
    return fallback;
  }

  const center = size * 0.5;
  const grad = ctx.createRadialGradient(center, center, size * 0.04, center, center, size * 0.62);
  grad.addColorStop(0, centerColor);
  grad.addColorStop(1, edgeColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  gradientTextureCache.set(key, texture);
  return texture;
}

const TEMPLATE = document.createElement("template");
TEMPLATE.innerHTML = `
<style>
:host{--viewer-bg:#111;--viewer-border:#2b2b2b;--viewer-text:#e8e8e8;--viewer-muted:#9a9a9a;--viewer-tool-bg:rgba(20,20,20,.92);--viewer-tool-bg-active:rgba(58,58,58,.95);--viewer-tool-border:#3a3a3a;--viewer-tool-text:#e6e6e6;display:block;width:100%;height:320px;min-height:180px}
.root{position:relative;width:100%;height:100%;overflow:visible;border:1px solid var(--viewer-border);border-radius:var(--viewer-radius,12px);background:var(--viewer-bg)}
.canvas-wrap{position:absolute;inset:0}.toolbar{position:absolute;top:10px;left:10px;right:auto;z-index:10;display:none;gap:8px;flex-direction:column;transform:none}.toolbar.show{display:flex}
.toolbar.right{left:auto;right:25px;top:10px;align-items:flex-end}
.toolbar.center{top:50%;transform:translateY(-50%)}
.tool{width:36px;height:36px;border:1px solid var(--viewer-tool-border);border-radius:10px;background:var(--viewer-tool-bg);color:var(--viewer-tool-text);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;padding:0}
.tool svg{width:20px;height:20px;fill:currentColor}.tool:hover{border-color:#8c8c8c}.tool.active{background:var(--viewer-tool-bg-active);border-color:#a0a0a0}
.mode-group,.env-group{position:relative}
.mode-menu{position:absolute;top:0;left:calc(100% + 8px);min-width:128px;border:1px solid var(--viewer-tool-border);border-radius:10px;padding:4px;background:rgba(12,12,12,.97);box-shadow:0 16px 30px -18px rgba(0,0,0,.95);display:none;flex-direction:column;gap:3px;z-index:30}
.toolbar.right .mode-menu{left:auto;right:calc(100% + 8px)}
.toolbar.center .mode-menu{top:50%;transform:translateY(-50%)}
.mode-menu.open{display:flex}.mode-item{border:0;border-radius:7px;padding:7px 9px;background:transparent;color:var(--viewer-tool-text);font:600 12px/1.2 "Segoe UI",Tahoma,sans-serif;text-align:left;cursor:pointer}
.mode-item.active{background:#3a3a3a}
.env-panel{position:absolute;top:0;left:calc(100% + 8px);width:304px;max-width:304px;border:1px solid #292929;border-radius:16px;background:rgba(20,21,24,.98);box-shadow:0 18px 34px -16px rgba(0,0,0,.88);padding:12px;display:none;gap:11px;color:var(--viewer-text);font:500 12px/1.3 "Segoe UI",Tahoma,sans-serif;z-index:30}
.toolbar.right .env-panel{left:auto;right:calc(100% + 8px)}
.toolbar.center .env-panel{top:50%;transform:translateY(-50%)}
.env-panel.open{display:grid}.env-head{display:flex;align-items:center;justify-content:space-between;font-weight:600;font-size:13px;line-height:1.1}.env-close{width:20px;height:20px;border:0;border-radius:6px;background:transparent;color:var(--viewer-muted);cursor:pointer;font-size:15px;line-height:1}.env-close:hover{color:#e5e5e5;background:rgba(255,255,255,.06)}
.field{display:grid;gap:7px}.field label{color:var(--viewer-muted);font-size:11px;letter-spacing:.02em}
.number{width:100%;border:1px solid #343434;border-radius:10px;background:#191919;color:var(--viewer-text);padding:8px 10px;min-width:0;box-sizing:border-box;font-size:11px;line-height:1.1}
.env-grid{display:grid;grid-template-columns:repeat(4,64px);grid-auto-rows:64px;gap:8px}
.env-tile{width:64px;height:64px;border:0;border-radius:10px;background:transparent;padding:0;overflow:hidden;cursor:pointer;position:relative;display:block}
.env-tile img{width:100%;height:100%;display:block;object-fit:cover}
.env-tile.active{border-radius:50%;box-shadow:0 0 0 2px rgba(220,220,220,.85)}
.env-tile-fallback{position:absolute;inset:0;display:grid;place-items:center;padding:6px;font-size:10px;color:#d7d7d7;text-align:center;line-height:1.2}
.env-empty{grid-column:1 / -1;color:var(--viewer-muted);font-size:11px;padding:6px 0}
.range-row{display:grid;grid-template-columns:1fr 56px;gap:8px;align-items:center;min-width:0}
.range{width:100%;min-width:0;height:18px;appearance:none;-webkit-appearance:none;background:transparent;outline:none;touch-action:pan-x}
.range:focus{outline:none}
.range::-webkit-slider-runnable-track{height:4px;border-radius:999px;background:#404040;border:0;box-shadow:none}
.range::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;margin-top:-5px;width:14px;height:14px;border-radius:50%;border:1px solid #c7c7c7;background:#d9d9d9;box-shadow:none}
.range::-moz-range-track{height:4px;border-radius:999px;background:#404040;border:0;box-shadow:none}
.range::-moz-range-thumb{width:14px;height:14px;border-radius:50%;border:1px solid #c7c7c7;background:#d9d9d9;box-shadow:none}
.switch-row{display:flex;align-items:center;justify-content:space-between;gap:8px}
.number::-webkit-outer-spin-button,.number::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}
.number[type=number]{-moz-appearance:textfield}
.env-auto-rotate{appearance:none;-webkit-appearance:none;width:34px;height:20px;border-radius:999px;border:1px solid #4a4a4a;background:#242424;position:relative;cursor:pointer;flex:0 0 auto}
.env-auto-rotate::before{content:"";position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;background:#bdbdbd;transition:transform 120ms ease}
.env-auto-rotate:checked::before{transform:translateX(14px);background:#ececec}
.env-reset{width:100%;border:1px solid #343434;border-radius:10px;background:#1a1a1a;color:var(--viewer-text);padding:8px 10px;font:600 11px/1.2 "Segoe UI",Tahoma,sans-serif;cursor:pointer}
.env-reset:hover{border-color:#4a4a4a}
.info-group{position:relative}
.info-panel{position:absolute;top:0;left:calc(100% + 8px);width:min(276px,calc(100vw - 32px));border:1px solid #292929;border-radius:16px;background:rgba(20,21,24,.98);box-shadow:0 18px 34px -16px rgba(0,0,0,.88);padding:12px;display:none;gap:10px;color:var(--viewer-text);font:500 12px/1.3 "Segoe UI",Tahoma,sans-serif;z-index:30}
.toolbar.right .info-panel{left:auto;right:calc(100% + 8px)}
.toolbar.center .info-panel{top:50%;transform:translateY(-50%)}
.info-panel.open{display:grid}
.outliner-group{position:relative}
.outliner-panel{position:absolute;top:0;left:calc(100% + 8px);width:min(320px,calc(100vw - 32px));border:1px solid #292929;border-radius:16px;background:rgba(20,21,24,.98);box-shadow:0 18px 34px -16px rgba(0,0,0,.88);padding:12px;display:none;gap:10px;color:var(--viewer-text);font:500 12px/1.3 "Segoe UI",Tahoma,sans-serif;z-index:30}
.toolbar.right .outliner-panel{left:auto;right:calc(100% + 8px)}
.toolbar.center .outliner-panel{top:50%;transform:translateY(-50%)}
.outliner-panel.open{display:grid}
.outliner-tree{display:grid;gap:2px;max-height:min(420px,60vh);overflow:auto;padding-right:2px}
.outliner-tree{scrollbar-color:#3a3a3a #151515;scrollbar-width:thin}
.outliner-tree::-webkit-scrollbar{width:10px}
.outliner-tree::-webkit-scrollbar-track{background:#151515;border-radius:999px}
.outliner-tree::-webkit-scrollbar-thumb{background:#3a3a3a;border-radius:999px;border:2px solid #151515}
.outliner-tree::-webkit-scrollbar-thumb:hover{background:#4a4a4a}
.outliner-row{display:grid;grid-template-columns:16px minmax(0,1fr) auto;align-items:center;gap:6px;min-height:24px}
.outliner-spacer{width:16px;height:16px}
.outliner-toggle{width:16px;height:16px;border:0;background:transparent;color:var(--viewer-muted);padding:0;cursor:pointer;line-height:1}
.outliner-toggle:hover{color:var(--viewer-text)}
.outliner-label{border:0;background:transparent;color:var(--viewer-text);text-align:left;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:2px 0;cursor:pointer}
.outliner-label.active{color:#f3f3f3;font-weight:700}
.outliner-actions{display:flex;align-items:center;gap:2px}
.outliner-action{width:22px;height:22px;border:0;border-radius:6px;background:transparent;color:var(--viewer-muted);padding:0;display:grid;place-items:center;cursor:pointer}
.outliner-action:hover{color:var(--viewer-text);background:rgba(255,255,255,.06)}
.outliner-action svg{width:15px;height:15px;fill:currentColor}
.outliner-empty{color:var(--viewer-muted);font-size:11px;padding:6px 0}
.animation-group{position:relative}
.animation-panel{position:absolute;top:0;left:calc(100% + 8px);width:min(280px,calc(100vw - 32px));border:1px solid #292929;border-radius:16px;background:rgba(20,21,24,.98);box-shadow:0 18px 34px -16px rgba(0,0,0,.88);padding:12px;display:none;gap:10px;color:var(--viewer-text);font:500 12px/1.3 "Segoe UI",Tahoma,sans-serif;z-index:30}
.toolbar.right .animation-panel{left:auto;right:calc(100% + 8px)}
.toolbar.center .animation-panel{top:50%;transform:translateY(-50%)}
.animation-panel.open{display:grid}
.anim-stop{width:100%;border:1px solid #343434;border-radius:10px;background:#1a1a1a;color:var(--viewer-text);padding:8px 10px;font:600 11px/1.2 "Segoe UI",Tahoma,sans-serif;cursor:pointer}
.anim-stop:hover{border-color:#4a4a4a}
.anim-list{display:grid;gap:5px;max-height:min(320px,55vh);overflow:auto;padding-right:2px}
.anim-item{border:1px solid #303030;border-radius:9px;background:#171717;color:var(--viewer-text);padding:7px 8px;text-align:left;cursor:pointer;font:500 12px/1.25 "Segoe UI",Tahoma,sans-serif}
.anim-item:hover{border-color:#454545}
.anim-item.active{border-color:#9f9f9f;background:#252525}
.anim-empty{color:var(--viewer-muted);font-size:11px;padding:6px 0}
.info-kv{display:flex;align-items:center;justify-content:space-between;gap:10px}
.info-kv-label{color:var(--viewer-muted)}
.info-kv-value{font-weight:600;color:var(--viewer-text)}
.info-texture-list{display:grid;gap:6px;max-height:180px;overflow:auto;padding-right:2px}
.info-texture-item{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center;border:1px solid #303030;border-radius:9px;background:#171717;padding:6px 8px}
.info-texture-name{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--viewer-text)}
.info-texture-size{color:var(--viewer-muted);font-size:11px}
.info-empty{color:var(--viewer-muted);font-size:11px}
.status{position:absolute;inset:0;display:grid;place-items:center;padding:16px;color:var(--viewer-text);background:linear-gradient(180deg,rgba(10,10,10,.45),rgba(10,10,10,.72));text-align:center;pointer-events:none;font:500 14px/1.4 "Segoe UI",Tahoma,sans-serif}
.status[data-state="ready"]{display:none}.status small{display:block;margin-top:7px;color:var(--viewer-muted);font-size:12px}
@media (pointer:coarse) and (max-width:900px){
  .toolbar{gap:6px}
  .tool{width:32px;height:32px;border-radius:9px}
  .tool svg{width:18px;height:18px}
  .mode-menu{min-width:112px}
  .mode-item{padding:6px 8px;font-size:11px}
  .env-panel{width:272px;max-width:272px;padding:10px;gap:9px;border-radius:14px}
  .env-head{font-size:12px}
  .field{gap:6px}
  .field label{font-size:10px}
  .env-grid{grid-template-columns:repeat(4,56px);grid-auto-rows:56px;gap:6px}
  .env-tile{width:56px;height:56px}
  .range-row{grid-template-columns:1fr 50px;gap:7px}
  .number{padding:7px 8px;font-size:10px}
  .info-panel{width:248px;padding:10px;gap:8px;border-radius:14px}
  .outliner-panel{width:256px;padding:10px;gap:8px;border-radius:14px}
  .outliner-tree{max-height:min(320px,55vh)}
  .animation-panel{width:240px;padding:10px;gap:8px;border-radius:14px}
}
</style>
<div class="root" part="root">
  <div class="canvas-wrap" part="canvas"></div>
  <div class="toolbar" part="toolbar">
    <button class="tool home-btn" part="button button-home" type="button" title="Reset camera"><svg viewBox="0 -960 960 960"><path d="M160-120v-480l320-240 320 240v480H560v-280H400v280H160Z"/></svg></button>
    <button class="tool flip-btn" part="button button-flip" type="button" title="Flip splat">${ICON_FLIP}</button>
    <button class="tool center-btn" part="button button-center" type="button" title="Center splat">${ICON_CENTER}</button>
    <div class="mode-group">
      <button class="tool mode-trigger-btn" part="button button-mode-trigger" type="button" aria-expanded="false"><svg viewBox="0 -960 960 960"><path d="M440-183v-274L200-596v274l240 139Zm80 0 240-139v-274L520-457v274Zm-40-343 237-137-237-137-237 137 237 137ZM160-252q-19-11-29.5-29T120-321v-318q0-22 10.5-40t29.5-29l280-161q19-11 40-11t40 11l280 161q19 11 29.5 29t10.5 40v318q0 22-10.5 40T800-252L520-91q-19 11-40 11t-40-11L160-252Zm320-228Z"/></svg></button>
      <div class="mode-menu" part="mode-menu">
        <button class="mode-item" data-mode="original" type="button">Original</button>
        <button class="mode-item" data-mode="unlit" type="button">Unlit</button>
        <button class="mode-item" data-mode="normals" type="button">Normals</button>
        <button class="mode-item" data-mode="wireframe" type="button">Wireframe</button>
      </div>
    </div>
    <div class="env-group">
      <button class="tool env-btn" part="button button-env" type="button" title="Environment settings" aria-expanded="false"><svg viewBox="0 -960 960 960"><path d="M338.5-338.5Q280-397 280-480t58.5-141.5Q397-680 480-680t141.5 58.5Q680-563 680-480t-58.5 141.5Q563-280 480-280t-141.5-58.5ZM200-440H40v-80h160v80Zm720 0H760v-80h160v80ZM440-760v-160h80v160h-80Zm0 720v-160h80v160h-80ZM256-650l-101-97 57-59 96 100-52 56Zm492 496-97-101 53-55 101 97-57 59Zm-98-550 97-101 59 57-100 96-56-52ZM154-212l101-97 55 53-97 101-59-57Z"/></svg></button>
      <div class="env-panel" part="env-panel">
        <div class="env-head"><span>Environment Settings</span><button class="env-close" type="button">&times;</button></div>
        <div class="field">
          <label>HDRI</label>
          <div class="env-grid"></div>
        </div>
        <div class="field"><label>Strength</label><div class="range-row"><input class="range env-strength-range" type="range" min="0" max="4" step="0.05"><input class="number env-strength-number" type="number" min="0" max="4" step="0.05"></div></div>
        <div class="field"><label>Ambient</label><div class="range-row"><input class="range env-ambient-range" type="range" min="0" max="4" step="0.05"><input class="number env-ambient-number" type="number" min="0" max="4" step="0.05"></div></div>
        <div class="field"><label>Rotation</label><div class="range-row"><input class="range env-rotation-range" type="range" min="-180" max="180" step="1"><input class="number env-rotation-number" type="number" min="-180" max="180" step="1"></div></div>
        <div class="switch-row"><label>Auto Rotate</label><input class="env-auto-rotate" type="checkbox"></div>
        <button class="env-reset" type="button">Reset</button>
      </div>
    </div>
    <button class="tool bg-btn" part="button button-bg" type="button" title="Toggle background mode (gradient/HDRI)"><svg viewBox="0 -960 960 960"><path d="m46-160 138-276q10-20 28.5-32t41.5-12q24 0 44 12.5t29 35.5l27 66q2 6 9 5.5t9-6.5l86-287q14-48 53.5-77t89.5-29q49 0 87.5 28.5T742-657l173 497h-85L666-632q-8-23-25-35.5T601-680q-23 0-40.5 13T535-631l-86 287q-9 28-32.5 46T363-280q-27 0-50-14.5T280-335l-27-66-118 241H46Zm194-400q-50 0-85-35.5T120-680q0-50 35-85t85-35q50 0 85 35t35 85q0 49-35 84.5T240-560Zm0-80q17 0 28.5-11.5T280-680q0-17-11.5-28.5T240-720q-17 0-28.5 11.5T200-680q0 17 11.5 28.5T240-640Zm123 360ZM240-680Z"/></svg></button>
    <div class="animation-group">
      <button class="tool animation-btn" part="button button-animation" type="button" title="Animations" aria-expanded="false">${ICON_PLAY}</button>
      <div class="animation-panel" part="animation-panel">
        <div class="env-head"><span>Animations</span><button class="env-close animation-close" type="button">&times;</button></div>
        <button class="anim-stop" type="button">Stop</button>
        <div class="anim-list"></div>
      </div>
    </div>
    <div class="outliner-group">
      <button class="tool outliner-btn" part="button button-outliner" type="button" title="Scene outliner" aria-expanded="false">${ICON_LIST}</button>
      <div class="outliner-panel" part="outliner-panel">
        <div class="env-head"><span>Scene Outliner</span><button class="env-close outliner-close" type="button">&times;</button></div>
        <div class="outliner-tree"></div>
      </div>
    </div>
    <div class="info-group">
      <button class="tool info-btn" part="button button-info" type="button" title="Model info" aria-expanded="false"><svg viewBox="0 -960 960 960"><path d="M440-280h80v-240h-80v240Zm68.5-331.5Q520-623 520-640t-11.5-28.5Q497-680 480-680t-28.5 11.5Q440-657 440-640t11.5 28.5Q463-600 480-600t28.5-11.5ZM480-80q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm0-80q134 0 227-93t93-227q0-134-93-227t-227-93q-134 0-227 93t-93 227q0 134 93 227t227 93Zm0-320Z"/></svg></button>
      <div class="info-panel" part="info-panel">
        <div class="env-head"><span>Model Info</span><button class="env-close info-close" type="button">&times;</button></div>
        <div class="info-kv"><span class="info-kv-label">Triangles</span><span class="info-kv-value info-triangles">0</span></div>
        <div class="info-kv"><span class="info-kv-label">Vertices</span><span class="info-kv-value info-vertices">0</span></div>
        <div class="field">
          <label>Textures: <span class="info-textures">0</span></label>
          <div class="info-texture-list"></div>
        </div>
      </div>
    </div>
  </div>
  <div class="status" part="status" data-state="idle">Set <code>src</code> to load a model</div>
</div>
`;

function parseEnvOptions(raw: string | null): EnvOption[] {
  if (!raw) return [];
  try {
    const input = JSON.parse(raw);
    if (!Array.isArray(input)) return [];
    return input.flatMap((x) => {
      if (!x || typeof x !== "object") return [];
      const r = x as Record<string, unknown>;
      if (typeof r.id !== "string" || typeof r.hdr !== "string") return [];
      const id = r.id.trim();
      const hdr = r.hdr.trim();
      if (!id || !hdr) return [];
      return [{
        id,
        hdr,
        label: typeof r.label === "string" && r.label.trim() ? r.label.trim() : id,
        preview: typeof r.preview === "string" && r.preview.trim() ? r.preview.trim() : undefined
      }];
    });
  } catch {
    return [];
  }
}
function clamp(n: number, min: number, max: number): number { return Math.min(max, Math.max(min, n)); }
function num(v: string | null, d: number): number { const n = Number(v); return Number.isFinite(n) ? n : d; }

function disposeMaterial(m: Material): void {
  const anyMat = m as Material & Record<string, unknown>;
  Object.values(anyMat).forEach((v) => { if (v && typeof v === "object" && "isTexture" in v) (v as Texture).dispose(); });
  m.dispose();
}
function disposeMaterialEntry(m: Material | Material[]): void { Array.isArray(m) ? m.forEach(disposeMaterial) : disposeMaterial(m); }
function disposeObject3D(root: Object3D): void {
  root.traverse((node) => {
    const mesh = node as Object3D & { isMesh?: boolean; geometry?: { dispose: () => void }; material?: Material | Material[] };
    if (!mesh.isMesh) return;
    mesh.geometry?.dispose();
    if (mesh.material) disposeMaterialEntry(mesh.material);
  });
}

type ModelTextureInfo = { name: string; size: string };
type ModelStats = { triangles: number; vertices: number; textures: ModelTextureInfo[] };

function formatInt(n: number): string { return INTEGER_FORMATTER.format(Math.max(0, Math.floor(n))); }
function clampInt(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.floor(n)));
}

function textureSizeLabel(tex: Texture): string {
  const img = (tex as Texture & { image?: unknown }).image as { width?: number; height?: number; data?: { width?: number; height?: number } } | undefined;
  const width = typeof img?.width === "number" ? img.width : typeof img?.data?.width === "number" ? img.data.width : 0;
  const height = typeof img?.height === "number" ? img.height : typeof img?.data?.height === "number" ? img.data.height : 0;
  if (width > 0 && height > 0) return `${width} x ${height}`;
  return "unknown";
}

function textureName(tex: Texture): string {
  if (tex.name && tex.name.trim()) return tex.name.trim();
  const src = (tex as Texture & { image?: { currentSrc?: string; src?: string } }).image;
  const raw = src?.currentSrc || src?.src || "";
  if (!raw) return "texture";
  const clean = raw.split("?")[0].split("#")[0];
  const parts = clean.split(/[\\/]/);
  return parts[parts.length - 1] || "texture";
}

function collectModelStats(root: Object3D): ModelStats {
  let triangles = 0;
  let vertices = 0;
  const textures = new Map<string, ModelTextureInfo>();

  root.traverse((node) => {
    const mesh = node as Object3D & {
      isMesh?: boolean;
      geometry?: { index?: { count?: number } | null; attributes?: { position?: { count?: number } } };
      material?: Material | Material[];
    };
    if (!mesh.isMesh) return;

    const posCount = mesh.geometry?.attributes?.position?.count ?? 0;
    vertices += posCount;
    const idxCount = mesh.geometry?.index?.count ?? 0;
    triangles += idxCount > 0 ? Math.floor(idxCount / 3) : Math.floor(posCount / 3);

    const mats = mesh.material ? (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) : [];
    mats.forEach((mat) => {
      const anyMat = mat as Material & Record<string, unknown>;
      Object.values(anyMat).forEach((value) => {
        const tex = value as Texture & { uuid?: string; isTexture?: boolean };
        if (!tex || typeof tex !== "object" || !tex.isTexture || !tex.uuid) return;
        if (textures.has(tex.uuid)) return;
        textures.set(tex.uuid, { name: textureName(tex), size: textureSizeLabel(tex) });
      });
    });
  });

  return { triangles, vertices, textures: Array.from(textures.values()) };
}

function buildUnlitMaterial(material: Material | null): MeshBasicMaterial {
  const src = material as (Material & { color?: { clone: () => unknown }; map?: Texture | null; transparent?: boolean; opacity?: number; side?: number; alphaTest?: number; vertexColors?: boolean; name?: string }) | null;
  const m = new MeshBasicMaterial({ color: src?.color ? (src.color as never) : 0xffffff, map: src?.map ?? null, transparent: Boolean(src?.transparent), opacity: typeof src?.opacity === "number" ? src.opacity : 1, side: typeof src?.side === "number" ? src.side : undefined, alphaTest: typeof src?.alphaTest === "number" ? src.alphaTest : 0, vertexColors: Boolean(src?.vertexColors) });
  if (src?.name) m.name = `${src.name}_unlit`;
  return m;
}
function buildWireframeMaterial(material: Material | null): MeshBasicMaterial {
  const src = material as (Material & { name?: string }) | null;
  const m = new MeshBasicMaterial({ color: 0xb6b6b6, wireframe: true, side: FrontSide, transparent: false, opacity: 1 });
  if (src?.name) m.name = `${src.name}_wire`;
  return m;
}

export class Viewer3DElement extends HTMLElement {
  static get observedAttributes(): string[] { return ["src", "src-file-type", "ui", "toolbar-side", "toolbar-vertical", "render-mode", "auto-rotate", "view-helper", "background-mode", "background-blur", "env", "env-src", "env-options", "env-strength", "env-ambient", "env-rotation"]; }

  private readonly rootEl: HTMLElement;
  private readonly canvasWrap: HTMLElement;
  private readonly statusEl: HTMLElement;
  private readonly toolbarEl: HTMLElement;
  private readonly homeBtn: HTMLButtonElement;
  private readonly flipBtn: HTMLButtonElement;
  private readonly centerBtn: HTMLButtonElement;
  private readonly envBtn: HTMLButtonElement;
  private readonly bgBtn: HTMLButtonElement;
  private readonly animationBtn: HTMLButtonElement;
  private readonly outlinerBtn: HTMLButtonElement;
  private readonly infoBtn: HTMLButtonElement;
  private readonly envPanelEl: HTMLElement;
  private readonly envCloseBtn: HTMLButtonElement;
  private readonly animationPanelEl: HTMLElement;
  private readonly animationCloseBtn: HTMLButtonElement;
  private readonly animationStopBtn: HTMLButtonElement;
  private readonly animationListEl: HTMLElement;
  private readonly outlinerPanelEl: HTMLElement;
  private readonly outlinerCloseBtn: HTMLButtonElement;
  private readonly outlinerTreeEl: HTMLElement;
  private readonly infoPanelEl: HTMLElement;
  private readonly infoCloseBtn: HTMLButtonElement;
  private readonly envGridEl: HTMLElement;
  private readonly envStrengthRangeEl: HTMLInputElement;
  private readonly envStrengthNumberEl: HTMLInputElement;
  private readonly envAmbientRangeEl: HTMLInputElement;
  private readonly envAmbientNumberEl: HTMLInputElement;
  private readonly envRotationRangeEl: HTMLInputElement;
  private readonly envRotationNumberEl: HTMLInputElement;
  private readonly envAutoRotateEl: HTMLInputElement;
  private readonly envResetBtn: HTMLButtonElement;
  private readonly modeGroupEl: HTMLElement;
  private readonly animationGroupEl: HTMLElement;
  private readonly outlinerGroupEl: HTMLElement;
  private readonly splatFlipGroupEl: HTMLElement;
  private readonly splatCenterGroupEl: HTMLElement;
  private readonly modeTriggerBtn: HTMLButtonElement;
  private readonly modeMenuEl: HTMLElement;
  private readonly modeItems: HTMLButtonElement[];
  private readonly infoTrianglesEl: HTMLElement;
  private readonly infoVerticesEl: HTMLElement;
  private readonly infoTexturesEl: HTMLElement;
  private readonly infoTextureListEl: HTMLElement;
  private readonly raycaster = new Raycaster();
  private readonly outlinerBounds = new Box3();
  private readonly outlinerCenter = new Vector3();
  private readonly pointerNdc = new Vector2();
  private sceneBundle: SceneBundle | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private modelRoot: Object3D | null = null;
  private currentAssetKind: AssetKind = "mesh";
  private currentAssetCapabilities: ViewerAssetCapabilities = MESH_CAPABILITIES;
  private currentAssetDispose: (() => void) | null = null;
  private loadToken = 0;
  private envLoadToken = 0;
  private currentEnvironmentTexture: Texture | null = null;
  private modelStats: ModelStats = { triangles: 0, vertices: 0, textures: [] };
  private initialEnvDefaults:
    | null
    | { env: string; envSrc: string; envStrength: number; envAmbient: number; envRotation: number; autoRotate: boolean } = null;
  private readonly normalMaterial = new MeshNormalMaterial();
  private readonly originalMeshMaterials = new Map<string, Material | Material[]>();
  private readonly unlitMeshMaterials = new Map<string, Material | Material[]>();
  private readonly wireframeMeshMaterials = new Map<string, Material | Material[]>();
  private readonly homeView = { position: null as null | { x: number; y: number; z: number }, target: null as null | { x: number; y: number; z: number }, minDistance: 0.02, maxDistance: 8 };
  private homeAnimRaf = 0;
  private homeAnimStart = 0;
  private homeAnimDurationMs = 800;
  private lastTouchTapMs = 0;
  private lastTouchTapClientX = 0;
  private lastTouchTapClientY = 0;
  private lastTouchDownClientX = 0;
  private lastTouchDownClientY = 0;
  private readonly outlinerExpanded = new Set<string>();
  private outlinerSelectedUuid = "";
  private animationMixer: AnimationMixer | null = null;
  private animationClips: AnimationClip[] = [];
  private currentAnimationAction: AnimationAction | null = null;
  private activeAnimationIndex = -1;
  private splatCenterToggleToOrigin = false;
  private homeAnimFrom:
    | null
    | {
        camera: { x: number; y: number; z: number };
        target: { x: number; y: number; z: number };
        minDistance: number;
        maxDistance: number;
      } = null;

  constructor() {
    super();
    const shadow = this.attachShadow({ mode: "open" });
    shadow.appendChild(TEMPLATE.content.cloneNode(true));
    this.rootEl = shadow.querySelector(".root") as HTMLElement;
    this.canvasWrap = shadow.querySelector(".canvas-wrap") as HTMLElement;
    this.statusEl = shadow.querySelector(".status") as HTMLElement;
    this.toolbarEl = shadow.querySelector(".toolbar") as HTMLElement;
    this.homeBtn = shadow.querySelector(".home-btn") as HTMLButtonElement;
    this.flipBtn = shadow.querySelector(".flip-btn") as HTMLButtonElement;
    this.centerBtn = shadow.querySelector(".center-btn") as HTMLButtonElement;
    this.envBtn = shadow.querySelector(".env-btn") as HTMLButtonElement;
    this.bgBtn = shadow.querySelector(".bg-btn") as HTMLButtonElement;
    this.animationBtn = shadow.querySelector(".animation-btn") as HTMLButtonElement;
    this.outlinerBtn = shadow.querySelector(".outliner-btn") as HTMLButtonElement;
    this.infoBtn = shadow.querySelector(".info-btn") as HTMLButtonElement;
    this.envPanelEl = shadow.querySelector(".env-panel") as HTMLElement;
    this.envCloseBtn = shadow.querySelector(".env-close") as HTMLButtonElement;
    this.animationPanelEl = shadow.querySelector(".animation-panel") as HTMLElement;
    this.animationCloseBtn = shadow.querySelector(".animation-close") as HTMLButtonElement;
    this.animationStopBtn = shadow.querySelector(".anim-stop") as HTMLButtonElement;
    this.animationListEl = shadow.querySelector(".anim-list") as HTMLElement;
    this.outlinerPanelEl = shadow.querySelector(".outliner-panel") as HTMLElement;
    this.outlinerCloseBtn = shadow.querySelector(".outliner-close") as HTMLButtonElement;
    this.outlinerTreeEl = shadow.querySelector(".outliner-tree") as HTMLElement;
    this.infoPanelEl = shadow.querySelector(".info-panel") as HTMLElement;
    this.infoCloseBtn = shadow.querySelector(".info-close") as HTMLButtonElement;
    this.envGridEl = shadow.querySelector(".env-grid") as HTMLElement;
    this.envStrengthRangeEl = shadow.querySelector(".env-strength-range") as HTMLInputElement;
    this.envStrengthNumberEl = shadow.querySelector(".env-strength-number") as HTMLInputElement;
    this.envAmbientRangeEl = shadow.querySelector(".env-ambient-range") as HTMLInputElement;
    this.envAmbientNumberEl = shadow.querySelector(".env-ambient-number") as HTMLInputElement;
    this.envRotationRangeEl = shadow.querySelector(".env-rotation-range") as HTMLInputElement;
    this.envRotationNumberEl = shadow.querySelector(".env-rotation-number") as HTMLInputElement;
    this.envAutoRotateEl = shadow.querySelector(".env-auto-rotate") as HTMLInputElement;
    this.envResetBtn = shadow.querySelector(".env-reset") as HTMLButtonElement;
    this.modeGroupEl = shadow.querySelector(".mode-group") as HTMLElement;
    this.animationGroupEl = shadow.querySelector(".animation-group") as HTMLElement;
    this.outlinerGroupEl = shadow.querySelector(".outliner-group") as HTMLElement;
    this.splatFlipGroupEl = this.flipBtn;
    this.splatCenterGroupEl = this.centerBtn;
    this.modeTriggerBtn = shadow.querySelector(".mode-trigger-btn") as HTMLButtonElement;
    this.modeMenuEl = shadow.querySelector(".mode-menu") as HTMLElement;
    this.modeItems = Array.from(shadow.querySelectorAll(".mode-item")) as HTMLButtonElement[];
    this.infoTrianglesEl = shadow.querySelector(".info-triangles") as HTMLElement;
    this.infoVerticesEl = shadow.querySelector(".info-vertices") as HTMLElement;
    this.infoTexturesEl = shadow.querySelector(".info-textures") as HTMLElement;
    this.infoTextureListEl = shadow.querySelector(".info-texture-list") as HTMLElement;

    this.homeBtn.addEventListener("click", () => this.resetCamera());
    this.flipBtn.addEventListener("click", () => this.flipSplat());
    this.centerBtn.addEventListener("click", () => this.centerSplatBounds());
    this.envBtn.addEventListener("click", () => this.setEnvPanelOpen(!this.envPanelEl.classList.contains("open")));
    this.bgBtn.addEventListener("click", () => {
      this.backgroundMode = this.backgroundMode === "hdri" ? "gradient" : "hdri";
    });
    this.animationBtn.addEventListener("click", () => this.setAnimationPanelOpen(!this.animationPanelEl.classList.contains("open")));
    this.outlinerBtn.addEventListener("click", () => this.setOutlinerPanelOpen(!this.outlinerPanelEl.classList.contains("open")));
    this.infoBtn.addEventListener("click", () => this.setInfoPanelOpen(!this.infoPanelEl.classList.contains("open")));
    this.envCloseBtn.addEventListener("click", () => this.setEnvPanelOpen(false));
    this.animationCloseBtn.addEventListener("click", () => this.setAnimationPanelOpen(false));
    this.animationStopBtn.addEventListener("click", () => this.stopActiveAnimation());
    this.outlinerCloseBtn.addEventListener("click", () => this.setOutlinerPanelOpen(false));
    this.infoCloseBtn.addEventListener("click", () => this.setInfoPanelOpen(false));
    this.modeTriggerBtn.addEventListener("click", () => this.setModeMenuOpen(!this.modeMenuEl.classList.contains("open")));
    this.modeItems.forEach((b) => b.addEventListener("click", () => { this.renderMode = (b.dataset.mode as RenderMode) || "original"; this.setModeMenuOpen(false); }));
    this.envStrengthRangeEl.addEventListener("input", () => { this.envStrength = Number(this.envStrengthRangeEl.value); });
    this.envStrengthNumberEl.addEventListener("input", () => { this.envStrength = Number(this.envStrengthNumberEl.value); });
    this.envAmbientRangeEl.addEventListener("input", () => { this.envAmbient = Number(this.envAmbientRangeEl.value); });
    this.envAmbientNumberEl.addEventListener("input", () => { this.envAmbient = Number(this.envAmbientNumberEl.value); });
    this.envRotationRangeEl.addEventListener("input", () => { this.envRotation = Number(this.envRotationRangeEl.value); });
    this.envRotationNumberEl.addEventListener("input", () => { this.envRotation = Number(this.envRotationNumberEl.value); });
    this.envAutoRotateEl.addEventListener("change", () => { this.autoRotate = this.envAutoRotateEl.checked; });
    this.envResetBtn.addEventListener("click", () => this.resetEnvironmentControls());
    // Keep touch gestures inside panel controls from interfering with orbit gestures.
    this.envPanelEl.addEventListener("pointerdown", (e) => e.stopPropagation());
    this.envPanelEl.addEventListener("pointermove", (e) => e.stopPropagation());
    this.envPanelEl.addEventListener("touchstart", (e) => e.stopPropagation(), { passive: true });
    this.envPanelEl.addEventListener("touchmove", (e) => e.stopPropagation(), { passive: true });
    this.animationPanelEl.addEventListener("pointerdown", (e) => e.stopPropagation());
    this.animationPanelEl.addEventListener("pointermove", (e) => e.stopPropagation());
    this.animationPanelEl.addEventListener("touchstart", (e) => e.stopPropagation(), { passive: true });
    this.animationPanelEl.addEventListener("touchmove", (e) => e.stopPropagation(), { passive: true });
    this.outlinerPanelEl.addEventListener("pointerdown", (e) => e.stopPropagation());
    this.outlinerPanelEl.addEventListener("pointermove", (e) => e.stopPropagation());
    this.outlinerPanelEl.addEventListener("touchstart", (e) => e.stopPropagation(), { passive: true });
    this.outlinerPanelEl.addEventListener("touchmove", (e) => e.stopPropagation(), { passive: true });
    this.canvasWrap.addEventListener("dblclick", (e) => this.handleFocusPointer(e.clientX, e.clientY));
    this.canvasWrap.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "touch") return;
      this.lastTouchDownClientX = e.clientX;
      this.lastTouchDownClientY = e.clientY;
    });
    this.canvasWrap.addEventListener("pointerup", (e) => {
      if (e.pointerType !== "touch") return;
      this.handleTouchFocusTap(e.clientX, e.clientY);
    });
    shadow.addEventListener("pointerdown", (e) => {
      if (!(e.target instanceof Node)) return;
      if (e instanceof PointerEvent && this.sceneBundle?.handleViewHelperClick(e)) return;
      if (this.modeMenuEl.classList.contains("open") && !this.modeMenuEl.contains(e.target) && !this.modeTriggerBtn.contains(e.target)) this.setModeMenuOpen(false);
      if (this.envPanelEl.classList.contains("open") && !this.envPanelEl.contains(e.target) && !this.envBtn.contains(e.target)) this.setEnvPanelOpen(false);
      if (this.animationPanelEl.classList.contains("open") && !this.animationPanelEl.contains(e.target) && !this.animationBtn.contains(e.target)) this.setAnimationPanelOpen(false);
      if (this.outlinerPanelEl.classList.contains("open") && !this.outlinerPanelEl.contains(e.target) && !this.outlinerBtn.contains(e.target)) this.setOutlinerPanelOpen(false);
      if (this.infoPanelEl.classList.contains("open") && !this.infoPanelEl.contains(e.target) && !this.infoBtn.contains(e.target)) this.setInfoPanelOpen(false);
    });
  }

  get src(): string { return this.getAttribute("src") ?? ""; } set src(v: string) { v ? this.setAttribute("src", v) : this.removeAttribute("src"); }
  get srcFileType(): string { return this.getAttribute("src-file-type") ?? ""; } set srcFileType(v: string) { v ? this.setAttribute("src-file-type", v) : this.removeAttribute("src-file-type"); }
  get ui(): "minimal" | "full" { return this.getAttribute("ui") === "full" ? "full" : "minimal"; } set ui(v: "minimal" | "full") { this.setAttribute("ui", v === "full" ? "full" : "minimal"); }
  get toolbarSide(): "left" | "right" { return this.getAttribute("toolbar-side") === "right" ? "right" : "left"; } set toolbarSide(v: "left" | "right") { this.setAttribute("toolbar-side", v === "right" ? "right" : "left"); }
  get toolbarVertical(): "top" | "center" { return this.getAttribute("toolbar-vertical") === "center" ? "center" : "top"; } set toolbarVertical(v: "top" | "center") { this.setAttribute("toolbar-vertical", v === "center" ? "center" : "top"); }
  get renderMode(): RenderMode { const m = this.getAttribute("render-mode") as RenderMode | null; return RENDER_MODES.includes(m as RenderMode) ? (m as RenderMode) : "original"; } set renderMode(v: RenderMode) { this.setAttribute("render-mode", RENDER_MODES.includes(v) ? v : "original"); }
  get autoRotate(): boolean { return !this.hasAttribute("auto-rotate") || this.getAttribute("auto-rotate") !== "false"; } set autoRotate(v: boolean) { this.setAttribute("auto-rotate", v ? "true" : "false"); }
  get viewHelper(): boolean { return !this.hasAttribute("view-helper") || this.getAttribute("view-helper") !== "false"; } set viewHelper(v: boolean) { this.setAttribute("view-helper", v ? "true" : "false"); }
  get backgroundMode(): "gradient" | "hdri" { return this.getAttribute("background-mode") === "hdri" ? "hdri" : "gradient"; } set backgroundMode(v: "gradient" | "hdri") { this.setAttribute("background-mode", v === "hdri" ? "hdri" : "gradient"); }
  get backgroundBlur(): number { return clamp(num(this.getAttribute("background-blur"), 0.35), 0, 1); } set backgroundBlur(v: number) { this.setAttribute("background-blur", String(clamp(v, 0, 1))); }
  get env(): string { return this.getAttribute("env") ?? ""; } set env(v: string) { v ? this.setAttribute("env", v) : this.removeAttribute("env"); }
  get envSrc(): string { return this.getAttribute("env-src") ?? ""; } set envSrc(v: string) { v ? this.setAttribute("env-src", v) : this.removeAttribute("env-src"); }
  get envStrength(): number { return clamp(num(this.getAttribute("env-strength"), 1), 0, 4); } set envStrength(v: number) { this.setAttribute("env-strength", String(clamp(v, 0, 4))); }
  get envAmbient(): number { return clamp(num(this.getAttribute("env-ambient"), 0), 0, 4); } set envAmbient(v: number) { this.setAttribute("env-ambient", String(clamp(v, 0, 4))); }
  get envRotation(): number { return clamp(num(this.getAttribute("env-rotation"), 0), -180, 180); } set envRotation(v: number) { this.setAttribute("env-rotation", String(clamp(v, -180, 180))); }

  public async captureThumbnail(options: ThumbnailOptions = {}): Promise<Blob> {
    const sourceCanvas = this.sceneBundle?.renderer.domElement;
    if (!sourceCanvas) {
      throw new Error("Viewer is not initialized.");
    }
    const width = clampInt(options.width ?? 512, 32, 4096);
    const height = clampInt(options.height ?? 512, 32, 4096);
    const type = options.type ?? "image/jpeg";
    const quality = clamp(options.quality ?? 0.9, 0, 1);

    const out = document.createElement("canvas");
    out.width = width;
    out.height = height;
    const ctx = out.getContext("2d");
    if (!ctx) {
      throw new Error("Failed to create 2D canvas context.");
    }
    ctx.drawImage(sourceCanvas, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) => out.toBlob(resolve, type, quality));
    if (!blob) {
      throw new Error("Failed to export thumbnail.");
    }
    return blob;
  }

  public captureThumbnailDataUrl(options: ThumbnailOptions = {}): string {
    const sourceCanvas = this.sceneBundle?.renderer.domElement;
    if (!sourceCanvas) {
      throw new Error("Viewer is not initialized.");
    }
    const width = clampInt(options.width ?? 512, 32, 4096);
    const height = clampInt(options.height ?? 512, 32, 4096);
    const type = options.type ?? "image/jpeg";
    const quality = clamp(options.quality ?? 0.9, 0, 1);

    const out = document.createElement("canvas");
    out.width = width;
    out.height = height;
    const ctx = out.getContext("2d");
    if (!ctx) {
      throw new Error("Failed to create 2D canvas context.");
    }
    ctx.drawImage(sourceCanvas, 0, 0, width, height);
    return out.toDataURL(type, quality);
  }

  connectedCallback(): void {
    if (!this.sceneBundle) this.sceneBundle = createScene(this.canvasWrap);
    this.sceneBundle.setFrameUpdate((deltaSeconds) => {
      this.animationMixer?.update(deltaSeconds);
    });
    this.resizeObserver = new ResizeObserver(() => this.sceneBundle?.updateSize());
    this.resizeObserver.observe(this.rootEl);
    this.sceneBundle.updateSize();
    this.sceneBundle.start();
    this.sceneBundle.setMovementSpeedScale(1);
    this.syncUi();
    this.syncToolbarSide();
    this.syncBackgroundUi();
    this.applyBackground();
    this.syncAutoRotate();
    this.syncViewHelper();
    this.syncEnvUi();
    this.applyEnvironmentAmbient();
    this.captureInitialEnvironmentDefaults();
    this.updateInfoUi();
    this.updateAnimationUi();
    this.rebuildOutlinerTree();
    this.applyRenderMode(this.renderMode);
    this.updateModeUi();
    void this.applyEnvironment();
    this.syncAssetUi();
    if (this.src) void this.loadFromSrc(this.src); else this.setStatus("idle", "Set src to load an asset");
  }
  disconnectedCallback(): void { this.cancelHomeAnimation(); this.resizeObserver?.disconnect(); this.resizeObserver = null; this.clearModel(); this.sceneBundle?.setFrameUpdate(null); this.sceneBundle?.dispose(); this.sceneBundle = null; this.currentEnvironmentTexture = null; }
  dispose(): void { this.disconnectedCallback(); }

  attributeChangedCallback(name: string, _old: string | null, value: string | null): void {
    if (!this.isConnected) return;
    if (name === "src" || name === "src-file-type") { if (!this.src) { this.clearModel(); this.setStatus("idle", "Set src to load an asset"); } else void this.loadFromSrc(this.src); return; }
    if (name === "ui") { this.syncUi(); return; }
    if (name === "toolbar-side" || name === "toolbar-vertical") { this.syncToolbarSide(); return; }
    if (name === "render-mode") { this.applyRenderMode(this.renderMode); this.updateModeUi(); return; }
    if (name === "auto-rotate") { this.syncAutoRotate(); this.syncEnvUi(); return; }
    if (name === "view-helper") { this.syncViewHelper(); return; }
    if (name === "background-mode") { this.syncBackgroundUi(); this.applyBackground(); return; }
    if (name === "background-blur") { this.applyBackground(); return; }
    if (name === "env" || name === "env-src" || name === "env-options") { this.syncEnvUi(); void this.applyEnvironment(); return; }
    if (name === "env-strength") { this.syncEnvUi(); this.applyEnvironmentIntensity(); return; }
    if (name === "env-ambient") { this.syncEnvUi(); this.applyEnvironmentAmbient(); return; }
    if (name === "env-rotation") { this.syncEnvUi(); this.applyEnvironmentRotation(); return; }
  }

  private setStatus(state: ViewerState, message: string, details = ""): void {
    this.statusEl.dataset.state = state;
    this.statusEl.textContent = message;
    if (!details) return;
    const info = document.createElement("small");
    info.textContent = details;
    this.statusEl.appendChild(info);
  }
  private syncUi(): void { const full = this.ui === "full"; this.toolbarEl.classList.toggle("show", full); this.syncAssetUi(); this.syncViewHelper(); if (!full) { this.setModeMenuOpen(false); this.setEnvPanelOpen(false); this.setAnimationPanelOpen(false); this.setOutlinerPanelOpen(false); this.setInfoPanelOpen(false); } }
  private syncAssetUi(): void {
    const caps = this.currentAssetCapabilities;
    const isSplat = this.currentAssetKind === "splat";
    this.splatFlipGroupEl.style.display = isSplat ? "" : "none";
    this.splatCenterGroupEl.style.display = isSplat ? "" : "none";
    this.centerBtn.classList.toggle("active", isSplat && this.splatCenterToggleToOrigin);
    this.modeGroupEl.style.display = caps.renderModes ? "" : "none";
    this.animationGroupEl.style.display = caps.animations ? "" : "none";
    this.outlinerGroupEl.style.display = caps.outliner ? "" : "none";
    this.sceneBundle?.setMouseLookEnabled(isSplat);
    if (!caps.renderModes) this.setModeMenuOpen(false);
    if (!caps.animations) this.setAnimationPanelOpen(false);
    if (!caps.outliner) this.setOutlinerPanelOpen(false);
  }
  private syncToolbarSide(): void {
    this.toolbarEl.classList.toggle("right", this.toolbarSide === "right");
    this.toolbarEl.classList.toggle("center", this.toolbarVertical === "center");
  }
  private syncAutoRotate(): void { this.sceneBundle?.setAutoRotate(this.autoRotate); }
  private syncViewHelper(): void { this.sceneBundle?.setViewHelperVisible(this.ui === "full" && this.viewHelper); }
  private syncBackgroundUi(): void { this.bgBtn.classList.toggle("active", this.backgroundMode === "hdri"); }
  private setInfoPanelOpen(open: boolean): void {
    this.infoPanelEl.classList.toggle("open", open);
    this.infoBtn.classList.toggle("active", open);
    this.infoBtn.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      this.setEnvPanelOpen(false);
      this.setAnimationPanelOpen(false);
      this.setOutlinerPanelOpen(false);
    }
  }
  private updateInfoUi(): void {
    this.infoTrianglesEl.textContent = formatInt(this.modelStats.triangles);
    this.infoVerticesEl.textContent = formatInt(this.modelStats.vertices);
    this.infoTexturesEl.textContent = formatInt(this.modelStats.textures.length);
    this.infoTextureListEl.innerHTML = "";
    if (!this.modelStats.textures.length) {
      const empty = document.createElement("div");
      empty.className = "info-empty";
      empty.textContent = "No textures";
      this.infoTextureListEl.appendChild(empty);
      return;
    }
    this.modelStats.textures.forEach((t) => {
      const row = document.createElement("div");
      row.className = "info-texture-item";
      const name = document.createElement("span");
      name.className = "info-texture-name";
      name.textContent = t.name;
      name.title = t.name;
      const size = document.createElement("span");
      size.className = "info-texture-size";
      size.textContent = t.size;
      row.append(name, size);
      this.infoTextureListEl.appendChild(row);
    });
  }
  private applyBackground(): void {
    if (!this.sceneBundle) return;
    const scene = this.sceneBundle.scene as Object3D & {
      background?: Texture | null;
      backgroundBlurriness?: number;
      backgroundRotation?: { set: (x: number, y: number, z: number) => void };
    };
    if (this.backgroundMode === "hdri" && this.currentEnvironmentTexture) {
      scene.background = this.currentEnvironmentTexture;
      if (typeof scene.backgroundBlurriness === "number") {
        scene.backgroundBlurriness = this.backgroundBlur;
      }
      return;
    }
    scene.background = createGradientBackgroundTexture(GRADIENT_CENTER_COLOR, GRADIENT_EDGE_COLOR);
    if (typeof scene.backgroundBlurriness === "number") {
      scene.backgroundBlurriness = 0;
    }
    scene.backgroundRotation?.set(0, 0, 0);
  }
  private setModeMenuOpen(open: boolean): void { this.modeMenuEl.classList.toggle("open", open); this.modeTriggerBtn.classList.toggle("active", open); this.modeTriggerBtn.setAttribute("aria-expanded", open ? "true" : "false"); }
  private setEnvPanelOpen(open: boolean): void {
    this.envPanelEl.classList.toggle("open", open);
    this.envBtn.classList.toggle("active", open);
    this.envBtn.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      this.setInfoPanelOpen(false);
      this.setAnimationPanelOpen(false);
      this.setOutlinerPanelOpen(false);
    }
  }
  private setAnimationPanelOpen(open: boolean): void {
    this.animationPanelEl.classList.toggle("open", open);
    this.animationBtn.classList.toggle("active", open);
    this.animationBtn.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      this.setEnvPanelOpen(false);
      this.setOutlinerPanelOpen(false);
      this.setInfoPanelOpen(false);
    }
  }
  private setOutlinerPanelOpen(open: boolean): void {
    this.outlinerPanelEl.classList.toggle("open", open);
    this.outlinerBtn.classList.toggle("active", open);
    this.outlinerBtn.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      this.setEnvPanelOpen(false);
      this.setAnimationPanelOpen(false);
      this.setInfoPanelOpen(false);
    }
  }

  private animationClipLabel(clip: AnimationClip, index: number): string {
    const trimmed = clip.name.trim();
    return trimmed || `Animation ${index + 1}`;
  }
  private updateAnimationUi(): void {
    this.animationListEl.innerHTML = "";
    if (!this.currentAssetCapabilities.animations) {
      const empty = document.createElement("div");
      empty.className = "anim-empty";
      empty.textContent = "Not available for this asset";
      this.animationStopBtn.style.display = "none";
      this.animationListEl.appendChild(empty);
      return;
    }
    this.animationStopBtn.style.display = this.animationClips.length ? "" : "none";
    if (!this.animationClips.length) {
      const empty = document.createElement("div");
      empty.className = "anim-empty";
      empty.textContent = "No animations";
      this.animationListEl.appendChild(empty);
      return;
    }
    this.animationClips.forEach((clip, index) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "anim-item";
      if (this.activeAnimationIndex === index) item.classList.add("active");
      item.textContent = this.animationClipLabel(clip, index);
      item.title = item.textContent;
      item.addEventListener("click", () => this.playAnimation(index));
      this.animationListEl.appendChild(item);
    });
  }
  private playAnimation(index: number): void {
    if (!this.animationMixer || index < 0 || index >= this.animationClips.length) return;
    const clip = this.animationClips[index];
    this.currentAnimationAction?.stop();
    this.currentAnimationAction = this.animationMixer.clipAction(clip);
    this.currentAnimationAction.reset();
    this.currentAnimationAction.setLoop(LoopRepeat, Infinity);
    this.currentAnimationAction.play();
    this.activeAnimationIndex = index;
    this.updateAnimationUi();
  }
  private stopActiveAnimation(): void {
    this.currentAnimationAction?.stop();
    this.currentAnimationAction = null;
    this.activeAnimationIndex = -1;
    this.updateAnimationUi();
  }

  private outlinerNodeLabel(node: Object3D): string {
    const name = node.name?.trim();
    if (name) return name;
    return node.type || "Object3D";
  }
  private rebuildOutlinerTree(): void {
    this.outlinerTreeEl.innerHTML = "";
    if (!this.currentAssetCapabilities.outliner) {
      const empty = document.createElement("div");
      empty.className = "outliner-empty";
      empty.textContent = "Not available for this asset";
      this.outlinerTreeEl.appendChild(empty);
      return;
    }
    if (!this.modelRoot) {
      const empty = document.createElement("div");
      empty.className = "outliner-empty";
      empty.textContent = "No model loaded";
      this.outlinerTreeEl.appendChild(empty);
      return;
    }
    const frag = document.createDocumentFragment();
    this.renderOutlinerNode(this.modelRoot, 0, frag, true);
    this.outlinerTreeEl.appendChild(frag);
  }
  private renderOutlinerNode(node: Object3D, depth: number, parent: DocumentFragment | HTMLElement, forceExpanded = false): void {
    const row = document.createElement("div");
    row.className = "outliner-row";
    row.style.paddingLeft = `${depth * 12}px`;

    const hasChildren = node.children.length > 0;
    let expanded = this.outlinerExpanded.has(node.uuid);
    if (forceExpanded) {
      expanded = true;
      this.outlinerExpanded.add(node.uuid);
    }

    if (hasChildren) {
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "outliner-toggle";
      toggle.textContent = expanded ? "-" : "+";
      toggle.setAttribute("aria-label", expanded ? "Collapse" : "Expand");
      toggle.addEventListener("click", (e) => {
        e.stopPropagation();
        if (this.outlinerExpanded.has(node.uuid)) this.outlinerExpanded.delete(node.uuid);
        else this.outlinerExpanded.add(node.uuid);
        this.rebuildOutlinerTree();
      });
      row.appendChild(toggle);
    } else {
      const spacer = document.createElement("span");
      spacer.className = "outliner-spacer";
      row.appendChild(spacer);
    }

    const label = document.createElement("button");
    label.type = "button";
    label.className = "outliner-label";
    if (this.outlinerSelectedUuid === node.uuid) label.classList.add("active");
    label.textContent = this.outlinerNodeLabel(node);
    label.title = label.textContent;
    label.addEventListener("click", () => {
      this.outlinerSelectedUuid = node.uuid;
      this.rebuildOutlinerTree();
    });
    row.appendChild(label);

    const actions = document.createElement("div");
    actions.className = "outliner-actions";

    const frameBtn = document.createElement("button");
    frameBtn.type = "button";
    frameBtn.className = "outliner-action";
    frameBtn.title = "Frame object";
    frameBtn.setAttribute("aria-label", "Frame object");
    frameBtn.innerHTML = ICON_FRAME;
    frameBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.outlinerSelectedUuid = node.uuid;
      this.frameNodeInView(node);
      this.rebuildOutlinerTree();
    });
    actions.appendChild(frameBtn);

    const visibilityBtn = document.createElement("button");
    visibilityBtn.type = "button";
    visibilityBtn.className = "outliner-action";
    const visible = node.visible;
    visibilityBtn.title = visible ? "Hide object" : "Show object";
    visibilityBtn.setAttribute("aria-label", visibilityBtn.title);
    visibilityBtn.innerHTML = visible ? ICON_EYE_ON : ICON_EYE_OFF;
    visibilityBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      node.visible = !node.visible;
      this.rebuildOutlinerTree();
    });
    actions.appendChild(visibilityBtn);

    row.appendChild(actions);

    parent.appendChild(row);

    if (!hasChildren || !expanded) return;
    node.children.forEach((child) => this.renderOutlinerNode(child, depth + 1, parent));
  }
  private frameNodeInView(node: Object3D): void {
    if (!this.sceneBundle) return;
    this.outlinerBounds.setFromObject(node);
    if (this.outlinerBounds.isEmpty()) return;
    fitCameraToObject(this.sceneBundle.camera, this.sceneBundle.controls, node);
  }
  private flipSplat(): void {
    if (this.currentAssetKind !== "splat" || !this.modelRoot) return;
    this.modelRoot.rotateX(Math.PI);
    this.modelRoot.updateMatrixWorld(true);
  }
  private moveCameraToPoint(worldPoint: Vector3): void {
    if (!this.sceneBundle) return;
    const { camera, controls } = this.sceneBundle;
    const forward = new Vector3();
    camera.getWorldDirection(forward);
    if (forward.lengthSq() < 1e-6) {
      forward.set(0, 0, -1);
    } else {
      forward.normalize();
    }
    const lookDistance = Math.max(camera.position.distanceTo(controls.target), 0.5);
    camera.position.copy(worldPoint);
    controls.target.copy(worldPoint).addScaledVector(forward, lookDistance);
    controls.update();
  }
  private centerSplatBounds(): void {
    if (this.currentAssetKind !== "splat" || !this.modelRoot || !this.sceneBundle) return;
    const splatRoot = this.modelRoot as Object3D & { getBoundingBox?: (centersOnly?: boolean) => Box3 };
    if (this.splatCenterToggleToOrigin) {
      this.splatCenterToggleToOrigin = false;
      this.centerBtn.classList.remove("active");
      this.moveCameraToPoint(new Vector3(0, 0, 0));
      return;
    }
    if (typeof splatRoot.getBoundingBox !== "function") return;
    let localBounds: Box3;
    try {
      localBounds = splatRoot.getBoundingBox(false);
    } catch {
      return;
    }
    if (localBounds.isEmpty()) return;
    splatRoot.updateWorldMatrix(true, false);
    localBounds.getCenter(this.outlinerCenter);
    this.outlinerCenter.applyMatrix4(splatRoot.matrixWorld);
    this.splatCenterToggleToOrigin = true;
    this.centerBtn.classList.add("active");
    this.moveCameraToPoint(this.outlinerCenter);
  }

  private selectedEnvOption(): EnvOption | null {
    const options = parseEnvOptions(this.getAttribute("env-options"));
    if (!options.length) return null;
    return options.find((o) => o.id === this.env) ?? options[0];
  }
  private envUrl(): string | null { return this.envSrc.trim() || this.selectedEnvOption()?.hdr || null; }
  private captureInitialEnvironmentDefaults(): void {
    if (this.initialEnvDefaults) return;
    this.initialEnvDefaults = {
      env: this.env,
      envSrc: this.envSrc,
      envStrength: this.envStrength,
      envAmbient: this.envAmbient,
      envRotation: this.envRotation,
      autoRotate: this.autoRotate
    };
  }
  private resetEnvironmentControls(): void {
    if (!this.initialEnvDefaults) return;
    this.env = this.initialEnvDefaults.env;
    this.envSrc = this.initialEnvDefaults.envSrc;
    this.envStrength = this.initialEnvDefaults.envStrength;
    this.envAmbient = this.initialEnvDefaults.envAmbient;
    this.envRotation = this.initialEnvDefaults.envRotation;
    this.autoRotate = this.initialEnvDefaults.autoRotate;
  }

  private syncEnvUi(): void {
    const options = parseEnvOptions(this.getAttribute("env-options"));
    this.envGridEl.innerHTML = "";
    if (!options.length) {
      const empty = document.createElement("div");
      empty.className = "env-empty";
      empty.textContent = "No environments";
      this.envGridEl.appendChild(empty);
    } else {
      const selected = this.selectedEnvOption()!;
      options.forEach((o) => {
        const item = document.createElement("button");
        item.type = "button";
        item.className = "env-tile" + (o.id === selected.id ? " active" : "");
        item.title = o.label;
        item.setAttribute("aria-pressed", o.id === selected.id ? "true" : "false");
        item.addEventListener("click", () => {
          this.env = o.id;
        });
        if (o.preview) {
          const img = document.createElement("img");
          img.src = o.preview;
          img.alt = o.label;
          item.appendChild(img);
        } else {
          const fallback = document.createElement("span");
          fallback.className = "env-tile-fallback";
          fallback.textContent = o.label;
          item.appendChild(fallback);
        }
        this.envGridEl.appendChild(item);
      });
      if (selected.id !== this.env) this.env = selected.id;
    }
    this.envStrengthRangeEl.value = String(this.envStrength);
    this.envStrengthNumberEl.value = String(this.envStrength);
    this.envAmbientRangeEl.value = String(this.envAmbient);
    this.envAmbientNumberEl.value = String(this.envAmbient);
    this.envRotationRangeEl.value = String(this.envRotation);
    this.envRotationNumberEl.value = String(this.envRotation);
    this.envAutoRotateEl.checked = this.autoRotate;
  }

  private applyEnvironmentIntensity(): void {
    const scene = this.sceneBundle?.scene as Object3D & { environmentIntensity?: number };
    if (scene && typeof scene.environmentIntensity === "number") {
      scene.environmentIntensity = this.envStrength;
    }
    if (!this.modelRoot) return;
    const strength = this.envStrength;
    this.modelRoot.traverse((n) => {
      const mesh = n as Object3D & { isMesh?: boolean; material?: Material | Material[] };
      if (!mesh.isMesh || !mesh.material) return;
      (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((mat) => {
        const m = mat as Material & { envMapIntensity?: number; needsUpdate?: boolean };
        if (typeof m.envMapIntensity === "number") { m.envMapIntensity = strength; m.needsUpdate = true; }
      });
    });
  }
  private applyEnvironmentAmbient(): void {
    this.sceneBundle?.setAmbientIntensity(this.envAmbient);
  }

  private applyEnvironmentRotation(): void {
    const scene = this.sceneBundle?.scene as Object3D & {
      environmentRotation?: { set: (x: number, y: number, z: number) => void };
      backgroundRotation?: { set: (x: number, y: number, z: number) => void };
    };
    scene?.environmentRotation?.set(0, MathUtils.degToRad(this.envRotation), 0);
    scene?.backgroundRotation?.set(0, MathUtils.degToRad(this.envRotation), 0);
  }

  private async applyEnvironment(): Promise<void> {
    if (!this.sceneBundle) return;
    const url = this.envUrl();
    const token = ++this.envLoadToken;
    const scene = this.sceneBundle.scene as Object3D & { environment?: Texture | null; environmentRotation?: { set: (x: number, y: number, z: number) => void } };
    if (!url) {
      scene.environment = null;
      this.currentEnvironmentTexture = null;
      this.applyEnvironmentAmbient();
      this.applyBackground();
      return;
    }
    try {
      const tex = await loadEnvironmentMap(this.sceneBundle.renderer, url);
      if (token !== this.envLoadToken || !this.sceneBundle) return;
      scene.environment = tex;
      this.currentEnvironmentTexture = tex;
      this.applyEnvironmentRotation();
      this.applyEnvironmentIntensity();
      this.applyEnvironmentAmbient();
      this.applyBackground();
    } catch (e) {
      this.setStatus("error", "Failed to load environment.", e instanceof Error ? e.message : "unknown error");
    }
  }

  private clearModel(): void {
    this.stopActiveAnimation();
    this.animationClips = [];
    this.updateAnimationUi();
    if (!this.modelRoot) return;
    this.sceneBundle?.scene.remove(this.modelRoot);
    if (this.animationMixer) {
      this.animationMixer.stopAllAction();
      this.animationMixer.uncacheRoot(this.modelRoot);
      this.animationMixer = null;
    }
    this.unlitMeshMaterials.forEach(disposeMaterialEntry);
    this.wireframeMeshMaterials.forEach(disposeMaterialEntry);
    this.unlitMeshMaterials.clear(); this.wireframeMeshMaterials.clear(); this.originalMeshMaterials.clear();
    if (this.currentAssetDispose) this.currentAssetDispose();
    else disposeObject3D(this.modelRoot);
    this.modelRoot = null;
    this.currentAssetKind = "mesh";
    this.currentAssetCapabilities = MESH_CAPABILITIES;
    this.currentAssetDispose = null;
    this.modelStats = { triangles: 0, vertices: 0, textures: [] };
    this.splatCenterToggleToOrigin = false;
    this.outlinerSelectedUuid = "";
    this.outlinerExpanded.clear();
    this.sceneBundle?.setMovementSpeedScale(1);
    this.syncAssetUi();
    this.rebuildOutlinerTree();
    this.updateInfoUi();
  }
  private cacheOriginalMaterials(root: Object3D): void { this.originalMeshMaterials.clear(); root.traverse((n) => { const mesh = n as Object3D & { isMesh?: boolean; material?: Material | Material[]; uuid: string }; if (mesh.isMesh && mesh.material) this.originalMeshMaterials.set(mesh.uuid, mesh.material); }); }
  private restoreOriginalMaterials(root: Object3D): void { root.traverse((n) => { const mesh = n as Object3D & { isMesh?: boolean; material?: Material | Material[]; uuid: string }; if (!mesh.isMesh) return; const m = this.originalMeshMaterials.get(mesh.uuid); if (m) mesh.material = m; }); }
  private setWireframe(root: Object3D, enabled: boolean): void {
    if (enabled) {
      root.traverse((n) => { const mesh = n as Object3D & { isMesh?: boolean; uuid: string; material?: Material | Material[] }; if (!mesh.isMesh) return; let mats = this.wireframeMeshMaterials.get(mesh.uuid); if (!mats) { const original = this.originalMeshMaterials.get(mesh.uuid); if (!original) return; mats = Array.isArray(original) ? original.map(buildWireframeMaterial) : buildWireframeMaterial(original); this.wireframeMeshMaterials.set(mesh.uuid, mats); } mesh.material = mats; });
      return;
    }
    root.traverse((n) => { const mesh = n as Object3D & { isMesh?: boolean; material?: Material | Material[] }; if (!mesh.isMesh || !mesh.material) return; (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((m) => { const t = m as Material & { wireframe?: boolean; needsUpdate?: boolean }; if (typeof t.wireframe === "boolean") { t.wireframe = false; t.needsUpdate = true; } }); });
  }
  private getUnlit(node: Object3D & { uuid: string }): Material | Material[] | null {
    if (this.unlitMeshMaterials.has(node.uuid)) return this.unlitMeshMaterials.get(node.uuid)!;
    const original = this.originalMeshMaterials.get(node.uuid); if (!original) return null;
    const mats = Array.isArray(original) ? original.map(buildUnlitMaterial) : buildUnlitMaterial(original);
    this.unlitMeshMaterials.set(node.uuid, mats); return mats;
  }
  private applyRenderMode(mode: RenderMode): void {
    if (!this.currentAssetCapabilities.renderModes) return;
    if (!this.modelRoot) return;
    this.restoreOriginalMaterials(this.modelRoot); this.setWireframe(this.modelRoot, false);
    if (mode === "normals") this.modelRoot.traverse((n) => { const mesh = n as Object3D & { isMesh?: boolean; material?: Material | Material[] }; if (mesh.isMesh) mesh.material = this.normalMaterial; });
    else if (mode === "unlit") this.modelRoot.traverse((n) => { const mesh = n as Object3D & { isMesh?: boolean; uuid: string; material?: Material | Material[] }; if (!mesh.isMesh) return; const m = this.getUnlit(mesh); if (m) mesh.material = m; });
    else if (mode === "wireframe") this.setWireframe(this.modelRoot, true);
  }
  private updateModeUi(): void { const mode = this.renderMode; this.modeItems.forEach((b) => { const active = this.currentAssetCapabilities.renderModes && b.dataset.mode === mode; b.classList.toggle("active", active); b.setAttribute("aria-pressed", active ? "true" : "false"); }); this.modeTriggerBtn.classList.toggle("active", this.currentAssetCapabilities.renderModes && mode !== "original"); }
  private captureHome(): void { if (!this.sceneBundle) return; const { camera, controls } = this.sceneBundle; this.homeView.position = { x: camera.position.x, y: camera.position.y, z: camera.position.z }; this.homeView.target = { x: controls.target.x, y: controls.target.y, z: controls.target.z }; this.homeView.minDistance = controls.minDistance; this.homeView.maxDistance = controls.maxDistance; }
  private animateCameraTo(
    toCamera: { x: number; y: number; z: number },
    toTarget: { x: number; y: number; z: number },
    toMinDistance: number,
    toMaxDistance: number
  ): void {
    if (!this.sceneBundle) return;
    this.cancelHomeAnimation();
    const { camera, controls } = this.sceneBundle;
    this.homeAnimFrom = {
      camera: { x: camera.position.x, y: camera.position.y, z: camera.position.z },
      target: { x: controls.target.x, y: controls.target.y, z: controls.target.z },
      minDistance: controls.minDistance,
      maxDistance: controls.maxDistance
    };
    this.homeAnimStart = performance.now();

    const tick = (now: number): void => {
      if (!this.sceneBundle || !this.homeAnimFrom) {
        this.cancelHomeAnimation();
        return;
      }
      const raw = (now - this.homeAnimStart) / this.homeAnimDurationMs;
      const t = Math.min(1, Math.max(0, raw));
      const k = this.easeInOutCubic(t);
      const from = this.homeAnimFrom;

      camera.position.set(
        from.camera.x + (toCamera.x - from.camera.x) * k,
        from.camera.y + (toCamera.y - from.camera.y) * k,
        from.camera.z + (toCamera.z - from.camera.z) * k
      );
      controls.target.set(
        from.target.x + (toTarget.x - from.target.x) * k,
        from.target.y + (toTarget.y - from.target.y) * k,
        from.target.z + (toTarget.z - from.target.z) * k
      );
      controls.minDistance = from.minDistance + (toMinDistance - from.minDistance) * k;
      controls.maxDistance = from.maxDistance + (toMaxDistance - from.maxDistance) * k;
      controls.update();

      if (t < 1) {
        this.homeAnimRaf = requestAnimationFrame(tick);
      } else {
        this.cancelHomeAnimation();
      }
    };
    this.homeAnimRaf = requestAnimationFrame(tick);
  }
  private focusAtPoint(worldPoint: Vector3): void {
    if (!this.sceneBundle) return;
    const { camera, controls } = this.sceneBundle;
    const delta = worldPoint.clone().sub(controls.target);
    const toCam = camera.position.clone().add(delta);
    this.animateCameraTo(
      { x: toCam.x, y: toCam.y, z: toCam.z },
      { x: worldPoint.x, y: worldPoint.y, z: worldPoint.z },
      controls.minDistance,
      controls.maxDistance
    );
  }
  private handleFocusPointer(clientX: number, clientY: number): void {
    if (!this.sceneBundle || !this.modelRoot) return;
    const rect = this.canvasWrap.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    if (this.pointerNdc.x < -1 || this.pointerNdc.x > 1 || this.pointerNdc.y < -1 || this.pointerNdc.y > 1) return;

    this.raycaster.setFromCamera(this.pointerNdc, this.sceneBundle.camera);
    const hit = this.raycaster.intersectObject(this.modelRoot, true)[0];
    if (!hit) return;
    this.focusAtPoint(hit.point);
  }
  private handleTouchFocusTap(clientX: number, clientY: number): void {
    const now = performance.now();
    const moveDist = Math.hypot(clientX - this.lastTouchDownClientX, clientY - this.lastTouchDownClientY);
    if (moveDist > 12) {
      this.lastTouchTapMs = 0;
      return;
    }

    const elapsed = now - this.lastTouchTapMs;
    const tapDist = Math.hypot(clientX - this.lastTouchTapClientX, clientY - this.lastTouchTapClientY);
    if (this.lastTouchTapMs > 0 && elapsed <= 320 && tapDist <= 26) {
      this.lastTouchTapMs = 0;
      this.handleFocusPointer(clientX, clientY);
      return;
    }
    this.lastTouchTapMs = now;
    this.lastTouchTapClientX = clientX;
    this.lastTouchTapClientY = clientY;
  }
  private cancelHomeAnimation(): void {
    if (this.homeAnimRaf !== 0) {
      cancelAnimationFrame(this.homeAnimRaf);
      this.homeAnimRaf = 0;
    }
    this.homeAnimFrom = null;
    this.homeAnimStart = 0;
  }
  private easeInOutCubic(t: number): number {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  private resetCamera(): void {
    if (!this.sceneBundle || !this.homeView.position || !this.homeView.target) return;
    this.animateCameraTo(this.homeView.position, this.homeView.target, this.homeView.minDistance, this.homeView.maxDistance);
  }

  private async loadFromSrc(src: string): Promise<void> {
    if (!this.sceneBundle) return;
    const token = ++this.loadToken;
    this.setStatus("loading", "Loading asset...");
    this.clearModel();
    try {
      const loaded = await loadModel(src, this.srcFileType || null);
      if (token !== this.loadToken) {
        if (loaded.dispose) loaded.dispose();
        else disposeObject3D(loaded.root);
        return;
      }
      this.modelRoot = loaded.root;
      this.currentAssetKind = loaded.kind;
      this.currentAssetCapabilities = loaded.capabilities;
      this.currentAssetDispose = loaded.dispose ?? null;
      this.animationMixer = loaded.capabilities.animations ? new AnimationMixer(loaded.root) : null;
      this.animationClips = loaded.animations;
      this.stopActiveAnimation();
      this.updateAnimationUi();
      this.syncAssetUi();
      this.sceneBundle.scene.add(loaded.root);
      if (loaded.capabilities.renderModes || loaded.capabilities.textureInfo || loaded.capabilities.outliner) {
        this.cacheOriginalMaterials(loaded.root);
      }
      this.modelStats = loaded.kind === "mesh" ? collectModelStats(loaded.root) : { triangles: 0, vertices: 0, textures: [] };
      this.outlinerSelectedUuid = loaded.capabilities.outliner ? loaded.root.uuid : "";
      this.outlinerExpanded.clear();
      if (loaded.capabilities.outliner) this.outlinerExpanded.add(loaded.root.uuid);
      this.rebuildOutlinerTree();
      this.updateInfoUi();
      this.sceneBundle.updateSize();
      this.sceneBundle.setMovementSpeedScale(getObjectMovementSpeedScale(loaded.root));
      fitCameraToObject(this.sceneBundle.camera, this.sceneBundle.controls, loaded.root);
      this.captureHome();
      this.applyRenderMode(this.renderMode);
      this.updateModeUi();
      this.applyEnvironmentIntensity();
      this.setStatus("ready", "");
    } catch (e) {
      if (token !== this.loadToken) return;
      this.setStatus("error", "Failed to load asset.", e instanceof Error ? e.message : "unknown error");
    }
  }
}
