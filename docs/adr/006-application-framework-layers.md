# ADR-006：基于 NSH 的跨平台应用框架分层

**状态：已接受 · 2026-12-27**

Maomi 面向两种用法。已有 NSH 应用可以单独使用主题和控件。需要多窗口、模块、后台任务和系统集成的应用，可以交给 Maomi 管理启动、运行和退出。桌面是完整场景，Web 和移动端按能力选择呈现方式。

[Signal-First MVVM-lite](../02-architecture.md) 继续约束业务模块内部的页面、Store 和领域规则。本文讨论框架内部的依赖方向，以及应用、窗口和页面各自拥有的资源。

## 从一个场景划边界

用户在订单页启动导出，随后关掉订单窗口。导出完成后，用户点击系统通知，回到对应工作区查看文件。

| 决定 | 归属 |
| --- | --- |
| 关窗后是否继续导出，点击通知打开哪张订单 | 订单模块在启动任务时选择作用域，注册打开订单的命令 |
| 任务进度、取消和最终结果 | 应用级任务中心。执行器可以是 TS，也可以接入 [Rust 任务](../rust-interop.md) |
| 何时静默、隐藏正文或撤回同 ID 的旧通知 | 通知策略服务，读取应用提供的偏好 |
| 权限、系统投递、点击回调、窗口激活 | NSH 平台适配器 |
| 定位已有工作区或新建窗口，再调用目标窗口的路由 | 应用装配层调用窗口管理器和已注册的命令 |
| 进度条、窗口内消息、详情页 | 当前窗口的 UI，挂载时读取任务状态 |

若导出只服务于编辑预览，就把任务交给页面，页面销毁时取消。两种用法共用执行器。后台回调持有任务 ID 和业务标识，避免长期引用已经卸载的页面、窗口句柄或反馈队列。

## 源码依赖

箭头表示主要源码依赖。图中各目录统一从现有包发布。各层都可以直接使用 NSH 的响应式原语。

```mermaid
flowchart TD
    App["业务应用 / 工作台"] --> Shell["shell · 应用装配与窗口呈现"]
    App --> UI["ui · 设计系统与组件"]
    App --> Runtime["runtime · 应用运行时"]
    Shell --> UI
    Shell --> Runtime
    Shell --> Platform["platform · 系统适配"]
    Runtime --> Foundation["foundation · 共享契约与基础原语"]
    Platform --> Foundation
    UI --> Foundation
    UI -. 窗口尺寸与面板偏好 .-> Platform
    Foundation --> Signals["NSH 响应式原语"]
    UI --> Views["NSH 视图与原生控件"]
    Platform --> OS["NSH 系统 API / Rust 能力"]
```

| 边界 | 应放入的实现 | 约束 |
| --- | --- | --- |
| `foundation/` | 可桥接的 Context、释放协议、能力结果、国际化格式化、少量跨层接口 | 仅提取有明确使用者的共用部分。可以用 NSH 的 signal、computed、cleanup |
| `runtime/` | 模块启动与回滚、服务作用域、命令执行、任务、路由历史和守卫、窗口关系和结果、持久化策略 | 接收所需的窄接口。核心逻辑可在无窗口的测试里运行 |
| `platform/` | NSH 通知、文件选择、存储、托盘、全局快捷键、窗口操作、URL 事件、Android 返回键 | 对接宿主、探测能力、规范错误、返回释放函数。平台差异集中到具体能力 |
| `ui/` | 主题、样式、动效、布局、控件、表单、数据展示、窗口内反馈与浮层 | 直接使用 NSH 视图和控件。按钮只需命令的可执行状态与执行函数，文件上传只需选取文件的能力 |
| `shell/` | ApplicationProvider、RouterView、WindowManagerProvider、CustomWindow、平台事件绑定及降级呈现 | 把运行时实例、适配器和 UI 接在一起。提供默认装配，也支持应用自行组合 |

工作台的侧边栏、底栏切换阈值、订单菜单和设置页离开确认留在 [src/workbench](../../src/workbench) 的应用、页面及 Store 中。框架提供布局、命令、守卫和对话框机制。编辑器、视频、图表等扩展按需使用 NSH 或 Maomi 公开入口。最新包清单见[按需添加扩展](../packaging.md#按需添加扩展)。

运行时与平台通过注入协作。例如通知策略只需要查询和请求权限、投递、撤回、判断前台状态及请求窗口关注。应用装配时传入同一套通知适配器，测试时传入记录调用的实现。具体服务独有的接口跟随使用方，多个层共同消费的契约才下沉到 foundation。

### 应用作者怎么用

简单页面直接组合控件。完整应用沿用现有的 `createApplication`、`defineModule` 和 Provider。下面省略了业务模块定义，展示应用入口需要做的选择。

```tsx
import { mount } from "nsh";
import { ApplicationProvider, createApplication, RouterView } from "maomi-ui/app";
import { CustomWindow, WindowManagerProvider } from "maomi-ui/platform";
import { orders, settings } from "./modules";

mount(() => {
  const app = createApplication({ modules: [orders, settings], initial: "/orders" });
  return (
    <ApplicationProvider app={app}>
      <WindowManagerProvider>
        <CustomWindow id="main" title="订单工作台">
          <RouterView router={app.router} pages={app.pages} />
        </CustomWindow>
      </WindowManagerProvider>
    </ApplicationProvider>
  );
});
```

这里三个决策分别是加载哪些业务模块、谁管理额外窗口、主窗口如何呈现。只有一页内容时可以直接传入组件。业务模块只注册自己的路由、命令和服务，启动入口负责决定启用哪些系统能力。

## 生命周期是第二条边界

| 所有者 | 持有 | 结束时 |
| --- | --- | --- |
| Application | 模块注册表、单例服务、全局系统事件、窗口注册表、跨窗任务 | 退出检查通过后停止接收激活事件，关闭窗口，逆序释放模块和服务 |
| Window | 窗口服务、独立导航历史、局部命令、焦点、Overlay、Feedback | 先检查整棵待关闭窗口树的守卫。全部通过后从子到父释放，完成每个等待中的结果 |
| Page 实例 | 页面服务、表单草稿、局部订阅、页面任务 | 缓存时暂停前台交互，恢复时复用实例，淘汰或销毁时释放 |
| Component | 输入临时状态、局部动画、短期订阅 | 跟随 NSH owner 清理 |

应用退出也分检查和提交两步。任一守卫拒绝时，窗口、服务和事件订阅都应继续工作。宿主强制关闭时走幂等清理路径。退出前需要等待的写入放在可等待的退出流程中。

**主窗口兼容。** `createApplication` 创建主路由 `app.router`，`ServiceRoot` 创建默认窗口作用域。无父窗口的 `id="main"` 复用该作用域。嵌入模式也可直接使用。新增独立工作区按需创建自己的 Router，普通确认窗只创建局部作用域。既有命令显式调用 `app.router` 时仍以主窗口为目标。

**跨窗共享。** 同一运行时内，主题、语言、应用服务及显式标记为可共享的上下文可以经 ContextBridge 传递。目标窗口重新建立窗口服务和反馈队列。需要独立导航的工作区覆盖来源 Router，依赖来源路由的既有弹窗可继续继承。持久化会话和外部激活只使用校验过的可序列化数据。这一约定细化了 [ADR-004](004-environment-context-i18n.md) 和 [ADR-005](005-overlay-and-window.md) 的适用范围。

## 从公开入口追踪一次调用

### 导航与生命周期

[路由运行时](../../src/framework/runtime/router.ts) 负责解析、历史和守卫，与深链共用 [query](../../src/framework/foundation/query.ts)。[RouterView](../../src/framework/shell/router-view.tsx) 负责挂载页面、缓存、过渡和页面服务作用域。Android 返回时，仅当前活跃且能后退的视图消费事件。异步守卫拒绝时继续停留在当前页面。[RouterHost](../../src/framework/shell/router-host.ts) 协调浏览器地址、启动链接和持久化历史，原生事件由 [navigation](../../src/framework/platform/navigation.ts) 提供。

[应用事件](../../src/framework/platform/lifecycle.ts) 绑定宿主退出请求、重开、URL、文件和窗口变化。应用通过 `onBeforeExit` 提供退出决定，异步决定仍在等待时复用该次处理。应用需要保存的数据应在批准退出前完成写入。[运行时](../../src/framework/runtime/lifecycle.ts) 根据前后台、页面可见性和 owner 销毁决定进入、暂停、恢复和释放的顺序。[生命周期 Hook](../../src/framework/shell/lifecycle.ts) 负责把它们连接到当前组件和诊断记录。

### 系统能力

[平台服务](../../src/framework/platform/services.ts) 解析适配器，应用通过 `PlatformServicesProvider` 向子树提供实例。通知权限检查、授权、投递、撤回和点击订阅使用同一实例，静默和隐私偏好由 [通知策略](../../src/framework/runtime/desktop-notifications.ts) 处理。[文件上传](../../src/framework/shell/file-upload.tsx) 区分取消、拒绝和失败，取消选择保留已有文件。网格的框架复制方法走注入的剪贴板，原生表格内部快捷键由宿主处理。

独立挂载布局、浮层和反馈时也需要当前窗口的实际尺寸，带 `persistKey` 的面板还要读写偏好。UI 到平台的直接依赖限定为 [viewport](../../src/framework/platform/viewport.ts) 与 [storage](../../src/framework/platform/storage.ts) 两个小模块。前者读取当前窗口，后者优先使用上下文中的存储，缺省使用 NSH Storage。两者都可以在应用 Provider 外使用。

### 窗口和会话

[窗口注册表](../../src/framework/runtime/windows.ts) 管理身份、父子关系、守卫、结果和会话数据。关窗先检查整棵子树，任一守卫拒绝即保留全部窗口。强制关闭时，挂起的决定失效，原窗口的结果只完成一次。恢复时仅处理已注册、声明了 `restore` 且通过参数校验的非模态窗口，等待父窗口就绪后再恢复子窗口。

[窗口装配](../../src/framework/shell/window-manager.tsx) 保存渲染函数和 Context 快照，选择原生 Window 或 Dialog 呈现。声明 `requireNative: true` 的任务在缺少独立窗口能力时抛出 `UnsupportedWindowError`，会话恢复时跳过此类记录。创建管理器时捕获存储，使用自定义存储时在对应 Provider 的子组件内创建。

WindowAdapter、useWindowOpener、CustomWindow 和受管窗口复用 [WindowContent](../../src/framework/shell/window-content.tsx)，各自拥有窗口作用域、反馈队列和浮层。WindowAdapter 和 CustomWindow 收到正常关闭请求时，先检查包含显式中间窗口在内的受管后代。强制销毁时按子窗优先的顺序结束等待中的结果。窗口查询和聚焦由 [windows](../../src/framework/platform/windows.ts) 对接宿主。

### 工作台

[工作台入口](../../src/App.tsx) 用 `defineModule` 注册工作区、订单与设置模块。设置和订单 Store 通过服务令牌获取。设置恢复、语言切换、通知点击与侧边栏共用应用运行时。切换页面时，路由守卫通过同一份设置草稿判断是否需要弹出离开确认。嵌入页面沿用宿主窗口，独立运行时启用协议和主窗口激活。

## 发布和验收

[包清单](../../src/framework/nsh.json) 保留 `maomi-ui`、`maomi-ui/platform`、`maomi-ui/experimental`，并提供 `maomi-ui/app` 和 `maomi-ui/runtime`。调用方式见[接入文档](../packaging.md)。[脚手架](../../scripts/create-app.mjs) 和[打包验证](../../scripts/verify-package.ps1) 共用 [复制逻辑](../../scripts/copy-framework.mjs)，按[文件清单](../../scripts/framework-files.json) 保留相对路径。

- `node scripts/check-layers.mjs` 检查静态依赖、重导出、环路和清单完整性，类型引用单独计数。
- `./scripts/verify.ps1 -Targets headless,windows,web` 检查类型、Release 构建和整套回归。[多窗口测试](../../tests/window-runtime.test.tsx) 覆盖主窗服务复用、子窗口独立导航和会话存储。
- `./scripts/verify-package.ps1 -Targets headless,windows,web -Extensions` 检查独立消费项目、扩展和旧入口。
- `nsh test --target android tests/android-back.test.tsx` 验证返回操作触发守卫后，拒绝和确认两条路径各生效一次。系统通知的真实投递和点击回到目标窗口仍需分平台验收。
