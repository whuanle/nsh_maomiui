# 桌面终端与会话

在仓库根目录执行 `nsh run cases/terminal-studio-case.tsx` 体验纯本地日志。点击“追加日志”，在“查找与复制”中搜索 WAIT，再选中文字复制。工作台中的终端同样不会创建进程。只需要显示本地日志时，参考 [Terminal 最小示例](../examples/extensions/terminal.tsx)，给 Terminal 传 `readOnly`。

## 启动真实 Shell

使用安装了 Cargo、Node 和 NSH 0.11.1 的桌面环境。在仓库根目录运行以下命令。

```sh
node examples/terminal/launch.mjs
```

首次运行 Cargo 需要下载锁文件指定的依赖。启动器只为当前进程树临时设置 PATH。点击“启动 Shell”后，独立应用才会用 NSH [process.spawn](https://nsh.dev/modules/standard-modules/) 启动已编译的 `maomi-pty`。每个面板各自持有一个进程，使用 stdin 传送 JSON 输入和行列数，stdout 传送终端字节，stderr 保留最后 512 个字符的桥接错误。无本地网络监听。普通工程不需要 Rust 或进程授权。

**命令拥有当前用户权限。** 初始目录为示例应用的数据目录，不能把它当作沙箱。只运行信任的本地命令，禁止把网页、剪贴板、模型输出等内容直接绑定到 input。示例权限仅授予窗口、指定程序及启动标识。部署时应随软件分发经过验证的本机可执行文件，并将开发用 PATH 查找改为固定可信路径。不可把此示例的进程权限复制到加载第三方脚本的工程。

- 在终端内输入，或在下方命令框编写并按 Enter。终端收到多行或带括号粘贴标记的数据时会要求确认。单独 Return 直接转发。NSH 的 onData 不区分每一次粘贴与逐字按键，逐键拆分的粘贴仍需自行核对。
- Ctrl+C 向当前 PTY 发送 ETX，中断前台任务。使用查找模式选中文本，再按系统复制快捷键。在终端上右击也可进入查找或清屏。清屏调用原生 reset，会重置模拟器，不会结束程序。
- 切换标签或并排查看。每个终端保留独立缓冲区、工作目录与命令草稿。查找读取一次历史快照，最多显示最后 100 个匹配行。新输出继续进入原生终端，查找时会提示。点击“返回实时”关闭快照。原生端的滚动跟随由 NSH 管理，0.11.1 未暴露 Terminal 单独的滚动位置或强制滚底接口。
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

将 `onResize` 的格数交给 session.resize，将用户批准的 `onData` 内容交给 session.input。`{ transport }` 借用已有连接，dispose 只撤销订阅。`{ create: openLocalPty }` 由组件创建，dispose 同时关闭。exit 前会写完剩余输出，主动卸载则丢弃未刷新的内容并忽略迟到事件。重复尺寸和无效尺寸不会转发。输出等待最多一个 12 ms 定时周期，积累到 64 Ki 个 UTF-16 单元提前写入。示例每个终端保留 2,048 行滚动历史。

## 验证与平台

| 环境 | 结果 |
| --- | --- |
| macOS 27.3.1 arm64，AppKit，NSH 0.11.1 | 已实测 portable-pty、/bin/zsh -f -i、tty、中文命令、目录、并排、Ctrl+C、退出码 9、关闭、重开及 Vim 光标操作。单栏 106 列切换并排 49 列，stty 返回 14 49。Vim 重新布局后退出可继续输入。关闭后未发现残留示例进程。 |
| Windows | 构建目标为 portable-pty 的 ConPTY 和 ComSpec（CMD），需在 Windows 10 1809+ 实测。检查 dir、cd、chcp 65001、ping 持续任务中断、退出码、进程树和字体。 |
| Linux | /bin/sh 交互模式，未实测。 |
| Web / 移动端 | 本示例不提供 Shell，终端视图由 canMountTerminal 探测。 |

在仓库根目录执行下列命令。后两项需要 macOS 实机，运行受控测试命令。仅第一项在普通工程测试中执行。

```sh
nsh test tests/terminal-studio.test.tsx
node examples/terminal/launch.mjs test --target macos --headless App.tsx < examples/terminal/macos.steps
node examples/terminal/launch.mjs test --target macos --headless --fps -v App.tsx < examples/terminal/load.steps
```

本机 1200 × 730 隐藏 AppKit 窗口，50 轮各输出 400 行，每轮主动 sleep 40 ms。一次运行从按执行到 LOAD_DONE 共 2,637 ms（约 7,585 行/秒，含节流）。查找快照在继续输出期间保持不变，达到历史上限后仍可执行命令，从按执行到观察回显为 226 ms，含自动化事件开销。NSH 记录运行前内存约 41.8 MB，输出期间 51.6 MB，搜索峰值 57.7 MB，随后 48.8 MB。该短样本不能推断长期资源上限。初版在 NSH 下 flex 布局将终端压到 20 点宽，修正为显式纵向后，1024 点宽窗口可显示 108 × 14 格。

待复测真实中文输入法、右键菜单与系统剪贴板、用户滚动时的帧率和高 DPI。macOS 自动化暂不支持 wheel，不能据快照测试判断滚动流畅度。
