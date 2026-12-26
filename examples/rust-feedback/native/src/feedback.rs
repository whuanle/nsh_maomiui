use nsh_core::prelude::*;

#[derive(Clone, Copy, Debug, Default, PartialEq, PropEnum)]
pub enum FeedbackKind {
    #[default]
    Message,
    Notify,
    DismissMessage,
    DismissNotify,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, PropEnum)]
pub enum FeedbackLevel {
    #[default]
    Info,
    Success,
    Warning,
    Error,
    Loading,
}

#[derive(Clone, Debug, Default, PartialEq, JsObject)]
pub struct FeedbackEvent {
    pub kind: FeedbackKind,
    pub key: String,
    pub level: FeedbackLevel,
    pub text: String,
    pub description: Option<String>,
    /// Seconds, with zero keeping the feedback visible until dismissed.
    pub duration: Option<f64>,
}

/// Capture the originating window's TSX callback once per task.
pub struct Feedback(pub Callback<FeedbackEvent>);

impl Feedback {
    pub fn dismiss_message(&self, key: &str) {
        self.0.post(FeedbackEvent {
            kind: FeedbackKind::DismissMessage,
            key: key.into(),
            ..Default::default()
        });
    }

    pub fn dismiss_notify(&self, key: &str) {
        self.0.post(FeedbackEvent {
            kind: FeedbackKind::DismissNotify,
            key: key.into(),
            ..Default::default()
        });
    }

    pub fn message(&self, key: &str, level: FeedbackLevel, text: &str) {
        self.0.post(FeedbackEvent {
            key: key.into(),
            level,
            text: text.into(),
            duration: (level == FeedbackLevel::Loading).then_some(0.0),
            ..Default::default()
        });
    }

    pub fn notify(&self, key: &str, level: FeedbackLevel, title: &str, description: String) {
        self.0.post(FeedbackEvent {
            kind: FeedbackKind::Notify,
            key: key.into(),
            level,
            text: title.into(),
            description: Some(description),
            duration: None,
        });
    }
}
