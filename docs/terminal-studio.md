# 桌面终端与会话

## 用多标签终端测试本机和 SSH

在仓库根目录运行 `node apps/terminal-studio/start.mjs`。默认打开本地终端，点「新建 SSH」输入主机及可选的端口、用户名和私钥路径。用标签栏右侧的分屏按钮对照本机与远端。macOS 下运行 `node apps/terminal-studio/start.mjs --verify` 可用一次性密钥在回环地址上验证 SSH。详见[操作、打包与复测](../apps/terminal-studio/README.md)。

工具通过 `maomi-ui-terminal` 的 `createTerminalPane(create, onOutput?, onExit?)` 管理每个标签的原生视图。把 `pane.bind` 交给 `Terminal.ref`，把可见面板的 `onResize` 交给 `pane.resize`。显式调用 `pane.start()` 后，会等视图和行列数都就绪才创建连接。`pane.close()` 断开后可再启动，删除标签或关闭窗口时调用 `pane.dispose()`。标签按稳定 ID 挂载，隐藏期间继续接收输出。输入确认、SSH 收藏和进程授权由[应用层](../apps/terminal-studio/shell/Workspace.ts)管理。

`onOutput(data)` 可观察写入视图的输出批次，`onExit(result)` 在最后一批输出完成后收到退出状态。[SSH 启动提示](../apps/terminal-studio/shell/SshStartup.ts)只检查开头的 OpenSSH 提示，收到交互输入后停止检查。macOS 本地网络授权期间的重试由当前标签管理，详情见[连接说明](../apps/terminal-studio/README.md#macos-首次连接局域网主机)。

`pane.inspect()` 读出可搜索的当前文本快照，`pane.changed()` 标记后续输出，`pane.resume()` 关闭查找。NSH 0.11.1 在列数变小时会裁剪当前屏幕上的长行，恢复宽度无法恢复行尾。[终端面板](../apps/terminal-studio/shell/Screen.tsx)在布局缩窄或字号放大时尝试提前调用 `pane.preserve()`。查找时可切换到 `pane.checkpoint()` 查看最近的缩窄前快照，最多保留末尾 512 Ki 个 UTF-16 单元。原生网格仍有此限制，快照会被下次采集替换。用[缩窄用例](../apps/terminal-studio/shell/resize.steps)可分别检查原生行尾和快照。

## 显示控制台颜色

把 PTY 输出交给 `TerminalRef.write`，保留 ANSI 控制序列，包括分批到达的序列。原生终端按字符处理前景色、背景色、加粗、下划线和反显。`\x1b[0m` 会复位样式。程序没有指定颜色时使用默认前景色，终端不会根据文字内容或标准错误流推测颜色。

```tsx
import { colorScheme, token } from "nsh";
import { Terminal, terminalAnsiColors } from "maomi-ui-terminal";

<Terminal readOnly style={{ height: 80 }}
  palette={{ background: token("background"), foreground: token("foreground"),
    ansi: terminalAnsiColors(colorScheme(), "vivid") }}
  ref={ref => ref.write("\x1b[32mPASS\x1b[0m  \x1b[33mWARN\x1b[0m  \x1b[1;31mERROR\x1b[0m  默认")} />
```

`terminalAnsiColors` 的 `vivid`、`soft` 分别返回 8 种标准色和 8 种高亮色组成的数组，`classic` 返回 `null` 以使用宿主色表。ANSI 的文字和背景共用同一张表。扩展索引 16–255 和 24 位 RGB 由终端直接解析。应用中的[配色预览](../apps/terminal-studio/shell/ColorDialog.tsx)与真实会话共用调色板，查找快照和复制得到的文本不包含样式。

## 只读日志与基础示例

在仓库根目录执行 `nsh run cases/terminal-studio-case.tsx` 体验纯本地日志。点击“追加日志”，在“查找与复制”中搜索 WAIT，选择文字复制或点“复制结果”。工作台中的终端同样不会创建进程。只需要显示本地日志时，参考 [Terminal 最小示例](../examples/extensions/terminal.tsx)，给 Terminal 传 `readOnly`。

## 启动真实 Shell

使用安装了 Cargo、Node 和 NSH 0.11.1 的桌面环境。在仓库根目录运行以下命令。

```sh
node examples/terminal/launch.mjs
```

首次运行 Cargo 需要下载锁文件指定的依赖。启动器只为当前进程树临时设置 PATH。点击“启动 Shell”后，独立应用才会用 NSH [process.spawn](https://nsh.dev/modules/standard-modules/) 启动已编译的 `maomi-pty`。每个面板各自持有一个进程。图形界面启用 `--flow`，stdin 传送 JSON 输入、行列数、输出确认和中断请求，stdout 按行传送 JSON 输出帧，stderr 保留最后 512 个字符的桥接错误。无本地网络监听。普通工程不需要 Rust 或进程授权。

**命令拥有当前用户权限。** 初始目录为示例应用的数据目录，不能把它当作沙箱。只运行信任的本地命令，禁止把网页、剪贴板、模型输出等内容直接绑定到 input。示例权限仅授予窗口、指定程序及启动标识。部署时应随软件分发经过验证的本机可执行文件，并将开发用 PATH 查找改为固定可信路径。不可把此示例的进程权限复制到加载第三方脚本的工程。

- 在终端内输入，或在下方命令框编写并按 Enter。命令框保留粘贴的换行，关闭系统文字纠正以免引号变形。多行命令在按下执行后必须再次确认，取消保留原稿。终端收到多行或带括号粘贴标记的数据时会要求确认。单独 Return 直接转发。NSH 的 onData 不区分每一次粘贴与逐字按键，逐键拆分的粘贴仍需自行核对。
- Ctrl+C 向当前 PTY 发送 ETX，中断前台任务。使用查找模式选中文本，再按系统复制快捷键。单击或右击面板标题上的省略号可进入查找或清屏。macOS 终端文本区域可能拦截右击。清屏调用原生 reset，会重置模拟器，不会结束程序。
- 切换标签或并排查看。顶部可切换宿主默认等宽字体与系统等宽字体，分别调节字号、行距和深浅配色。修改时按实际网格重新设置 PTY 尺寸。每个终端保留独立缓冲区、工作目录与命令草稿。查找读取一次历史快照，显示匹配总数和最后 100 个匹配行，“复制结果”只复制当前显示的匹配行。新输出继续进入原生终端，查找时会提示。点击“返回实时”关闭快照。原生端的滚动跟随由 NSH 管理，0.11.1 未暴露 Terminal 单独的滚动位置或强制滚底接口。
- 输入 `exit 9` 检查退出码。点“关闭”需再次确认。关闭会停止对应的 PTY 及前台任务，程序自行脱离终端的后台进程不在本示例的管理范围内。离开页面时释放组件创建的会话。

## 接入已有 PTY

`maomi-ui-terminal` 的 `Terminal`、`TerminalRef` 与 `canMountTerminal` 保持原有用法。应用通过 `TerminalTransport` 提供 subscribe、write、resize 和 close。参考 [完整面板](../cases/terminal-studio.tsx) 与 [本地适配器](../examples/terminal/bridge.ts)。

```ts
import { cleanup } from "nsh";
import { createTerminalSession, type TerminalRef, type TerminalSize, type TerminalTransport } from "maomi-ui-terminal";

export function attach(ref: TerminalRef, transport: TerminalTransport, size: TerminalSize) {
  const session = createTerminalSession({ transport }, size, {
    output: text => ref.write(text),
    exit: result => console.log(result.code),
    error: error => console.error(error),
  });
  cleanup(session.dispose);
  return session;
}
```

将 `onResize` 的格数交给 session.resize，将用户批准的 `onData` 内容交给 session.input。`{ transport }` 借用已有连接，dispose 只撤销订阅。`{ create: openLocalPty }` 由组件创建，dispose 同时关闭。exit 前会写完剩余输出，主动卸载则丢弃未刷新的内容并忽略迟到事件。重复尺寸和无效尺寸不会转发。示例每个终端保留 2,048 行滚动历史。

### 输出限流与 Ctrl+C

常规显示每 12 毫秒调度一批，每批最多 32 Ki 个 UTF-16 单元。适配器可调用 `events.output(data, consumed)`，等 `consumed()` 回调后再发送下一帧。适配器还需要限制自己在等待期间积累的数据。[PTY 助手](../examples/terminal/pty/src/flow.rs)只允许一帧未确认，最多预读 32 KiB 到待发送缓冲区，读满后等待。UTF-8 跨帧时保留未完成的字符。

`session.input("\x03")` 与 `session.interrupt()` 使用同一路径。会话撤销待显示的内容，调用适配器的 `interrupt()`，未提供时直接写入 ETX。桌面助手在独立于输出的控制路径上发送 ETX，并切换输出序号，忽略旧帧及其迟到的确认。大量输出中断时会短暂排空已在途的数据，保留提示符所在的末尾片段。流量持续约 1 秒或累计约 8 MiB 仍未平息时，助手暂停读取，触发 `paused(resume)`。桌面应用用 `pane.paused()` 显示暂停状态，用 `pane.resumeOutput()` 恢复。

## 验证与平台

| 环境 | 结果 |
| --- | --- |
| macOS 27.3.1 arm64，AppKit，NSH 0.11.1 | 已实测 portable-pty、/bin/zsh -f -i、tty、中文命令、目录、并排、Ctrl+C、退出码 9、关闭、重开及 Vim 光标操作。单栏 106 列切换并排 49 列，stty 返回 14 49。Vim 重新布局后退出可继续输入。关闭后未发现残留示例进程。 |
| Windows | 构建目标为 portable-pty 的 ConPTY 和 ComSpec（CMD），需在 Windows 10 1809+ 实测。检查 dir、cd、chcp 65001、ping 持续任务中断、退出码、进程树和字体。 |
| Linux | /bin/sh 交互模式，未实测。 |
| Web / 移动端 | 本示例不提供 Shell，终端视图由 canMountTerminal 探测。 |

在仓库根目录执行下列命令。只读剪贴板测试使用无头引擎的独立剪贴板。真实 Shell 测试只应在开发环境中运行。

```sh
nsh test tests/terminal-studio.test.tsx
nsh test cases/terminal-studio-case.tsx < examples/terminal/copy.steps
node examples/terminal/launch.mjs --verify
# 下列命令使用 macOS 的隐藏窗口
nsh test --target macos --headless tests/terminal-studio.test.tsx
node examples/terminal/launch.mjs --verify-ui
node examples/terminal/launch.mjs test --target macos --headless App.tsx < examples/terminal/stress.steps
node examples/terminal/launch.mjs test --target macos --headless App.tsx < examples/terminal/macos.steps
node examples/terminal/launch.mjs test --target macos --headless --fps -v App.tsx < examples/terminal/load.steps
```

本机 1200 × 730 隐藏 AppKit 窗口，50 轮各输出 400 行，每轮主动 sleep 40 ms。一次运行从按执行到 LOAD_DONE 共 2,637 ms（约 7,585 行/秒，含节流）。查找快照在继续输出期间保持不变，达到历史上限后仍可执行命令，从按执行到观察回显为 226 ms，含自动化事件开销。NSH 记录运行前内存约 41.8 MB，输出期间 51.6 MB，搜索峰值 57.7 MB，随后 48.8 MB。该短样本不能推断长期资源上限。初版在 NSH 下 flex 布局将终端压到 20 点宽，修正为显式纵向后，1024 点宽窗口可显示 108 × 14 格。

## 双会话与释放复测

`--verify` 在新建的两个临时目录各开一个 PTY，检查工作目录、尺寸、中文和表情输出、退出码及另一会话仍可输入。Windows 分支使用 CMD 与 UTF-8 代码页，待实机运行。Unix 分支还会启动短时前台任务，使用信号 0 检查本次输出的子进程 ID。

初版断开时只发送挂断信号，故意忽略挂断的前台任务超过 1.2 秒后仍然存在。现在 Unix 助手接收 EOF 或终止信号后，先检查进程组仍是该 PTY 的前台组，且会话首进程为本助手创建的 Shell。只有两者都满足时才按挂断、终止、强制退出的顺序处理，每次发信号前重新检查。普通断开、任务忽略挂断与终止、宿主主动终止三种测试分别耗时 131、152、173 毫秒，检查时均无残留。

`--verify-ui` 在两个临时目录写入不同的标记文件并从界面启动两个 Shell。实测粘贴中文、Emoji 和多行指令，取消未发送，确认后逐行执行。未提交的组合输入取消后没有进入 Shell。单栏 115 列、双栏 54 列、放宽窗口后 63 列、放大字号后 59 列，增大行距后由 14 行变为 11 行，切换 Menlo 字体后为 61 列，均与 `stty size` 一致。关闭第一个面板后，第二个面板仍能执行命令。关闭主窗口后，两个助手、两个 Shell 和两个忽略挂断与终止的前台任务共六个自建进程均已退出。

## 持续输出复测

`stress.steps` 让第一个面板执行 140 轮，每轮输出 800 行并暂停 40 毫秒，第二个面板在此期间执行五条带编号的命令。一次测试从按执行到读到最后的标记共 8,407 毫秒，约每秒 13,322 行。第二个面板分别在 188、180、216、280、192 毫秒收到结果，含自动化事件开销。查找快照滚动 210 点后，内容起点由 181 变为 −29 点，持续输出期间保持不变，同时收到新输出提示。回到实时后检查到 2,062 行，包括 2,048 行历史和 14 行当前屏幕。早期标记已淘汰，仍可提交新命令。

另一次 20,000 行的 `load.steps` 使用 NSH 性能叠层，耗时 3,698 毫秒，后续命令回显 301 毫秒。宿主在输出前约 42.7 MB，输出期间 51.4 MB，搜索时峰值 58.7 MB。两次运行都含有主动节流，各轮时延有波动。性能叠层会遮盖右上角的操作控件，双会话脚本不用该叠层。

右击面板标题、命令框粘贴及取消组合输入均通过 AppKit 自动化。待复测真实中文输入法候选、原生终端文本区的多行粘贴、系统剪贴板和高 DPI。macOS 自动化暂不支持 wheel，快照滚动测试无法测得原生终端滚轮帧率。
