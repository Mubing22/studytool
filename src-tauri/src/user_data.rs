use serde::{Deserialize, Serialize};
use serde_json::Value;
#[cfg(unix)]
use std::os::unix::fs::DirBuilderExt;
use std::{
    collections::BTreeMap,
    env, fs, io,
    io::Write,
    path::{Path, PathBuf},
};
use tauri::Manager;

const FILENAME: &str = "studytool.json";
const MAX_REVISION: u64 = (1 << 53) - 1;

#[derive(Serialize, Deserialize)]
pub(crate) struct UserData {
    version: u32,
    revision: u64,
    paths: Vec<Value>,
    settings: BTreeMap<String, String>,
    #[serde(
        rename = "modelProfiles",
        default,
        skip_serializing_if = "Option::is_none"
    )]
    model_profiles: Option<Value>,
}

fn directory(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    if let Some(value) = env::var_os("STUDYTOOL_DATA_DIR") {
        let path = PathBuf::from(value);
        if !path.is_absolute() {
            return Err("STUDYTOOL_DATA_DIR 必须是绝对路径".into());
        }
        return Ok(path);
    }
    app.path()
        .app_data_dir()
        .map(|path| path.join("data"))
        .map_err(|e| e.to_string())
}

fn read(dir: &Path) -> Result<Option<UserData>, String> {
    let path = dir.join(FILENAME);
    let bytes = match fs::read(&path) {
        Ok(bytes) => bytes,
        Err(e) if e.kind() == io::ErrorKind::NotFound => return Ok(None),
        Err(e) => return Err(format!("无法读取 {}：{e}", path.display())),
    };
    let invalid = || format!("数据文件格式或版本无法识别：{}", path.display());
    let data: UserData = serde_json::from_slice(&bytes).map_err(|_| invalid())?;
    if data.version != 1 || data.revision == 0 || data.revision > MAX_REVISION {
        return Err(invalid());
    }
    Ok(Some(data))
}

// The local web server uses the same directory lock. It lives outside the JSON
// so replacing the file does not release another writer's lock.
struct WriteLock(PathBuf);

impl Drop for WriteLock {
    fn drop(&mut self) {
        let _ = fs::remove_dir(&self.0);
    }
}

fn write(dir: &Path, mut data: UserData, expected: u64) -> Result<u64, String> {
    if data.version != 1 || data.revision != expected || expected >= MAX_REVISION {
        return Err("用户数据版本无效".into());
    }
    let io_error = |e: io::Error| format!("无法保存到 {}：{e}", dir.display());
    let mut builder = fs::DirBuilder::new();
    #[cfg(unix)]
    builder.mode(0o700);
    builder.recursive(true).create(dir).map_err(io_error)?;
    let lock = dir.join(".studytool-write-lock");
    fs::create_dir(&lock).map_err(|e| {
        if e.kind() == io::ErrorKind::AlreadyExists {
            format!(
                "数据目录正被写入。若关闭所有 StudyTool 后依然出现此提示，请移除 {}",
                lock.display()
            )
        } else {
            io_error(e)
        }
    })?;
    let _lock = WriteLock(lock);
    if read(dir)?.map_or(0, |saved| saved.revision) != expected {
        return Err("数据文件已被其他窗口修改，请重新打开应用".into());
    }
    data.revision += 1;
    let pending = tempfile::NamedTempFile::new_in(dir).map_err(io_error)?;
    {
        let mut writer = io::BufWriter::new(pending.as_file());
        serde_json::to_writer_pretty(&mut writer, &data).map_err(|e| io_error(e.into()))?;
        writer.write_all(b"\n").map_err(io_error)?;
        writer.flush().map_err(io_error)?;
    }
    pending.as_file().sync_all().map_err(io_error)?;
    pending
        .persist(dir.join(FILENAME))
        .map_err(|e| io_error(e.error))?;
    Ok(data.revision)
}

#[tauri::command]
pub(crate) fn read_user_data(app: tauri::AppHandle) -> Result<Option<UserData>, String> {
    read(&directory(&app)?)
}

#[tauri::command]
pub(crate) fn open_config_file(app: tauri::AppHandle) -> Result<(), String> {
    let file = directory(&app)?.join(FILENAME);
    #[cfg(target_os = "macos")]
    let result = std::process::Command::new("/usr/bin/open")
        .arg("-t")
        .arg(file)
        .status()
        .map(|status| status.success());
    #[cfg(target_os = "windows")]
    let result = std::process::Command::new("notepad.exe")
        .arg(file)
        .spawn()
        .map(|_| true);
    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    let result = std::process::Command::new("xdg-open")
        .arg(file)
        .spawn()
        .map(|_| true);
    match result {
        Ok(true) => Ok(()),
        _ => Err("无法打开配置文件，请在数据目录中打开 studytool.json".into()),
    }
}

#[tauri::command]
pub(crate) fn write_user_data(
    app: tauri::AppHandle,
    data: UserData,
    expected_revision: u64,
) -> Result<u64, String> {
    write(&directory(&app)?, data, expected_revision)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn sample(revision: u64) -> UserData {
        UserData {
            version: 1,
            revision,
            paths: vec![json!({"title": "练习", "notes": {"n1": [{"quote": "文本"}]}})],
            settings: BTreeMap::new(),
            model_profiles: Some(json!({
                "groups": [{
                    "id": "test", "name": "示例分组", "provider": "openai",
                    "apiKey": "test-key", "baseUrl": "https://example.invalid/v1",
                    "models": [{"id": "m", "name": "Example"}], "webSearch": false, "retry": "none"
                }],
                "selection": {"groupId": "test", "modelId": "m", "effort": "default"}
            })),
        }
    }

    #[test]
    fn copied_profile_can_be_read_and_updated() {
        let first = tempfile::tempdir().unwrap();
        let second = tempfile::tempdir().unwrap();
        assert!(read(first.path()).unwrap().is_none());
        assert_eq!(write(first.path(), sample(0), 0), Ok(1));
        fs::copy(first.path().join(FILENAME), second.path().join(FILENAME)).unwrap();
        let loaded = read(second.path()).unwrap().unwrap();
        assert_eq!(loaded.paths, sample(0).paths);
        assert_eq!(loaded.settings, sample(0).settings);
        assert_eq!(loaded.model_profiles, sample(0).model_profiles);
        assert_eq!(write(second.path(), loaded, 1), Ok(2));
        assert!(write(second.path(), sample(1), 1).is_err());
        assert_eq!(read(second.path()).unwrap().unwrap().revision, 2);
        assert_eq!(read(first.path()).unwrap().unwrap().revision, 1);
    }

    #[test]
    fn rejects_corrupt_or_unsupported_files_without_replacing_them() {
        let folder = tempfile::tempdir().unwrap();
        let path = folder.path().join(FILENAME);
        for invalid in [
            "bad",
            r#"{"version":2,"revision":1,"paths":[],"settings":{}}"#,
            r#"{"version":1,"revision":1,"paths":null,"settings":{}}"#,
        ] {
            fs::write(&path, invalid).unwrap();
            assert!(read(folder.path()).is_err());
            assert!(write(folder.path(), sample(0), 0).is_err());
            assert_eq!(fs::read_to_string(&path).unwrap(), invalid);
        }
    }

    #[test]
    fn simultaneous_writers_cannot_overwrite_each_other() {
        let folder = tempfile::tempdir().unwrap();
        let dir = folder.path();
        std::thread::scope(|scope| {
            let start = std::sync::Arc::new(std::sync::Barrier::new(2));
            let workers: Vec<_> = (0..2)
                .map(|_| {
                    let start = start.clone();
                    scope.spawn(move || {
                        start.wait();
                        write(dir, sample(0), 0)
                    })
                })
                .collect();
            let successes = workers
                .into_iter()
                .map(|worker| worker.join().unwrap())
                .filter(Result::is_ok)
                .count();
            assert_eq!(successes, 1);
        });
        assert_eq!(read(dir).unwrap().unwrap().revision, 1);
    }
}
