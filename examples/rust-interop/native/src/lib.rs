use nsh_core::prelude::*;
use std::time::Duration;

#[native_module("app/csv")]
fn native(registry: &mut Registry) {
    registry.module::<Csv>();
    registry.class::<CsvJob>();
}

/// 同一引擎内所有面板共享的成功次数。
#[derive(Clone, Debug, Default, PartialEq, JsObject)]
pub struct Totals {
    /// 已完成的批次。
    pub batches: u32,
}

/// 本次生成的 CSV 摘要。
#[derive(Clone, Debug, Default, PartialEq, JsObject)]
pub struct Report {
    /// 数据行数。
    pub rows: u32,
    /// 包含引号和换行符的 UTF-8 字节数。
    pub bytes: u32,
}

/// 处理短名单，读取累计结果。
#[module]
pub struct Csv;

#[module]
impl Csv {
    /// 按中英文逗号拆分，忽略空项。
    pub fn split(input: String) -> Vec<String> {
        input
            .split([',', '，'])
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(String::from)
            .collect()
    }

    /// 当前引擎的累计结果，只读。
    pub fn totals(_cx: &mut ModuleCx) -> Signal<Totals> {
        global::<Totals>()
    }
}

/// 每次提交创建一个任务，取消只影响该实例。
#[class]
pub struct CsvJob {
    cancelled: bool,
}

#[class]
impl CsvJob {
    /// 创建一个待执行的任务。
    pub fn new() -> Self {
        Self { cancelled: false }
    }

    /// 请求在下一次检查时停止。
    pub fn cancel(&mut self) {
        self.cancelled = true;
    }

    /// 生成单列 CSV，取消时返回空值。
    pub async fn run(
        this: Instance<Self>,
        rows: Vec<String>,
        #[args(done)] progress: Callback<u32>,
    ) -> Result<Option<Report>, String> {
        if rows.is_empty() || rows.len() > 20 {
            return Err("请输入 1 到 20 个名字".into());
        }

        let mut report = Report::default();
        for row in rows {
            // 为了观察进度和取消，演示时在每行前让出 300 ms。
            timer(Duration::from_millis(300)).await;
            if this.with(|job| job.cancelled) {
                return Ok(None);
            }
            let bytes = blocking(move || {
                let line = format!("\"{}\"\r\n", row.replace('"', "\"\""));
                line.len() as u32
            })
            .await
            .map_err(|e| e.to_string())?;
            if this.with(|job| job.cancelled) {
                return Ok(None);
            }
            report.bytes += bytes;
            report.rows += 1;
            progress.post(report.rows);
        }
        global::<Totals>().update(|totals| totals.batches += 1);
        Ok(Some(report))
    }
}
