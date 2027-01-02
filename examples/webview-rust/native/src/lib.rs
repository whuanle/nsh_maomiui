use nsh_core::prelude::*;

#[native_module("app/notebook")]
fn native(registry: &mut Registry) {
    registry.module::<Notebook>();
}

#[derive(Clone, Debug, PartialEq, JsObject)]
pub struct Stats {
    pub symbols: u32,
    pub bytes: u32,
}

/// Offline text operations for this example.
#[module]
pub struct Notebook;

#[module]
impl Notebook {
    /// Counts Unicode scalar values and UTF-8 bytes in an application-owned draft.
    pub fn analyze(text: String) -> Result<Stats, String> {
        if text.is_empty() || text.len() > 4096 {
            return Err("Expected 1 to 4096 bytes".into());
        }
        Ok(Stats {
            symbols: text.chars().count() as u32,
            bytes: text.len() as u32,
        })
    }

    /// Rust initiates both page calls, awaiting the JS result each time.
    pub async fn inspect(
        read: Callback<(), String>,
        #[args(stats)] show: Callback<Stats, bool>,
    ) -> Result<Stats, String> {
        let draft = read.call_async(()).await?;
        let stats = Self::analyze(draft)?;
        if !show.call_async(stats.clone()).await? {
            return Err("The page did not display the result".into());
        }
        Ok(stats)
    }
}

#[test]
fn counts_unicode_and_rejects_invalid_sizes() {
    assert_eq!(
        Notebook::analyze("猫 UI".into()),
        Ok(Stats {
            symbols: 4,
            bytes: 6
        })
    );
    assert!(Notebook::analyze(String::new()).is_err());
    assert!(Notebook::analyze("猫".repeat(1366)).is_err());
    assert!(Notebook::analyze("a".repeat(4096)).is_ok());
}
