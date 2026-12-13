#![cfg(desktop)]

use std::{fs, path::Path};
use tauri::{ipc, test, webview::InvokeRequest, WebviewWindowBuilder};
use tauri_plugin_fs::FsExt;

#[test]
fn desktop_reads_only_from_picker_grants() {
    let workspace = tempfile::tempdir().unwrap();
    let selected_dir = workspace.path().canonicalize().unwrap().join("selected");
    fs::create_dir(&selected_dir).unwrap();
    let character = selected_dir.join("character.json");
    let unrelated = selected_dir.with_file_name("unrelated.json");
    fs::write(&character, "{}\n").unwrap();
    fs::write(&unrelated, "{}\n").unwrap();

    let app = test::mock_builder()
        .plugin(tauri_plugin_fs::init())
        .build(tauri::generate_context!())
        .unwrap();
    let window = WebviewWindowBuilder::new(&app, "main", Default::default())
        .build()
        .unwrap();
    let local_origin = if cfg!(windows) {
        "http://tauri.localhost"
    } else {
        "tauri://localhost"
    };
    let read = |path: &Path| {
        test::get_ipc_response(
            &window,
            InvokeRequest {
                cmd: "plugin:fs|read_text_file".into(),
                callback: ipc::CallbackFn(0),
                error: ipc::CallbackFn(1),
                url: local_origin.parse().unwrap(),
                body: ipc::InvokeBody::Json(serde_json::json!({ "path": path })),
                headers: Default::default(),
                invoke_key: test::INVOKE_KEY.to_string(),
            },
        )
    };

    assert!(read(&character).is_err());
    // Apply the same recursive runtime grant as the desktop folder picker.
    app.fs_scope().allow_directory(&selected_dir, true).unwrap();
    assert_eq!(read(&character).unwrap().deserialize::<Vec<u8>>().unwrap(), b"{}\n");
    let denied = read(&unrelated).unwrap_err();
    assert!(denied.as_str().unwrap_or_default().starts_with("forbidden path:"));
}
