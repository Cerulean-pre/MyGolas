mod analytics;
mod models;
mod storage;

use models::{AppData, MonthlyBudgetSummary, Transaction};

#[tauri::command]
fn load_app_data(app: tauri::AppHandle) -> Result<AppData, String> {
    storage::load_data(&app)
}

#[tauri::command]
fn save_app_data(app: tauri::AppHandle, data: AppData) -> Result<(), String> {
    storage::save_data(&app, &data)
}

#[tauri::command]
fn get_monthly_summary(
    transactions: Vec<Transaction>,
    target_month: String,
) -> MonthlyBudgetSummary {
    analytics::compute_monthly_summary(&transactions, &target_month)
}

#[tauri::command]
fn mark_goal_completed(app: tauri::AppHandle, goal_id: String, now_ms: i64) -> Result<AppData, String> {
    let mut data = storage::load_data(&app)?;
    let goal = data
        .goals
        .iter_mut()
        .find(|g| g.id == goal_id)
        .ok_or_else(|| "Goal tidak ditemukan.".to_string())?;
    analytics::try_complete_goal(goal, now_ms)?;
    data.updated_at = now_ms;
    storage::save_data(&app, &data)?;
    Ok(data)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            load_app_data,
            save_app_data,
            get_monthly_summary,
            mark_goal_completed
        ])
        .run(tauri::generate_context!())
        .expect("error while building tauri application");
}
