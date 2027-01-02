# TSX 与 Rust 互操作

若前端运行在内嵌网页里，可直接试用 [WebView 与 Rust 双向调用](../examples/webview-rust/README.md)。示例包含网页命令、Rust 主动读取和异步回执。

在输入框里填好名单，点击「生成 CSV」。进度条每处理一行就前进一步。任务执行期间可以继续改名单，也可以取消任务，甚至关掉整个输入面板。重新打开面板，草稿回到初始值，已成功生成的批次还在。

这几个值的寿命各不相同。**输入框显示当前草稿，进度条跟随本次提交，累计次数由 Rust 持有。** 先确定谁能改值、值要保留多久，再决定用参数、回调还是响应式绑定。

| 界面要做什么 | TSX 写法 | Rust 入口 | 何时更新 |
| --- | --- | --- | --- |
| 输入时回显 | `value={draft()}`、`onChange={draft.set}` | 无需跨语言调用 | 每次编辑 |
| 把短名单拆成数组 | `Csv.split(draft())` | 普通模块函数 | 当场返回 |
| 启动一次导出 | `await job.run(rows, listener)` | `async fn` | Promise 完成时得到摘要、取消结果或错误 |
| 显示中间进度 | `count => done.set(count)` | `Callback<u32>::post` | 每次收到进度 |
| 多处显示累计次数 | `totals().batches` | `Signal<Totals>` | Rust 写入后自动刷新 |
| 关闭面板 | `cleanup` 中请求取消 | 实例的 `cancel` 方法 | 下一次检查时停止 |

## 运行桌面示例

从 [App.tsx](../examples/rust-interop/App.tsx) 和 [native/src/lib.rs](../examples/rust-interop/native/src/lib.rs) 对照阅读，在 Maomi UI 源码根目录运行。示例使用 Native Shell 0.11.1、Rust 2024 和仓库里的 Maomi UI 源码包。首次构建会编译原生宿主。

```powershell
Set-Location examples/rust-interop
nsh check
nsh test .tests/App.test.tsx
nsh run
```

| 操作 | 可以看到什么 | 对应的代码 |
| --- | --- | --- |
| 保留「猫, UI, Rust」，点「生成 CSV」 | 依次处理 3 行，最终显示「本次 3 行，21 字节」，累计加一 | Rust 返回 `Report`，同时更新 `Totals` |
| 进度到 1 / 3 时把输入改为「李」 | 当前任务仍按 3 行完成。再次提交才得到 1 行、7 字节 | `rows` 是按下按钮时的快照 |
| 只输入空格和逗号，提交后再改正 | 显示「请输入 1 到 20 个名字」，按钮恢复可用 | `Err` 进入 `catch`，`finally` 解除忙碌 |
| 处理第一行后点「取消」 | 显示「已取消」，累计次数保持原值 | `cancel()` 设置标记，`run` 返回 `Ok(None)` |
| 再次生成，中途关闭面板并立即打开 | 新面板显示「等待生成」，旧任务的进度不会写进来 | `cleanup` 取消任务并清掉当前实例引用 |

示例逐行在内存中生成 CSV 内容，只返回行数和字节数。每行由一对双引号、转义后的名字和 `\r\n` 组成。「猫」占 3 个 UTF-8 字节，整行占 7 个字节。「UI」和「Rust」分别占 6 和 8 个字节。输入 `A"B` 时，内部的引号要写两次，整行占 8 个字节。

## 让 TSX 找到 Rust 函数

`nsh.json` 的 `rust` 指向包含 `Cargo.toml` 的目录。`#[native_module("app/csv")]` 决定 TSX 的导入路径。`registry.module::<Csv>()` 注册一组函数，`registry.class::<CsvJob>()` 注册可以用 `new` 创建的对象。

```json
{
  "name": "Maomi Rust Interop",
  "id": "com.example.maomiinterop",
  "entry": "App.tsx",
  "theme": "../../theme.json",
  "rust": "native",
  "dependencies": {
    "maomi-ui": { "version": "=0.1.0-preview.6", "path": "../../src/framework" }
  }
}
```

```toml
[package]
name = "maomi-interop-example"
version = "0.1.0"
edition = "2024"
publish = false

[dependencies]
nsh-core = "=0.11.1"
```

```rust
use nsh_core::prelude::*;

#[native_module("app/csv")]
fn native(registry: &mut Registry) {
    registry.module::<Csv>();
    registry.class::<CsvJob>();
}
```

```tsx
import { Csv, CsvJob } from "app/csv";

const rows = Csv.split(" 猫，UI,, Rust "); // ["猫", "UI", "Rust"]
const job = new CsvJob();
```

上面的路径按仓库目录填写。移到自己的项目后，调整 `theme` 和依赖的 `path`。修改 Rust 签名后重新执行 `nsh check`，打开 `.nsh/types/app/csv.d.ts` 查看生成的声明。下面是其中几个签名，省略了注释。

```ts
export interface CsvModule {
  split(input: string): (string)[];
  totals(): Promise<Accessor<Totals>>;
}

export declare class CsvJob {
  constructor();
  cancel(): void;
  run(rows: (string)[], progress: (done: number) => void): Promise<Report | null>;
  dispose(): void;
  [Symbol.dispose](): void;
}
```

普通同步函数在调用处执行，适合这里最多 200 个输入字符的拆分。带 `&mut ModuleCx` 的模块函数会与界面操作按序执行，参数由 NSH 提供。例如 `Csv.totals()` 在 Rust 里没有写 `async`，TSX 仍要等待它返回访问器。判断是否需要 `await` 时，直接看生成的签名。

## 一次提交怎样往返

下面两个文件可以直接对照。先在 TSX 中找 `job.run`，切到 Rust 看 `progress.post` 和 `Ok(Some(report))`，最后回到 TSX 看进度和摘要各写进哪个 signal。

```tsx
import { cleanup, mount, signal } from "nsh";
import { Button, Progress, Text, TextField, View } from "maomi-ui";
import { Csv, CsvJob } from "app/csv";

const totals = await Csv.totals();

function ExportPanel() {
  const draft = signal("猫, UI, Rust");
  const done = signal(0);
  const total = signal(0);
  const status = signal("等待生成");
  const busy = signal(false);
  let current: CsvJob | undefined;

  cleanup(() => {
    current?.cancel();
    current = undefined;
  });

  async function start() {
    if (current) return;
    const rows = Csv.split(draft());
    const job = new CsvJob();
    current = job;
    busy.set(true);
    total.set(rows.length);
    done.set(0);
    status.set("正在生成");
    try {
      const report = await job.run(rows, count => {
        if (current === job) done.set(count);
      });
      if (current !== job) return;
      if (report) {
        done.set(report.rows);
        status.set("本次 " + report.rows + " 行，" + report.bytes + " 字节");
      } else {
        status.set("已取消");
      }
    } catch (error) {
      if (current === job) {
        status.set(error instanceof Error ? error.message : String(error));
      }
    } finally {
      if (current === job) {
        current = undefined;
        busy.set(false);
      }
      job.dispose();
    }
  }

  return (
    <View class="gap-3">
      <TextField testID="names" label="姓名，用逗号分隔" maxLength={200}
        value={draft()} onChange={draft.set} />
      <Progress label={"已处理 " + done() + " / " + total()}
        value={done()} max={Math.max(1, total())} />
      <View class="flex-row gap-2">
        <Button label="生成 CSV" loading={busy()} onPress={start} />
        <Button label="取消" variant="outlined" disabled={!busy()}
          onPress={() => current?.cancel()} />
      </View>
      <Text>{status()}</Text>
    </View>
  );
}

mount(() => {
  const visible = signal(true);
  return (
    <View class="flex-1 justify-center gap-4 p-6">
      <Text>{"累计成功 " + totals().batches + " 次"}</Text>
      <Button label={visible() ? "关闭面板" : "打开面板"} variant="outlined"
        onPress={() => visible.update(value => !value)} />
      {visible() ? <ExportPanel /> : null}
    </View>
  );
});
```

```rust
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
```

### 传值、回调和订阅

| Rust 类型 | TSX 看到的值 | 本例中的用法 |
| --- | --- | --- |
| `String`、`Vec<String>` | `string`、`string[]` | `draft()` 读出字符串，拆分后把数组传给本次任务 |
| `u32` | `number` | 已处理行数。跨边界传入时需要符合无符号整数的范围 |
| `#[derive(JsObject)]` | 有字段名的对象 | `report.rows`、`report.bytes`，直接访问字段 |
| `#[derive(PropEnum)]` | 字符串字面量联合类型 | [窗口反馈示例](./20-overlay-window.md#rust-任务如何触发界面更新)把 `DismissNotify` 映射成 `"dismissNotify"` |
| `Result<Option<Report>, String>` | 异步调用得到 `Promise<Report \| null>` | 成功得到摘要，取消得到 `null`，失败进入 `catch` |
| `#[args(done)] progress: Callback<u32>` | `(done: number) => void` | 参数名进入声明，回调接收数字 |
| `Signal<Totals>` | `Accessor<Totals>` | 调用时读取并跟踪，修改入口在 Rust |

**草稿与请求快照。** `draft` 是 TSX 的 signal，`draft()` 是读取时得到的字符串。点击时只调用一次 `Csv.split(draft())`。进度条的 `max` 取自这次数组的长度。若每次渲染都从当前输入重新算总数，编辑下一批名单时，本批的百分比就会跳动。

**事件与最终结果。** `progress.post(1)` 把数字排到后续 JS 轮次，TSX 回调执行 `done.set(1)`。Rust 继续处理下一行。任务结束后，TSX 用摘要中的行数做最后一次校准。把完成逻辑放在 `await` 之后，即使某次进度更新被合并或迟到，成功与失败仍有明确的判断依据。

**Rust 持有的响应式值。** `global::<Totals>()` 在同一个 NSH surface 上按类型取得同一份 signal。模块初始化时执行一次 `await Csv.totals()`，之后在 JSX 里调用 `totals()`。每次成功由 Rust 执行一次 `update`，所有读取它的绑定都会更新。若把 `totals().batches` 存在普通常量里，得到的只是当时的数字。这个计数可以跨面板重建保留，重启应用后会重新初始化。独立引擎之间共享数据需要另行设计存储和通知。

### Rust 什么时候调用 TSX

| Rust 写法 | 适合的场景 | 调用方怎样取得结果 |
| --- | --- | --- |
| `callback.call(value)` | TSX 正在同步调用 Rust，例如比较两个排序项 | 立即取得 `Result`，只在同步 JS 调用栈中使用 |
| `callback.post(value)` | 异步任务报告进度、推送通知 | 在引擎线程排队，忽略回调返回值 |
| `callback.call_async(value).await` | Rust 需要等 TSX 给出决定，例如是否覆盖同名文件 | 等待回调或其 Promise 完成，处理返回值或异常 |

需要返回决定时，可以给异步方法增加 `#[args(name)] confirm: Callback<String, bool>` 参数。Rust 在写文件前执行 `let approved = confirm.call_async(name).await?;`。TSX 传入返回布尔值的函数。等待期间若允许取消，恢复后还要再检查任务是否有效。同步回调期间避免从 TSX 再次访问正被 Rust 可变借用的同一个实例。

## Rust 组件怎样接收属性、发出事件

模块函数适合点击后处理一批数据。如果一块界面本身由 Rust 绘制，可以让 TSX 继续持有草稿，用属性把值交给 Rust 组件，再用事件把用户确认的新值交回来。

在上面的 `native` 函数中加一行 `registry.register::<Preview>();`，把下面的 Rust 代码追加到同一个 `lib.rs`。在 TSX 中导入 `Preview` 并放到输入框下。输入「甲,,乙, 丙」，预览显示「整理名单（3 人）」。点击预览，输入框才变成「甲，乙，丙」。

```tsx
import { Preview } from "app/csv";

// 放在 ExportPanel 的 TextField 下方。
<Preview input={draft()} onApply={event => draft.set(event.text)} />
```

```rust
#[derive(Clone, PartialEq, Props)]
pub struct PreviewProps {
    /// 当前草稿。
    pub input: Prop<SharedString>,
}

#[derive(Event)]
pub enum PreviewEvent {
    /// 用户接受整理后的名单。
    #[args(text)]
    Apply(String),
}

/// 点击预览，将整理后的名单交回父组件。
#[component]
pub fn Preview(props: PreviewProps, cx: Scope<PreviewEvent>) -> impl IntoElement {
    let input = props.input;
    view()
        .role(AccessibilityRole::Button)
        .on_press(move || {
            let value = Csv::split(input.get().to_string()).join("，");
            cx.emit(PreviewEvent::Apply(value));
        })
        .child(text(move || {
            let count = Csv::split(input.get().to_string()).len();
            format!("整理名单（{count} 人）")
        }))
}
```

`input={draft()}` 将当前值交给 `Prop<SharedString>`。Rust 在 `text(move || ...)` 内读取 `input.get()`，依赖会随输入变化更新。在点击回调里再次读取，拿到点击时的值。`Apply` 生成 `onApply`，`#[args(text)]` 让事件对象带上 `text` 字段。父组件执行 `draft.set(event.text)` 后，输入框和预览一起刷新。

留意两种事件的参数。模块接收的 `Callback<u32>` 直接传数字，组件的 `onApply` 接收事件对象。写绑定时可以在生成的声明中查看参数形状。

## 页面、任务和资源的生命周期

1. **创建面板。** NSH 为这次挂载执行一次 `ExportPanel`。在这里创建 signal、保存实例引用并注册 `cleanup`。把异步业务放在事件处理函数里，避免在 JSX 属性求值时反复发起任务。
2. **点击生成。** 每次创建新的 `CsvJob`，`current` 指向它。按钮通过 `loading` 表达忙碌，函数入口也检查 `current`。即使另一个入口同时触发，也只提交一次。
3. **请求取消。** 按钮只执行 `cancel()`。Rust 在等待结束后和取回工作线程结果后检查标记。已经开始的那行可能会算完，下一次检查决定是否接收结果。用户在成功提交之后才点击取消时，本批仍算成功。
4. **移除面板。** 条件渲染去掉子树时执行 `cleanup`。先请求取消，再将 `current` 清空。旧回调、成功分支、异常处理和忙碌状态恢复都检查实例身份。重新挂载会创建另一套局部变量。
5. **释放实例。** 只要 `run` 还可能调用 `this.with(...)`，就保留 Rust 对象。等 Promise 结束，在 `finally` 中执行 `job.dispose()`。即使前面因面板已关闭而提前 `return`，仍会进入 `finally`。已释放的实例不能继续访问。

这里有三个独立动作。清掉引用让界面忽略迟到结果，设置标记让 Rust 尽早停下，`dispose()` 释放实例持有的资源。真实的文件写入还要约定何时提交，例如先写临时文件，在最后一次取消检查通过后再替换目标文件。

### 订阅、定时器和窗口

`run` 持有的回调随任务结束释放，已经排队的调用仍可能到达。长期监听器需要单独的退订入口。同步注册函数可以返回 `Stop::new(...)`，TSX 得到一个 `() => void`。在组件创建期间注册时，NSH 会将它与当前响应式作用域关联。用户提前停止监听时也可以直接调用返回的函数，清理逻辑只执行一次。

| 资源 | 建议的持有位置 | 何时结束 |
| --- | --- | --- |
| 搜索防抖定时器 | 搜索框所在组件 | 输入改变、回车、清空或卸载时 `clearTimeout`，同时让旧查询序号失效 |
| 本次导出的回调和取消标记 | 当前任务的实例和闭包 | 面板卸载时请求取消，Promise 结束后释放实例 |
| 跨页继续的任务 | 路由视图外层的页面容器或 Rust 服务 | 子页退出时只退订，任务由外层持有者决定何时停止 |
| 加载提示和通知 | 发起任务的窗口提供者 | 成功、失败或撤回时结束加载，每个并发任务使用独立键 |

把面板隐藏起来但保留组件树时，`cleanup` 要等到真正卸载才运行。若产品要求一隐藏就暂停，应在控制可见性的事件中显式暂停。多窗口应用中，发起任务时取得该窗口的反馈接口并传进回调。回调执行时再去查当前焦点窗口，可能会把结果发到用户刚切换过去的窗口。

## 线程管理

桌面原生宿主里，TSX 执行、Rust 异步任务轮询、后台计算和平台窗口操作有各自的执行位置。把函数写成 `async fn` 后，其中一段持续运算的循环仍会占用轮询它的线程。

| 执行位置 | 放什么工作 | 怎样拿回结果 |
| --- | --- | --- |
| NSH 引擎线程 | TSX 事件，短同步函数，Rust 任务中的状态访问、回调投递 | 直接更新状态。异步等待使用 `timer(...).await` 或异步 I/O |
| `blocking(move \|\| ...)` | 同步文件读取、编码、解析等阻塞工作 | 移入自有数据，等待句柄，先处理任务执行错误，再处理业务结果 |
| `background(async move { ... })` | 需要在原生运行时工作线程执行的 `Send` future | 在引擎任务中等待句柄，取回可跨线程的结果 |
| 平台主线程 | 必须由系统 UI 线程调用的原生 API | 异步任务用 `run_on_main_thread(f).await`，带上下文的模块函数用 `cx.run_on_main_thread(f)`，取回值后再更新界面 |

`blocking` 的闭包和返回值需要满足 `Send + 'static`。示例把拥有所有权的 `String` 移进去，带回一个数字。`Instance`、`Callback` 和界面状态留在引擎线程。不要把 `progress.post(...)` 放进工作闭包，也不要在引擎线程中用 `thread::sleep`、阻塞式 `join` 等待任务。

示例为了让取消容易观察，每行等待 300 毫秒并提交一次工作。处理真实的大文件时，先移除演示延时，再按块读取、编码和上报进度。例如每 500 行交给一次 `blocking`，下一块开始前检查取消。块内也需要快速停止时，可让任务和工作线程共享 `Arc<AtomicBool>`，在循环中检查。不要在持有互斥锁或实例借用时等待异步结果。

浏览器里的[文档计数器的 Web 宿主](../cases/web/theme.js)走的是 `host.call → host.js → WebAssembly`。本篇桌面工程从 `app/csv` 直接导入原生模块。NSH 0.11.1 的 `blocking` 和 `background` 只在原生目标提供。迁移到 Web 时，可以复用拆分、转义等纯计算代码，另行安排浏览器端的任务执行方式。

## 从现象定位问题

| 现象 | 先检查哪里 |
| --- | --- |
| 编辑器找不到 `app/csv` | 确认在示例目录执行了 `nsh check`，检查 `rust` 目录、注册路径、生成声明和 `tsconfig.json` 的继承路径 |
| 计数只在第一次显示正确 | 在 JSX 或 `computed` 中调用 `totals()`。检查 Rust 成功分支是否写入相同类型的 `global` |
| 进度到 100% 却显示失败 | 查看最终 Promise 的结果。实际导出还可能在刷新文件或提交时失败 |
| 点击取消后按钮还忙一小段时间 | 查看当前工作块大小与取消检查点。界面等到 Rust 确认停止后才允许下一次提交 |
| 报错实例已释放 | 检查是否在 `cleanup` 中提前调用 `dispose()`，或跨 `await` 保存了借用 |
| 切页后旧回调改掉新界面 | 检查成功、异常、进度和 `finally` 四个位置是否都判断了任务身份，确认加载提示已撤回 |
