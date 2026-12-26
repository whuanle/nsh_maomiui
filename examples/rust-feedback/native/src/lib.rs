pub mod feedback;

use feedback::{Feedback, FeedbackEvent, FeedbackLevel};
use nsh_core::prelude::*;
use std::time::Duration;

#[native_module("app/jobs")]
fn native(registry: &mut Registry) {
    registry.module::<Jobs>();
}

/// Background jobs that send feedback to the invoking window.
#[module]
pub struct Jobs;

#[module]
impl Jobs {
    /// Builds a CSV in memory and reports its row count.
    pub async fn export(
        rows: Vec<String>,
        #[args(event)] listener: Callback<FeedbackEvent>,
    ) -> Result<u32, String> {
        let ui = Feedback(listener);
        ui.dismiss_notify("result");
        ui.message("export", FeedbackLevel::Loading, "正在生成 CSV…");
        timer(Duration::from_millis(600)).await;
        // Only data crosses the worker boundary. Callback::post runs on the engine thread.
        let result = blocking(move || {
            let mut csv = String::from("name\r\n");
            for row in &rows {
                csv.push_str(&format!("\"{}\"\r\n", row.replace('"', "\"\"")));
            }
            (rows.len() as u32, csv.len())
        })
        .await;
        match result {
            Ok((count, bytes)) if count > 0 => {
                ui.message("export", FeedbackLevel::Success, "CSV 已生成");
                ui.notify(
                    "result",
                    FeedbackLevel::Success,
                    "导出完成",
                    format!("共 {count} 条记录，{bytes} 字节。"),
                );
                Ok(count)
            }
            Ok(_) => {
                ui.message("export", FeedbackLevel::Warning, "没有可导出的记录");
                Ok(0)
            }
            Err(error) => {
                ui.message("export", FeedbackLevel::Error, "导出失败");
                Err(error.to_string())
            }
        }
    }
}
