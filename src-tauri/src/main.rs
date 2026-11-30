#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod user_data;

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            user_data::read_user_data,
            user_data::open_config_file,
            user_data::write_user_data
        ])
        .run(tauri::generate_context!())
        .expect("failed to run StudyTool");
}
