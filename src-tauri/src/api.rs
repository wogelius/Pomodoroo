use crate::workday::{self, Action, Day, Workday};
use axum::body::{Body, to_bytes};
use axum::http::{Request, StatusCode};
use laravel::Application;
use laravel::config::Env;
use laravel::container::Inject;
use laravel::http::Json;
use std::{io, path::Path, sync::Arc};
use tower::ServiceExt;

pub struct LocalApi(axum::Router);

fn http_error(err: io::Error) -> laravel::Error {
    let status = match err.kind() {
        io::ErrorKind::InvalidInput => StatusCode::UNPROCESSABLE_ENTITY,
        _ => StatusCode::INTERNAL_SERVER_ERROR,
    };
    laravel::Error::new(status, err)
}

async fn show(workday: Inject<Workday>) -> laravel::Result<Json<Day>> {
    workday.snapshot().map(Json).map_err(http_error)
}

async fn update(
    workday: Inject<Workday>,
    axum::Json(action): axum::Json<Action>,
) -> laravel::Result<Json<Day>> {
    workday
        .apply(action, workday::now())
        .map(Json)
        .map_err(http_error)
}

impl LocalApi {
    pub async fn boot(
        workday: Arc<Workday>,
        dir: &Path,
    ) -> Result<Self, Box<dyn std::error::Error>> {
        let env = Env::from_iter([
            ("APP_NAME", "Pomodoroo"),
            (
                "APP_BASE_PATH",
                dir.to_str().ok_or("Ugyldig sti til appdata.")?,
            ),
            ("CACHE_STORE", "memory"),
            ("SESSION_DRIVER", "memory"),
            ("QUEUE_CONNECTION", "sync"),
            ("LOG_CHANNEL", "stderr"),
        ]);
        let app = Application::configure()
            .replace_env(env)
            .with_services(move |services| {
                services.instance_as(workday);
            })
            .with_routing(|routes, _| {
                routes.api(|route| {
                    route.get("/workday", show);
                    route.post("/workday", update);
                });
            })
            .try_create()?;
        app.boot()
            .await
            .map_err(|error| io::Error::other(format!("{error:?}")))?;
        Ok(Self(app.into_router()))
    }

    // Both routes run inside the application process. Tauri supplies the transport.
    pub async fn request(&self, action: Option<Action>) -> Result<Day, String> {
        let (method, body) = match action {
            Some(action) => (
                "POST",
                Body::from(serde_json::to_vec(&action).map_err(|e| e.to_string())?),
            ),
            None => ("GET", Body::empty()),
        };
        let request = Request::builder()
            .method(method)
            .uri("/api/workday")
            .header("Accept", "application/json")
            .header("Content-Type", "application/json")
            .body(body)
            .map_err(|e| e.to_string())?;
        let response = self
            .0
            .clone()
            .oneshot(request)
            .await
            .expect("Laravel router is infallible");
        let status = response.status();
        let bytes = to_bytes(response.into_body(), 64 * 1024)
            .await
            .map_err(|e| e.to_string())?;
        if !status.is_success() {
            let error: serde_json::Value = serde_json::from_slice(&bytes).unwrap_or_default();
            return Err(error["message"]
                .as_str()
                .unwrap_or("Arbejdsdagen kunne ikke opdateres.")
                .to_owned());
        }
        serde_json::from_slice(&bytes).map_err(|e| e.to_string())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::workday::{Intervals, Posture};

    #[test]
    fn desktop_commands_round_trip_through_laravel() {
        let dir = tempfile::tempdir().unwrap();
        let store = Arc::new(Workday::open(dir.path().into(), workday::now()).unwrap());
        tauri::async_runtime::block_on(async {
            let api = LocalApi::boot(store, dir.path()).await.unwrap();
            let original = api.request(None).await.unwrap();
            assert!(original.posture == Posture::Sitting);
            assert_eq!(original.intervals.sitting_minutes, 30);
            assert_eq!(original.intervals.standing_minutes, 15);
            assert_eq!(original.intervals.break_minutes, 30);
            let custom = Intervals {
                sitting_minutes: 35,
                standing_minutes: 12,
                ..original.intervals
            };
            api.request(Some(Action::SetIntervals { intervals: custom }))
                .await
                .unwrap();
            assert!(api.request(None).await.unwrap().intervals == custom);
            let standing = api
                .request(Some(Action::SetPosture {
                    posture: Posture::Standing,
                }))
                .await
                .unwrap();
            assert!(standing.posture == Posture::Standing);
            let on_break = api.request(Some(Action::StartBreak)).await.unwrap();
            assert_eq!(
                on_break.break_ends_at.unwrap() - on_break.break_started_at.unwrap(),
                300
            );
            assert!(
                api.request(Some(Action::SetIntervals {
                    intervals: Intervals {
                        standing_minutes: 0,
                        ..on_break.intervals
                    },
                }))
                .await
                .is_err()
            );
            assert_eq!(api.request(None).await.unwrap().revision, on_break.revision);
        });
    }
}
