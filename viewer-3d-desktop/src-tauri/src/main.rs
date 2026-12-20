#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use base64::engine::general_purpose::STANDARD;
use base64::Engine;
use tauri::Manager;

#[tauri::command]
fn read_file_base64(path: String) -> Result<String, String> {
  std::fs::read(path)
    .map(|bytes| STANDARD.encode(bytes))
    .map_err(|err| err.to_string())
}

#[tauri::command]
fn save_thumbnail_next_to_model(
  model_path: String,
  image_base64: String,
  extension: String,
) -> Result<String, String> {
  let ext = extension.to_lowercase();
  let allowed = ["png", "jpg", "jpeg", "webp"];
  if !allowed.contains(&ext.as_str()) {
    return Err("Unsupported image extension.".to_string());
  }

  let model = std::path::PathBuf::from(&model_path);
  let parent = model
    .parent()
    .ok_or_else(|| "Model path has no parent folder.".to_string())?;
  let stem = model
    .file_stem()
    .and_then(|s| s.to_str())
    .filter(|s| !s.is_empty())
    .ok_or_else(|| "Invalid model filename.".to_string())?;

  let bytes = STANDARD
    .decode(image_base64.as_bytes())
    .map_err(|e| e.to_string())?;

  let mut out_path = parent.join(format!("{stem}_thumb.{ext}"));
  let mut idx = 1_u32;
  while out_path.exists() {
    out_path = parent.join(format!("{stem}_thumb_{idx}.{ext}"));
    idx += 1;
  }

  std::fs::write(&out_path, bytes).map_err(|e| e.to_string())?;
  Ok(out_path.to_string_lossy().to_string())
}

fn is_supported_model_arg(arg: &str) -> bool {
  let lower = arg.to_lowercase();
  lower.ends_with(".glb")
    || lower.ends_with(".gltf")
    || lower.ends_with(".fbx")
    || lower.ends_with(".ply")
    || lower.ends_with(".spz")
    || lower.ends_with(".splat")
    || lower.ends_with(".ksplat")
    || lower.ends_with(".pcsogs")
    || lower.ends_with(".sog")
}

fn main() {
  let launch_file = std::env::args()
    .skip(1)
    .find(|arg| is_supported_model_arg(arg));

  tauri::Builder::default()
    .invoke_handler(tauri::generate_handler![read_file_base64, save_thumbnail_next_to_model])
    .setup(move |app| {
      if let Some(path) = launch_file.clone() {
        if let Some(window) = app.get_webview_window("main") {
          if let Ok(json_path) = serde_json::to_string(&path) {
            let script = format!(
              "window.__VIEWER3D_LAUNCH_FILE__ = {0}; window.dispatchEvent(new CustomEvent('viewer3d-open-file', {{ detail: {0} }}));",
              json_path
            );
            let _ = window.eval(&script);
          }
        }
      }
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
