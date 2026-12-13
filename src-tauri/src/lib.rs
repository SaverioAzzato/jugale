#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        // Opens external links from character data in the system browser. All platforms.
        .plugin(tauri_plugin_opener::init());

    // Keep only user-selected desktop filesystem grants across restarts. The fs plugin must
    // be initialized first so persisted-scope can restore and observe its runtime grants.
    #[cfg(desktop)]
    let builder = builder.plugin(tauri_plugin_persisted_scope::init());

    // Android has no real file paths — only SAF content:// URIs, which the stock fs/dialog
    // plugins can't write back to or persist. This plugin adds SAF read/write with persistable
    // permissions; the JS side (src/storage/androidProvider.ts) drives it. Android-only.
    #[cfg(target_os = "android")]
    let builder = builder.plugin(tauri_plugin_android_fs::init());

    // Downloads a release APK into private app cache, verifies it, then hands the local file to
    // Android's package installer. This deliberately bypasses browsers and DownloadManager.
    #[cfg(target_os = "android")]
    let builder = builder.plugin(tauri_plugin_android_updater::init());

    // Shares compiled prompts and short-lived cache copies through Android's generic chooser.
    // The plugin exposes only its cache FileProvider; character folders are never shared directly.
    #[cfg(target_os = "android")]
    let builder = builder.plugin(tauri_plugin_android_share::init());

    // The Android update check calls the GitHub API through this HTTP plugin (from Rust) instead
    // of the webview's `fetch`, which is unreliable there. Desktop uses the native updater below,
    // so this is Android-only. See src/update/useUpdate.ts.
    #[cfg(target_os = "android")]
    let builder = builder.plugin(tauri_plugin_http::init());

    // Self-update from GitHub Releases (signed `latest.json`). Desktop only — Tauri's updater
    // doesn't support mobile, so Android uses an in-app "new version" check instead (see
    // src/update/). `process` provides relaunch after an update installs.
    #[cfg(desktop)]
    let builder = builder
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init());

    builder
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
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
