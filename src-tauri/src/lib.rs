mod api;
mod workday;

use api::LocalApi;
use std::{sync::Arc, time::Duration};
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, PhysicalPosition, State};
use tauri_plugin_notification::NotificationExt;
use workday::{Action, Day, Notice, Posture, Workday};

#[tauri::command]
async fn workday(
    app: AppHandle,
    api: State<'_, LocalApi>,
    action: Option<Action>,
) -> Result<Day, String> {
    let day = api.request(action).await?;
    update_tray(&app, &day);
    Ok(day)
}

#[tauri::command]
async fn open_notification_settings(app: AppHandle) -> Result<(), String> {
    let page = format!(
        "x-apple.systempreferences:com.apple.Notifications-Settings.extension?id={}",
        app.config().identifier
    );
    let result = tokio::process::Command::new("/usr/bin/open")
        .arg(page)
        .status()
        .await
        .map_err(|err| err.to_string())?;
    if result.success() {
        Ok(())
    } else {
        Err("Kunne ikke åbne Notifikationer i macOS.".into())
    }
}

fn update_tray(app: &AppHandle, day: &Day) {
    if let Some(tray) = app.tray_by_id("roo") {
        let title = match (
            day.enabled && day.break_ends_at.is_none(),
            day.next_break.notified,
            day.next_posture.notified,
        ) {
            (true, true, true) => "🍅 Pause og stillingsskift",
            (true, true, false) => "🍅 Mikropause",
            (true, false, true) => "🍅 Skift stilling",
            _ => "🍅",
        };
        let _ = tray.set_title(Some(title));
    }
}

fn show_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        #[cfg(target_os = "macos")]
        let _ = app.show();
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

fn install_tray(app: &tauri::App) -> tauri::Result<()> {
    let open = MenuItem::with_id(app, "open", "Vis Pomodoroo", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Afslut Pomodoroo", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&open, &quit])?;
    TrayIconBuilder::with_id("roo")
        .title("🍅")
        .tooltip("Pomodoroo")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id().as_ref() {
            "open" => show_window(app),
            "quit" => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                position,
                rect,
                ..
            } = event
            {
                let app = tray.app_handle();
                let Some(window) = app.get_webview_window("main") else {
                    return;
                };
                if window.is_visible().unwrap_or(false) && window.is_focused().unwrap_or(false) {
                    let _ = window.hide();
                    return;
                }
                if let (Ok(Some(monitor)), Ok(size)) = (
                    app.monitor_from_point(position.x, position.y),
                    window.outer_size(),
                ) {
                    let scale = monitor.scale_factor();
                    let origin = rect.position.to_physical::<i32>(scale);
                    let icon = rect.size.to_physical::<i32>(scale);
                    let area = monitor.work_area();
                    let left = area.position.x;
                    let right = (left + area.size.width as i32 - size.width as i32).max(left);
                    let x = (origin.x + (icon.width - size.width as i32) / 2).clamp(left, right);
                    let y = (origin.y + icon.height).max(area.position.y);
                    let _ = window.set_position(PhysicalPosition::new(x, y));
                }
                show_window(app);
            }
        })
        .build(app)?;
    Ok(())
}

fn announce(app: &AppHandle, notice: Notice, posture: Posture) {
    let (title, body) = match notice {
        Notice::Break => (
            "Roo tager en mikropause",
            "Har du fem minutter til at strække benene?",
        ),
        Notice::Posture if posture == Posture::Sitting => (
            "Op med bordet?",
            "Roo er klar til at arbejde stående sammen med dig.",
        ),
        Notice::Posture => ("Tid til at sidde lidt?", "Roo har fundet stolen frem."),
        Notice::Both => (
            "Lad os strække benene",
            "Tid til en mikropause og et skift af arbejdsstilling.",
        ),
    };
    if let Err(error) = app.notification().builder().title(title).body(body).show() {
        eprintln!("Pomodoroo kunne ikke vise påmindelsen: {error}");
    }
}

fn start_clock(app: AppHandle, workday: Arc<Workday>) {
    tauri::async_runtime::spawn(async move {
        let mut clock = tokio::time::interval(Duration::from_secs(2));
        clock.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Skip);
        loop {
            clock.tick().await;
            match workday.tick(workday::now()) {
                Ok(Some((day, notice))) => {
                    update_tray(&app, &day);
                    if let Some(notice) = notice {
                        announce(&app, notice, day.posture);
                    }
                    let _ = app.emit("workday-changed", &day);
                }
                Ok(None) => {}
                Err(error) => eprintln!("Pomodoroo kunne ikke opdatere pauseuret: {error}"),
            }
        }
    });
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            show_window(app)
        }))
        .plugin(tauri_plugin_notification::init())
        .invoke_handler(tauri::generate_handler![
            workday,
            open_notification_settings
        ])
        .setup(|app| {
            #[cfg(target_os = "macos")]
            app.set_activation_policy(tauri::ActivationPolicy::Accessory);
            let dir = app.path().app_data_dir()?;
            let day = Arc::new(Workday::open(dir.clone(), workday::now())?);
            let api = tauri::async_runtime::block_on(LocalApi::boot(day.clone(), &dir))?;
            app.manage(api);
            install_tray(app)?;
            let handle = app.handle().clone();
            app.notification()
                .on_action(move |_| show_window(&handle))?;
            start_clock(app.handle().clone(), day);
            Ok(())
        })
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.hide();
            }
        })
        .build(tauri::generate_context!())
        .expect("Pomodoroo kunne ikke starte")
        .run(|app, event| match event {
            tauri::RunEvent::Ready => show_window(app),
            #[cfg(target_os = "macos")]
            tauri::RunEvent::Reopen { .. } => show_window(app),
            _ => {}
        });
}
