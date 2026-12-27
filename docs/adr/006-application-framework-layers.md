# ADR-006：基于 NSH 的跨平台应用框架分层

**状态：提议中 · 2026-12-27**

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

箭头表示主要源码依赖。图中的目录是建议的内部边界，统一从现有包发布。各层都可以直接使用 NSH 的响应式原语。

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

工作台的侧边栏、底栏切换阈值、订单菜单、设置页离开确认留在 `src/application`、`src/pages` 和业务 Store。框架提供布局、命令、守卫和对话框机制。编辑器、视频、图表等九个扩展沿用独立包，按需使用 NSH 或 Maomi 公开入口。

运行时与平台通过注入协作。例如通知策略只需要查询和请求权限、投递、撤回、判断前台状态及请求窗口关注。应用装配时传入同一套通知适配器，测试时传入记录调用的实现。具体服务独有的接口跟随使用方，多个层共同消费的契约才下沉到 foundation。

### 应用作者怎么用

简单页面直接组合控件。完整应用沿用现有的 `createApplication`、`defineModule` 和 Provider。下面省略了业务模块定义，展示应用入口需要做的选择。

```tsx
import { mount } from "nsh";
import { ApplicationProvider, createApplication, RouterView } from "maomi-ui";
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

**主窗口兼容。** 当前 `createApplication` 创建一个 `app.router`，`ServiceRoot` 也会创建默认窗口作用域。建议将它们定义为默认主窗口的导航和服务。显式挂载主窗口时复用这一对实例，嵌入模式也可直接使用。新增独立工作区按需创建自己的 Router，普通确认窗只创建局部作用域。既有命令显式调用 `app.router` 时仍以主窗口为目标。

**跨窗共享。** 同一运行时内，主题、语言、应用服务及显式标记为可共享的上下文可以经 ContextBridge 传递。目标窗口重新建立窗口服务和反馈队列。需要独立导航的工作区覆盖来源 Router，依赖来源路由的既有弹窗可继续继承。持久化会话和外部激活只使用校验过的可序列化数据。这一约定细化了 [ADR-004](004-environment-context-i18n.md) 和 [ADR-005](005-overlay-and-window.md) 的适用范围。

## 现有代码怎么拆

### 1. 先以路由验证边界

当前 [router.tsx](../../src/framework/router.tsx) 同时实现路径解析、历史、守卫、页面挂载、动画和 Android 返回键。[app-links.ts](../../src/framework/app-links.ts) 为复用 `parseQuery` 引用了整个路由模块。

- 把路径解析、`createRouter`、历史快照和守卫提到独立的 TS 模块。链接解析和路由匹配直接复用解析函数。
- `RouterView`、缓存页面、过渡动画和页面服务边界归 shell。平台层提供返回键和 URL 订阅，shell 决定当前可见页面是否消费事件。
- 原入口转导出。用现有路由和导航状态测试检查异步守卫竞争、返回、深链白名单以及启动链接优先于较晚完成的历史恢复。

### 2. 打通系统能力的注入路径

[platform-services.ts](../../src/framework/platform-services.ts) 已有 `PlatformAdapters`、`Capability` 和 `PlatformResult`。[desktop-notifications.ts](../../src/framework/desktop-notifications.ts) 已有可注入的策略函数，其 Hook 又直接绑定了 NSH 通知。[FileUpload](../../src/framework/file-upload.tsx) 直接调用 Picker，窗口会话直接调用 Storage。

把默认 NSH 实现和注入实现放在同一解析入口。按能力提供小接口，保留独立使用组件时的默认实现。服务统一区分不支持、未授权、暂不可用、取消和失败。授权提示由用户动作触发。通知的静默、前台抑制和已提交等业务结果继续由通知策略表达。验证替换适配器后，权限检查、实际投递和事件订阅使用同一实例，用户取消文件选择时保持表单原值。

### 3. 拆开窗口管理和呈现

以下三个模块形成了运行时引用环。

```text
composites.tsx → window-adapter.tsx → overlay-manager.tsx → composites.tsx
```

第一条边来自 WindowAdapter 转导出。由公开的 `maomi-ui/platform` 直接导出适配器，核对内部引用后移除组合控件中的转导出。类型引用单独检查，例如 `component-styles.ts` 的 `typeof import(...)` 属于类型推导。

将 [window-manager.tsx](../../src/framework/window-manager.tsx) 的窗口身份、父子关系、关闭守卫、结果和会话校验放入运行时。shell 保存渲染函数和 Context 快照，并为 WindowAdapter、CustomWindow 和受管窗口复用同一个窗口内容根。桌面用原生 Window，无独立窗口能力时可将确认任务呈现为 Dialog。依赖独立窗口语义的任务向调用者报告能力缺失，由业务选择替代流程。

### 4. 用工作台验证完整应用启动

[工作台入口](../../src/App.tsx) 手工创建 Store、环境、路由绑定和通知。[应用模块](../../src/framework/application-modules.tsx) 已有注册、懒加载、启动回滚和 Provider。先把设置页接到同一个应用运行时，让工作台和模块共用主路由、语言源和服务根。验证未保存设置的离开确认，随后接入订单模块和通知点击。小型应用仍可直接挂载控件。

## 发布和验收

现有 [包清单](../../src/framework/nsh.json) 的 `maomi-ui`、`maomi-ui/platform`、`maomi-ui/experimental` 继续作为兼容入口。目录名与公开 API 分开演进。需要单独消费运行时或装配层时，再增加子入口。独立版本、额外原生依赖或可测量的构建成本可以作为拆包依据。

第一轮可在平铺目录内提取模块。迁入子目录前，要让 [脚手架](../../scripts/create-app.mjs) 和 [打包验证](../../scripts/verify-package.ps1) 按 [文件白名单](../../scripts/framework-files.json) 保留相对路径。当前脚手架只接受文件名，打包脚本复制到同一个目录。

迁移时用以下场景判断边界是否成立。

- **依赖检查**。对运行时 import 和转导出检查环路及跨层引用，单独报告类型依赖。禁止框架反向引用工作台或扩展实现。
- **最小消费工程**。从归档生成并运行 minimal 和 workbench，验证旧入口和可选扩展。单用按钮时无需创建应用、注册托盘或监听系统通知。
- **多窗口**。两个工作区共享账户，导航、反馈和页面服务各自独立。关闭一个窗口后，另一个窗口仍可操作。子窗拒绝关闭时保留整棵窗口树。
- **跨端**。桌面验证通知激活与窗口聚焦，Web 验证地址历史和对话框降级，Android 验证返回键遇到页面守卫时只处理一次。用可替换适配器覆盖权限和失败路径。
