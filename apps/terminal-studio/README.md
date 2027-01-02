# Maomi Terminal

[Maomi Terminal Shell](shell/App.tsx) 用于操作本地 Shell 和远程 SSH。案例库中的 [Maomi Terminal](App.tsx) 继续提供只读日志回放。两个工程使用独立的权限清单和应用 ID。

## 启动本地终端与 SSH

从仓库根目录运行。源码版需要 Node.js、Rust、Cargo 和 NSH 0.11.1，确保 `cargo` 和 `nsh` 在 PATH 中。首次构建会按 Cargo.lock 准备依赖。SSH 连接另需系统 OpenSSH 客户端。

```sh
node apps/terminal-studio/start.mjs
```

macOS 上还可以运行 `node apps/terminal-studio/package-macos.mjs`，双击命令输出的 `Maomi Terminal Shell.app`。此本机测试包使用临时签名，内含 PTY 助手，运行时无需安装 NSH、Node 或 Rust。直接运行 `nsh package` 不会装入助手。

**启动后会自动打开一个真实本地终端，命令以当前用户权限执行。** 初始目录优先选用户主目录。macOS 用 zsh -f，Linux 用 sh，Windows 用 CMD。通过终端本身输入按键，或在下方命令栏写好再按 Enter。快捷命令只填入空白草稿，多行粘贴需要确认。口令请直接在终端输入，命令栏是明文。

| 想做什么 | 操作 |
| --- | --- |
| 快速连接 | 顶部输入 `user@host:2222`、`user@[::1]:22` 或 SSH 配置别名，回车。省略端口、用户名时由 OpenSSH 选取。 |
| 新建和收藏 | 点「新建 SSH」，在主机栏填写域名、IP 或别名。需要指定密钥时填私钥的完整路径或 `~/.ssh/id_ed25519`。点「收藏并连接」，以后可从左侧单击打开或点铅笔编辑。 |
| 登录 | 首次出现「等待核对主机指纹」时，向管理员或通过服务器控制台独立核对指纹。仅在匹配时输入 `yes` 并回车，随后按 OpenSSH 提示输入密码或密钥口令。状态栏的「SSH 客户端运行中」表示客户端进程还在，登录结果看终端回显。SSH 命令栏默认收起。 |
| 对照两个会话 | 点标签栏右侧的分屏图标。只有一个标签时另开本地终端，否则显示当前和上一个标签。点击任意面板切换输入目标，收起分屏后后台会话继续运行。 |
| 检查彩色输出 | 点标签栏右侧「配色」，切换鲜明、柔和、经典。点左侧「ANSI 色彩」再点「发送」，让当前 Shell 实际打印多色文字。 |
| 检查尺寸与输入 | 切换分屏或字号后发送「终端尺寸」查看行列数。用 Ctrl+C 中断当前任务。 |
| 查找和复制 | 点放大镜固定历史快照，检索不区分大小写，最多显示最后 100 条匹配。新输出继续接收。点关闭图标返回实时状态。每个终端保留 5,000 行滚动历史。 |
| 断开和重连 | 点状态栏的断开图标并确认，保留标签和输出。再次启动会重置画面。也可直接输入 `exit 7` 检查退出码。标签的关闭按钮会删除该会话。 |

快捷键为 macOS 的 ⌘T、⌘N、⌘F、⌘W，分别打开本地终端、新建 SSH、查找、关闭标签。Windows 和 Linux 用 Ctrl+Shift 代替 ⌘。Ctrl+Tab 与 Ctrl+Shift+Tab 切换标签。

### macOS 首次连接局域网主机

如果 macOS 询问是否允许 Maomi Terminal Shell 访问本地网络，请按需授权。首次连接可能在授权完成前就出现 `No route to host`。可以在「系统设置 → 隐私与安全性 → 本地网络」中检查应用权限，再点「重连」。如果仍然失败，请检查目标地址、局域网和 VPN 路由。

新标签直连局域网 IP 或 `.local` 地址时，如果前 3 秒内只收到匹配目标的 OpenSSH 路由错误或本地网络限制提示，应用会等待 5 秒再重连一次。可以点「立即重连」或「取消自动重连」。切走标签也会取消等待。指纹确认、密码验证、拒绝连接、超时或已输入内容的会话均不会触发本次自动重连。

### 控制台颜色

本地和 SSH 共用同一套配色。预览用独立的只读终端，切换时无需重连，配色名称保存在本机。鲜明和柔和会随深浅主题调整 ANSI 前 16 色，包括深色背景上的黑字和浅色背景上的白字。经典使用宿主原始色表，适合需要纯黑、纯白的程序。索引 16–255 和 24 位 RGB 保持程序指定的颜色。

程序发出的 ANSI 样式可作用于同一行的不同片段。没有颜色指令的文字用默认前景色。macOS 本地会话默认让 `ls` 在终端里使用颜色。部分工具通过管道输出时会自行关闭颜色，SSH 上的着色也取决于远端程序。查找和复制使用纯文本快照。

在安装了 Node.js 的机器上，从仓库根目录运行 `node apps/terminal-studio/demo-colors.mjs`，可以查看标准输出、标准错误、16 色文字、完整 256 色表和 RGB 渐变。

### 中断大量输出

在终端按 Ctrl+C 或点底栏的「Ctrl+C」。当前面板会丢弃尚未显示的输出，立即把中断字符送入原来的 PTY，保留已经显示的滚动历史和其他会话。SSH 会把按键转发到远端，实际停止时间还受网络和前台程序影响。

如果程序忽略中断并持续刷屏，面板会显示「输出已暂停」，助手暂停读取 PTY。可再次按 Ctrl+C，或点「恢复输出」继续读取。暂停不会强制结束远端进程。需要结束整个会话时可以断开连接。

### 连接和数据边界

- [Shell 清单](shell/nsh.json)在开发时授权 [maomi-pty](../../examples/terminal/pty/src/main.rs)、启动标记和 SSH 代理套接字。助手直接以独立参数启动系统 ssh，申请远程 PTY，使用主机密钥确认并关闭 agent 转发。默认密钥、代理和已有 SSH 配置由本机 OpenSSH 处理。请仅使用信任的配置。
- 收藏保存在本机 NSH Storage，字段为名称、主机、端口、用户名和私钥路径。应用不会读取私钥内容或把口令、终端输出、命令草稿写入收藏。系统 ssh 管理 known_hosts，Shell 和远端程序自己的历史设置独立生效。
- NSH 0.11.1 缩窄屏幕时会裁剪当前网格中的长行。查找面板可点「缩窄前」查看最近一次提前截取的文本，最多保留末尾 512 Ki 个 UTF-16 单元。清屏、重新启动或删除标签会丢弃该快照。这不是完整日志记录。
- [组件接入说明](../../docs/terminal-studio.md)介绍如何使用 `createTerminalPane`。原有双面板例子仍可用 `node examples/terminal/launch.mjs` 启动。

## 读日志

```sh
nsh run apps/terminal-studio
```

1. 先点「并排」。左栏是文件同步示例，右栏是服务请求示例。每栏可以独立播放、暂停、切换 1× 或 8×、直达末尾和重播。切换为单栏时，隐藏面板暂停计时，再次显示后继续。
2. 点「仅告警」筛选已回放的警告和错误。「查找与复制」固定当前终端历史快照，后续输出保留在后台。检索结果最多显示最后 100 行。点「返回实时」可继续查看最新输出。
3. 用「打开日志」选择 1 MiB 以内的 UTF-8 `.log` 或 `.txt`。成功后直接展示末尾，点「重播」从头查看，点「示例」恢复内置样本。导入失败会保留原日志。「清屏」会暂停并把进度归零。

[读入与着色](Logs.ts)移除输入文件中的控制字符，最多保留最后 2,000 行，每行最多 512 个 UTF-16 单元，截取时标注文件名。终端另有 2,048 行滚动历史，长行会换行，占用多行历史。调整宽度时从内存重新排版。日志不会写回磁盘、上传或转交给 Shell。回放以固定速度推进，1× 每秒约 5 行。

## 验证

```sh
node apps/terminal-studio/start.mjs --verify
```

该命令检查类型、组件会话生命周期、SSH 地址解析和 Rust 参数校验，然后用真实本地 PTY 验证进程释放、多标签、分屏、粘贴、搜索和重启。macOS 普通用户还会运行[控制台颜色测试](shell/colors.steps)、[长行缩窄测试](shell/resize.steps)、[本地中断测试](shell/interrupt.steps)和 [OpenSSH 回环测试](verify-ssh.mjs)。颜色测试在原生界面中读取文字色值，覆盖本地和回环 SSH 的多色输出。

[SSH 大流量测试](shell/ssh-interrupt.steps)让回环服务生成上限为 128 MiB 的连续输出，在传输途中分别使用键盘和底栏按钮中断，再核对远端进程号。[阻塞测试](verify-interrupt.mjs)故意不确认当前输出帧，检查待显示的数据不会持续增加，并测量从发送中断请求到收到远端响应的时间。

回环测试仅在 `127.0.0.1` 临时端口启动系统 sshd，只接受本次生成的密钥，远端限于固定测试操作。临时目录单独存放主机密钥、客户端配置和 known_hosts，结束时清除。界面先拒绝指纹再核对并接受，解锁有口令的临时密钥，检查中文、行列数同步、退出码、重连和收藏。[首次重连测试](shell/ssh-retry.steps)用客户端脚本模拟首次路由错误，再用真实的 SSH 回环会话验证自动重连和取消操作。测试不修改系统权限，也不会连接外部服务器。Windows、Linux 和外部网络环境需另行验证。

单独运行各组测试时可用以下命令。

```sh
node apps/terminal-studio/start.mjs --test < apps/terminal-studio/shell/smoke.steps
node apps/terminal-studio/verify-ssh.mjs
nsh check apps/terminal-studio
nsh test apps/terminal-studio/App.tsx < apps/terminal-studio/smoke.steps
nsh test --target macos --headless apps/terminal-studio/App.tsx < apps/terminal-studio/smoke.steps
```
