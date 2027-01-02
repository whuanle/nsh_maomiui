use nsh_core::prelude::*;
use std::{fs, io, path::Path};
use tempfile::TempDir;

#[native_module("app/playback")]
fn native(registry: &mut Registry) {
    registry.module::<PlaybackFiles>().class::<PlaybackFile>();
}

/// Local files explicitly selected for playback.
#[module]
pub struct PlaybackFiles;

#[module]
impl PlaybackFiles {
    /// NSH 0.11 checks picker and drop grants for files, but Video only
    /// accepts manifest roots. Give it a private, short-lived local URL.
    pub async fn open(path: String, sys: System) -> Result<Instance<PlaybackFile>, JsError> {
        let source = sys.readable_file(&path)?;
        let cache = sys
            .paths
            .cache_dir
            .ok_or_else(|| JsError::Error("No cache directory".into()))?;
        let file = blocking(move || prepare(&source, &cache.join("playback")))
            .await
            .map_err(|e| JsError::Error(e.to_string()))??;
        Ok(Instance::new(file))
    }
}

/// Keeps the native player's source available until dispose().
#[class]
pub struct PlaybackFile {
    // dispose() releases the directory, including on a stale async completion.
    _dir: TempDir,
    path: String,
}

#[class]
impl PlaybackFile {
    /// Absolute path passed to the system decoder.
    pub fn path(&self) -> String {
        self.path.clone()
    }
}

fn prepare(source: &Path, cache: &Path) -> io::Result<PlaybackFile> {
    fs::create_dir_all(cache)?;
    let mut builder = tempfile::Builder::new();
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        builder.permissions(fs::Permissions::from_mode(0o700));
    }
    let dir = builder.prefix("clip-").tempdir_in(cache)?;
    let mut target = dir.path().join("video");
    if let Some(ext) = source.extension() {
        target.set_extension(ext);
    }
    // No JS byte buffers or size cap. Cross-volume inputs can't be hard-linked.
    if fs::hard_link(source, &target).is_err() {
        fs::copy(source, &target)?;
    }
    Ok(PlaybackFile {
        _dir: dir,
        path: target.to_string_lossy().into_owned(),
    })
}

#[test]
fn disposing_a_clip_releases_only_its_own_file() -> io::Result<()> {
    let root = tempfile::tempdir()?;
    let original = root.path().join("片段 #1.mp4");
    fs::write(&original, b"video")?;
    let cache = root.path().join("playback");
    let first = prepare(&original, &cache)?;
    let second = prepare(&original, &cache)?;
    let path = first.path.clone();
    assert!(path.ends_with(".mp4"));
    drop(first);
    assert!(!Path::new(&path).exists());
    assert_eq!(fs::read(&second.path)?, b"video");
    drop(second);
    assert_eq!(fs::read_dir(cache)?.count(), 0);
    assert_eq!(fs::read(original)?, b"video");
    Ok(())
}
