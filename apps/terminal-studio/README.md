# Maomi Terminal

从仓库根目录用 NSH 0.11.1 启动。默认工程只读本地日志，真实 Shell 使用单独的启动方式和应用清单。

## 读日志

```sh
nsh run apps/terminal-studio
```

1. 先点「并排」。左栏是构建示例，右栏是服务请求示例。每栏可以独立播放、暂停、切换 1× 或 8×、直达末尾和重播。切换为单栏时，隐藏面板暂停计时，再次显示后继续。
2. 点「仅告警」筛选已回放的警告和错误。「查找与复制」固定当前终端历史快照，后续输出保留在后台。检索结果最多显示最后 100 行。点「返回实时」可继续查看最新输出。
3. 用「打开日志」选择 1 MiB 以内的 UTF-8 `.log` 或 `.txt`。成功后直接展示末尾，点「重播」从头查看，点「示例」恢复内置样本。导入失败会保留原日志。「清屏」会暂停并把进度归零。

[读入与着色](Logs.ts)移除输入文件中的控制字符，最多保留最后 2,000 行，每行最多 512 个 UTF-16 单元，截取时标注文件名。终端另有 2,048 行滚动历史，长行会换行，占用多行历史。调整宽度时从内存重新排版。日志不会写回磁盘、上传或转交给 Shell。回放以固定速度推进，1× 每秒约 5 行。

## 用真实 Shell

安装 Node.js、Rust 和 Cargo，将 `nsh` 与 `cargo` 放在 PATH。在仓库根目录运行。

```sh
node apps/terminal-studio/start.mjs
```

[启动器](start.mjs)调用[已有启动流程](../../examples/terminal/launch.mjs)，按锁文件编译本机辅助程序。首次运行可能需要下载 Cargo 依赖。打开橙色图标的应用后，点「启动 Shell」才会创建当前面板的 PTY。两个面板可以运行独立的命令，支持 Ctrl+C 中断、多行粘贴确认、结束会话确认和退出码。

**Shell 拥有当前用户的权限，只执行自己信任的命令。** [默认清单](nsh.json)无进程权限。[Shell 子工程](shell/nsh.json)只授权 `maomi-pty` 和启动标识，复用[本地桥接器](../../examples/terminal/bridge.ts)与[终端面板](../../cases/terminal-studio.tsx)，不提供日志导入。直接运行子目录不会构建辅助程序，请始终使用上面的命令。更多说明见[平台支持与终端 API](../../docs/terminal-studio.md)。

## 验证

以下命令在仓库根目录运行。前两轮回放使用测试选择器提供的内存文件。最后一轮在本机运行真实 Shell，执行测试中的 `echo` 和 `exit` 命令。

```sh
nsh check apps/terminal-studio
nsh check apps/terminal-studio/shell
nsh test apps/terminal-studio/App.tsx < apps/terminal-studio/smoke.steps
nsh test --target macos --headless apps/terminal-studio/App.tsx < apps/terminal-studio/smoke.steps
node apps/terminal-studio/start.mjs --test < apps/terminal-studio/shell/smoke.steps
```

已在 macOS 的隐藏 AppKit 窗口验证日志导入、告警、重播控制、分屏隔离、无效 UTF-8 恢复和真实双会话。Windows 与 Linux 的终端及输入法还需实机验证。
