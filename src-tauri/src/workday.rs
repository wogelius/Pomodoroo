use serde::{Deserialize, Serialize};
use std::fs;
use std::io;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::{SystemTime, UNIX_EPOCH};

const BREAK_SECONDS: i64 = 5 * 60;
const SNOOZE_SECONDS: i64 = 5 * 60;
const WAKE_GAP_SECONDS: i64 = 90;

pub fn now() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs() as i64
}

#[derive(Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Posture {
    Sitting,
    Standing,
}

#[derive(Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Intervals {
    pub break_minutes: u16,
    pub sitting_minutes: u16,
    pub standing_minutes: u16,
}

impl Default for Intervals {
    fn default() -> Self {
        Self {
            break_minutes: 30,
            sitting_minutes: 30,
            standing_minutes: 15,
        }
    }
}

impl Intervals {
    fn for_posture(self, posture: Posture) -> u16 {
        match posture {
            Posture::Sitting => self.sitting_minutes,
            Posture::Standing => self.standing_minutes,
        }
    }

    fn validate(self) -> io::Result<()> {
        if [
            self.break_minutes,
            self.sitting_minutes,
            self.standing_minutes,
        ]
        .iter()
        .all(|n| (1..=240).contains(n))
        {
            Ok(())
        } else {
            Err(io::Error::new(
                io::ErrorKind::InvalidInput,
                "Vælg et interval mellem 1 og 240 minutter.",
            ))
        }
    }
}

#[derive(Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct Reminder {
    pub at: i64,
    pub notified: bool,
}

impl Reminder {
    fn after(now: i64, minutes: u16) -> Self {
        Self {
            at: now + i64::from(minutes) * 60,
            notified: false,
        }
    }

    fn take_due(&mut self, now: i64, interval_minutes: u16) -> bool {
        let next_alert = if self.notified {
            self.at + i64::from(interval_minutes) * 60
        } else {
            self.at
        };
        if now < next_alert {
            return false;
        }
        self.at = now;
        self.notified = true;
        true
    }
}

#[derive(Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Day {
    pub revision: u64,
    pub posture: Posture,
    pub enabled: bool,
    pub intervals: Intervals,
    pub next_break: Reminder,
    pub next_posture: Reminder,
    pub break_started_at: Option<i64>,
    pub break_ends_at: Option<i64>,
}

#[derive(Deserialize, Serialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum Action {
    StartBreak,
    FinishBreak,
    SetPosture { posture: Posture },
    SetEnabled { enabled: bool },
    SetIntervals { intervals: Intervals },
    Snooze,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Notice {
    Break,
    Posture,
    Both,
}

impl Day {
    fn new(now: i64) -> Self {
        let intervals = Intervals::default();
        Self {
            revision: 0,
            posture: Posture::Sitting,
            enabled: true,
            intervals,
            next_break: Reminder::after(now, intervals.break_minutes),
            next_posture: Reminder::after(now, intervals.sitting_minutes),
            break_started_at: None,
            break_ends_at: None,
        }
    }

    fn from_saved(bytes: &[u8], now: i64) -> io::Result<(Self, bool)> {
        #[derive(Deserialize)]
        #[serde(rename_all = "camelCase")]
        struct LegacyIntervals {
            break_minutes: u16,
            posture_minutes: u16,
        }

        let mut saved: serde_json::Value = serde_json::from_slice(bytes)?;
        if saved["intervals"].get("postureMinutes").is_none() {
            return Ok((serde_json::from_value(saved)?, false));
        }

        // The first release stored a single interval for both postures.
        let old: LegacyIntervals = serde_json::from_value(saved["intervals"].take())?;
        let mut intervals = Intervals::default();
        if old.break_minutes != 25 {
            intervals.break_minutes = old.break_minutes;
        }
        if old.posture_minutes != 45 {
            intervals.sitting_minutes = old.posture_minutes;
            intervals.standing_minutes = old.posture_minutes;
        }
        saved["intervals"] = serde_json::to_value(intervals)?;
        let mut day: Self = serde_json::from_value(saved)?;
        day.break_started_at = day.break_ends_at.map(|end| end - 60);
        if day.break_started_at.is_some() || old.break_minutes != intervals.break_minutes {
            day.schedule_break(now);
        }
        if old.posture_minutes != intervals.for_posture(day.posture) {
            day.schedule_posture(now);
        }
        Ok((day, true))
    }

    fn schedule_break(&mut self, now: i64) {
        self.next_break = Reminder::after(
            self.break_started_at.unwrap_or(now),
            self.intervals.break_minutes,
        );
    }

    fn schedule_posture(&mut self, now: i64) {
        self.next_posture = Reminder::after(now, self.intervals.for_posture(self.posture));
    }

    fn finish_break(&mut self, now: i64) {
        if self.break_ends_at.take().is_some() {
            self.break_started_at = None;
            // A custom interval can be shorter than the break itself.
            if self.next_break.at <= now {
                self.schedule_break(now);
            }
        }
    }

    fn advance(&mut self, now: i64, woke: bool) {
        let clock_rewound = self.break_started_at.is_some_and(|start| start > now);
        if self.break_ends_at.is_some_and(|end| end <= now) || clock_rewound {
            self.finish_break(now);
        }
        if woke || clock_rewound {
            self.schedule_break(now);
            self.schedule_posture(now);
        }
    }

    fn apply(&mut self, action: Action, now: i64) -> io::Result<()> {
        match action {
            Action::StartBreak if self.break_ends_at.is_none() => {
                self.break_started_at = Some(now);
                self.break_ends_at = Some(now + BREAK_SECONDS);
                self.schedule_break(now);
            }
            Action::FinishBreak => self.finish_break(now),
            Action::SetPosture { posture } if self.posture != posture => {
                self.posture = posture;
                self.schedule_posture(now);
            }
            Action::SetEnabled { enabled } if self.enabled != enabled => {
                self.enabled = enabled;
                self.schedule_break(now);
                self.schedule_posture(now);
            }
            Action::SetIntervals { intervals } => {
                intervals.validate()?;
                let old = std::mem::replace(&mut self.intervals, intervals);
                if old.break_minutes != intervals.break_minutes {
                    self.schedule_break(now);
                }
                if old.for_posture(self.posture) != intervals.for_posture(self.posture) {
                    self.schedule_posture(now);
                }
            }
            Action::Snooze => {
                for reminder in [&mut self.next_break, &mut self.next_posture] {
                    if reminder.at <= now {
                        *reminder = Reminder {
                            at: now + SNOOZE_SECONDS,
                            notified: false,
                        };
                    }
                }
            }
            _ => {}
        }
        Ok(())
    }

    fn reminders(&mut self, now: i64) -> Option<Notice> {
        if !self.enabled || self.break_ends_at.is_some() {
            return None;
        }
        let due_break = self.next_break.take_due(now, self.intervals.break_minutes);
        let due_posture = self
            .next_posture
            .take_due(now, self.intervals.for_posture(self.posture));
        match (due_break, due_posture) {
            (true, true) => Some(Notice::Both),
            (true, false) => Some(Notice::Break),
            (false, true) => Some(Notice::Posture),
            _ => None,
        }
    }
}

struct Running {
    day: Day,
    last_seen: i64,
}

pub struct Workday {
    file: PathBuf,
    running: Mutex<Running>,
}

impl Workday {
    pub fn open(dir: PathBuf, now: i64) -> io::Result<Self> {
        fs::create_dir_all(&dir)?;
        let file = dir.join("workday.json");
        let (mut day, needs_save) = match fs::read(&file) {
            Ok(bytes) => Day::from_saved(&bytes, now)?,
            Err(err) if err.kind() == io::ErrorKind::NotFound => (Day::new(now), true),
            Err(err) => return Err(err),
        };
        day.intervals.validate()?;
        let original = day.clone();
        day.advance(now, false);
        if day.next_break.at <= now {
            day.schedule_break(now);
        }
        if day.next_posture.at <= now {
            day.schedule_posture(now);
        }
        if needs_save || day != original {
            day.revision += 1;
            Self::save(&file, &day)?;
        }
        Ok(Self {
            file,
            running: Mutex::new(Running {
                day,
                last_seen: now,
            }),
        })
    }

    pub fn snapshot(&self) -> io::Result<Day> {
        Ok(self
            .running
            .lock()
            .map_err(|_| io::Error::other("Pauseuret er optaget."))?
            .day
            .clone())
    }

    pub fn apply(&self, action: Action, now: i64) -> io::Result<Day> {
        self.update(now, |day| day.apply(action, now))
            .map(|(day, _, ())| day)
    }

    pub fn tick(&self, now: i64) -> io::Result<Option<(Day, Option<Notice>)>> {
        let (day, changed, notice) = self.update(now, |day| Ok(day.reminders(now)))?;
        Ok(changed.then_some((day, notice)))
    }

    fn update<T>(
        &self,
        now: i64,
        change: impl FnOnce(&mut Day) -> io::Result<T>,
    ) -> io::Result<(Day, bool, T)> {
        let mut running = self
            .running
            .lock()
            .map_err(|_| io::Error::other("Pauseuret er optaget."))?;
        let mut next = running.day.clone();
        let gap = now - running.last_seen;
        next.advance(now, !(0..=WAKE_GAP_SECONDS).contains(&gap));
        let result = change(&mut next)?;
        let changed = next != running.day;
        if changed {
            next.revision += 1;
            Self::save(&self.file, &next)?;
            running.day = next.clone();
        }
        running.last_seen = now;
        Ok((next, changed, result))
    }

    fn save(file: &Path, day: &Day) -> io::Result<()> {
        let pending = file.with_extension("tmp");
        fs::write(&pending, serde_json::to_vec(day).map_err(io::Error::other)?)?;
        fs::rename(pending, file)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::tempdir;

    #[test]
    fn simultaneous_reminders_are_sent_once_and_snooze_independently_of_posture() {
        let dir = tempdir().unwrap();
        let workday = Workday::open(dir.path().into(), 0).unwrap();
        let intervals = Intervals {
            break_minutes: 1,
            sitting_minutes: 1,
            standing_minutes: 2,
        };
        workday
            .apply(Action::SetIntervals { intervals }, 0)
            .unwrap();
        let (due, notice) = workday.tick(60).unwrap().unwrap();
        assert_eq!(notice, Some(Notice::Both));
        assert!(due.posture == Posture::Sitting);
        assert_eq!(due.break_ends_at, None);
        assert!(workday.tick(61).unwrap().is_none());
        let day = workday.apply(Action::Snooze, 62).unwrap();
        assert_eq!(day.next_break.at, 362);
        let day = workday
            .apply(
                Action::SetPosture {
                    posture: Posture::Standing,
                },
                63,
            )
            .unwrap();
        assert_eq!(day.next_posture.at, 183);
        assert_eq!(day.next_break.at, 362);
        assert!(workday.tick(123).unwrap().is_none());
        assert_eq!(workday.tick(183).unwrap().unwrap().1, Some(Notice::Posture));
        assert!(workday.tick(243).unwrap().is_none());
        assert_eq!(workday.tick(303).unwrap().unwrap().1, Some(Notice::Posture));
    }

    #[test]
    fn a_break_survives_a_restart_and_returns_to_the_same_posture() {
        let dir = tempdir().unwrap();
        let workday = Workday::open(dir.path().into(), 100).unwrap();
        workday
            .apply(
                Action::SetPosture {
                    posture: Posture::Standing,
                },
                105,
            )
            .unwrap();
        workday.apply(Action::StartBreak, 110).unwrap();
        let day = workday.apply(Action::StartBreak, 120).unwrap();
        assert_eq!(day.break_started_at, Some(110));
        assert_eq!(day.break_ends_at, Some(410));
        drop(workday);
        let reopened = Workday::open(dir.path().into(), 140).unwrap();
        assert_eq!(reopened.snapshot().unwrap().break_ends_at, Some(410));
        for time in [200, 260, 320, 380, 409] {
            assert!(reopened.tick(time).unwrap().is_none());
        }
        let (day, _) = reopened.tick(410).unwrap().unwrap();
        assert!(day.posture == Posture::Standing);
        assert_eq!(day.break_ends_at, None);
        assert_eq!(day.break_started_at, None);
        assert_eq!(day.next_break.at, 110 + 30 * 60);
    }

    #[test]
    fn wake_skips_overdue_alerts_and_disabled_reminders_stay_quiet() {
        let dir = tempdir().unwrap();
        let workday = Workday::open(dir.path().into(), 0).unwrap();
        let (day, notice) = workday.tick(7200).unwrap().unwrap();
        assert_eq!(notice, None);
        assert_eq!(day.next_break.at, 7200 + 30 * 60);
        workday
            .apply(Action::SetEnabled { enabled: false }, 7201)
            .unwrap();
        workday
            .apply(
                Action::SetIntervals {
                    intervals: Intervals {
                        break_minutes: 1,
                        sitting_minutes: 1,
                        standing_minutes: 1,
                    },
                },
                7202,
            )
            .unwrap();
        assert!(workday.tick(7262).unwrap().is_none());
        let resumed = workday
            .apply(Action::SetEnabled { enabled: true }, 7263)
            .unwrap();
        assert_eq!(resumed.next_break.at, 7323);
    }

    #[test]
    fn editing_each_posture_only_reschedules_its_own_reminder() {
        let mut day = Day::new(0);
        let mut intervals = day.intervals;
        intervals.standing_minutes = 12;
        day.apply(Action::SetIntervals { intervals }, 10).unwrap();
        assert_eq!(day.next_posture.at, 30 * 60);
        day.apply(
            Action::SetPosture {
                posture: Posture::Standing,
            },
            20,
        )
        .unwrap();
        assert_eq!(day.next_posture.at, 20 + 12 * 60);
        intervals.sitting_minutes = 36;
        day.apply(Action::SetIntervals { intervals }, 30).unwrap();
        assert_eq!(day.next_posture.at, 20 + 12 * 60);
        intervals.standing_minutes = 17;
        day.apply(Action::SetIntervals { intervals }, 40).unwrap();
        assert_eq!(day.next_posture.at, 40 + 17 * 60);
        day.apply(
            Action::SetPosture {
                posture: Posture::Sitting,
            },
            50,
        )
        .unwrap();
        assert_eq!(day.next_posture.at, 50 + 36 * 60);
        assert_eq!(day.next_break.at, 30 * 60);
    }

    #[test]
    fn a_manual_break_keeps_its_cadence_and_leaves_a_due_posture_for_confirmation() {
        let mut day = Day::new(0);
        assert_eq!(day.reminders(1800), Some(Notice::Both));
        day.apply(Action::StartBreak, 1810).unwrap();
        assert_eq!(day.next_break.at, 3610);
        assert!(day.next_posture.notified);
        day.apply(
            Action::SetPosture {
                posture: Posture::Standing,
            },
            1820,
        )
        .unwrap();
        assert_eq!(day.next_posture.at, 1820 + 15 * 60);
        assert_eq!(day.break_ends_at, Some(2110));
        day.apply(Action::FinishBreak, 1830).unwrap();
        assert_eq!(day.next_break.at, 3610);

        day.apply(
            Action::SetIntervals {
                intervals: Intervals {
                    break_minutes: 1,
                    ..day.intervals
                },
            },
            1840,
        )
        .unwrap();
        day.apply(Action::StartBreak, 1900).unwrap();
        assert_eq!(day.reminders(1960), None);
        day.advance(2200, false);
        assert_eq!(day.reminders(2200), None);
        assert_eq!(day.next_break.at, 2260);
    }

    #[test]
    fn legacy_defaults_upgrade_once_and_custom_intervals_survive() {
        for (old_break, old_posture, break_minutes, sitting, standing) in [
            (25, 45, 30, 30, 15),
            (10, 45, 10, 30, 15),
            (25, 20, 30, 20, 20),
            (10, 20, 10, 20, 20),
        ] {
            let dir = tempdir().unwrap();
            let file = dir.path().join("workday.json");
            let state = serde_json::json!({
                "revision": 8, "posture": "standing", "enabled": false,
                "intervals": { "breakMinutes": old_break, "postureMinutes": old_posture },
                "nextBreak": { "at": 500, "notified": false },
                "nextPosture": { "at": 600, "notified": false },
                "breakEndsAt": null
            });
            fs::write(&file, state.to_string()).unwrap();
            let store = Workday::open(dir.path().into(), 100).unwrap();
            let day = store.snapshot().unwrap();
            assert_eq!(day.revision, 9);
            assert!(!day.enabled && day.posture == Posture::Standing);
            assert_eq!(day.intervals.break_minutes, break_minutes);
            assert_eq!(day.intervals.sitting_minutes, sitting);
            assert_eq!(day.intervals.standing_minutes, standing);
            assert_eq!(day.next_break.at, if old_break == 25 { 1900 } else { 500 });
            assert_eq!(
                day.next_posture.at,
                if old_posture == 45 { 1000 } else { 600 }
            );
            drop(store);
            let reopened = Workday::open(dir.path().into(), 105).unwrap();
            assert!(reopened.snapshot().unwrap() == day);
        }
    }

    #[test]
    fn upgrading_preserves_the_remaining_time_of_an_active_legacy_break() {
        let state = br#"{"revision":7,"posture":"sitting","enabled":true,
            "intervals":{"breakMinutes":25,"postureMinutes":45},"breakEndsAt":170,
            "nextBreak":{"at":1670,"notified":false},"nextPosture":{"at":2700,"notified":false}}"#;
        let (mut day, migrated) = Day::from_saved(state, 140).unwrap();
        assert!(migrated);
        assert_eq!(day.break_started_at, Some(110));
        assert_eq!(day.break_ends_at, Some(170));
        assert_eq!(day.next_break.at, 1910);
        day.advance(170, false);
        assert_eq!(day.break_ends_at, None);
        day.apply(Action::StartBreak, 200).unwrap();
        assert_eq!(day.break_ends_at, Some(500));
        day.advance(150, false);
        assert_eq!(day.break_ends_at, None);
        assert_eq!(day.next_break.at, 150 + 30 * 60);
    }

    #[test]
    fn failed_writes_do_not_change_live_state() {
        let dir = tempdir().unwrap();
        let workday = Workday::open(dir.path().into(), 10).unwrap();
        fs::create_dir(dir.path().join("workday.tmp")).unwrap();
        assert!(workday.apply(Action::StartBreak, 12).is_err());
        assert_eq!(workday.snapshot().unwrap().break_ends_at, None);
    }
}
