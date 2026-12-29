//! Standalone Windows launcher example. Simulate a fatal error before NSH starts.
#[cfg(windows)]
fn show_startup_error(title: &str, description: &str) -> std::io::Result<()> {
    use windows_sys::Win32::UI::WindowsAndMessaging::{MB_ICONERROR, MB_OK, MessageBoxW};

    let wide = |text: &str| {
        text.replace('\0', "�")
            .encode_utf16()
            .chain([0])
            .collect::<Vec<_>>()
    };
    let title = wide(title);
    let message = wide(description);
    // SAFETY: Both strings remain NUL-terminated and live until the modal call returns.
    let result = unsafe {
        MessageBoxW(
            std::ptr::null_mut(),
            message.as_ptr(),
            title.as_ptr(),
            MB_OK | MB_ICONERROR,
        )
    };
    if result == 0 {
        return Err(std::io::Error::last_os_error());
    }
    Ok(())
}

#[cfg(windows)]
fn main() -> std::process::ExitCode {
    let message = "无法读取配置文件。请检查文件权限后重新启动应用。";
    if let Err(error) = show_startup_error("启动失败（示例）", message) {
        eprintln!("{message}（无法显示错误对话框，{error}）");
    }
    std::process::ExitCode::FAILURE
}

#[cfg(not(windows))]
fn main() {
    eprintln!("此示例仅适用于 Windows 桌面。");
}
