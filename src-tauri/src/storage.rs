use std::fs;
use std::path::PathBuf;
use tauri::Manager;

use crate::models::AppData;

fn data_file_path(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Gagal akses app_data_dir: {e}"))?;
    Ok(dir.join("mygolas_data.json"))
}

pub fn load_data(app: &tauri::AppHandle) -> Result<AppData, String> {
    let path = data_file_path(app)?;
    if !path.exists() {
        return Ok(AppData::default_seeded());
    }
    let content = fs::read_to_string(&path).map_err(|e| format!("Gagal baca data: {e}"))?;
    let mut parsed: AppData =
        serde_json::from_str(&content).map_err(|e| format!("Data JSON korup: {e}"))?;
    if parsed.categories.is_empty() {
        parsed.categories = AppData::default_seeded().categories;
    }
    Ok(parsed)
}

pub fn save_data(app: &tauri::AppHandle, data: &AppData) -> Result<(), String> {
    let path = data_file_path(app)?;
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("Gagal buat direktori data: {e}"))?;
    }
    let json = serde_json::to_string_pretty(data).map_err(|e| format!("Gagal serialize: {e}"))?;
    fs::write(&path, json).map_err(|e| format!("Gagal simpan data: {e}"))?;
    Ok(())
}
