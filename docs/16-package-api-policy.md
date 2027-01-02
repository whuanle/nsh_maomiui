# 包架构、设计套件与 API 兼容策略

当前预览版面向 NSH 0.11.1，包含一个核心包和八个可选扩展。应用按场景选择安装包，再按需要导入模块。默认控件、主题、基础动效和应用框架随核心交付。下表列出工作区版本，线上安装命令及已发布版本见[安装和迁移](packaging.md)。

## 怎样选包

| 安装包 | 工作区版本 | 公开入口和使用场景 |
| --- | --- | --- |
| `maomi-ui` | 0.1.0-preview.7 | 根入口提供默认 UI 和主题。`/app` 负责装配，`/runtime` 提供无界面运行时，`/platform` 对接宿主，`/emoji` 提供表情选择器，`/experimental` 收纳实验 API |
| `maomi-ui-designs` | 0.1.0-preview.7 | 根入口提供通用复合组件、交互和过渡。`/desktop`、`/glass`、`/fade`、`/aurora`、`/paper` 按系列选用 |
| `maomi-ui-editor` | 0.1.0-preview.7 | 根入口负责代码编辑、[工具栏](editor-toolbar.md)与差异对比，`/rich` 编辑富文本，`/view` 阅读文档 |
| `maomi-ui-chat` | 0.1.0-preview.7 | 根入口提供默认聊天界面，`/runtime` 绑定 NSH 会话，`/ai`、`/protocols`、`/storage` 供自定义界面使用 |
| `maomi-ui-plot` | 0.1.0-preview.7 | 图表，共享应用的主题和语言 |
| `maomi-ui-video` | 0.1.0-preview.7 | 视频播放 |
| `maomi-ui-shader` | 0.1.0-preview.7 | 着色器与能力探测 |
| `maomi-ui-webview` | 0.1.0-preview.7 | 内嵌网页与文档通信，`/browser` 提供标签栏、地址栏、网页视口和多标签控制器，`/bridge` 提供内置页面与宿主的双向命令 |
| `maomi-ui-terminal` | 0.1.0-preview.7 | 终端 |

子入口随所属包安装。例如只读文档应用声明主包与编辑器包，代码只导入 `maomi-ui-editor/view`。自绘聊天界面也可以只导入 `maomi-ui-chat/ai`。安装清单决定有哪些源文件，实际导入影响 Release 中的 JS，原生宿主功能还取决于目标平台与构建配置。三者要分别验证。

## 依赖与职责

```text
消费应用 ────→ maomi-ui
    └──────→ 按需选择的扩展 ────→ 同一份 maomi-ui
```

每个官方扩展精确依赖同一版本的核心，扩展之间由应用组合。主包不导入任何扩展。开发工作台覆盖全部包，普通项目只声明实际需要的包。源码位置与导入名由各自的 `nsh.json` 关联，消费端通过公开入口共享上下文和服务标识，避免从相对路径再次加载实现。

[核心分层](adr/006-application-framework-layers.md)在一个包内完成。共享契约放在 `foundation`，可独立测试的状态与策略放在 `runtime`，宿主访问放在 `platform`，交互和绘制放在 `ui`，最后由 `shell` 按生命周期装配和释放。业务规则留在应用。平台控件按需探测能力，使用 `PlatformGate` 等机制处理等待与降级。

## 从单个组件到整套设计

套件由复用场景命名。一个套件可以只提供专用组件、只给已有控件配置效果，或同时提供两者。内置系列集中维护在设计集，第三方只依赖主包即可实现 [DesignKit](../src/framework/ui/design/theme.ts)。引用模块不会全局改写默认控件。

下面的工具页只在局部启用桌面样式、玻璃弹窗和淡入淡出。页面外的按钮继续使用原有配置。若只需要启动器，直接使用 `ToolLauncher` 即可。

```tsx
import { Button, Dialog, ThemeProvider, type DesignKit } from "maomi-ui";
import { ToolLauncher, desktopTools } from "maomi-ui-designs/desktop";
import { liquidGlass } from "maomi-ui-designs/glass";
import { softFade } from "maomi-ui-designs/fade";

const quickControls: DesignKit = {
  name: "quick-controls",
  transitions: { control: 90 },
};

export function Tools(props: { open: boolean; show: () => void; close: () => void }) {
  return (
    <ThemeProvider kits={[desktopTools, liquidGlass, softFade, quickControls]}>
      <ToolLauncher items={[{ key: "preview", label: "预览" }]} onLaunch={props.show} />
      <Button label="打开" onPress={props.show} />
      <Dialog open={props.open} title="预览" onCancel={props.close} />
    </ThemeProvider>
  );
}
```

在仓库运行 `nsh run cases/kits-case.tsx` 体验[完整工具箱](../cases/kits.tsx)。上例额外加了一个应用自定义套件，只把控件过渡改为 90 毫秒，页面和弹窗沿用 `softFade`。

| 机制 | 合并规则 |
| --- | --- |
| `components` | 从外层到内层，在同一层依次应用主题、按数组顺序排列的套件、显式组件样式，最后应用实例上的类。高对比度下跳过套件样式 |
| `templates` | Button、Switch、Dialog 可替换内部内容。同名模板以后者为准，本层显式模板优先。原控件保留事件、焦点与无障碍语义，模板自行处理材质降级 |
| `transitions` | 逐字段覆盖页面、弹窗、进退场和控件过渡。实例传入的预设和时长优先，减少动态效果设置优先级最高 |

`kits` 支持运行时切换。先用 `excludeKits` 按名称排除继承项，或用 `inheritKits={false}` 清空继承套件，然后安装本层套件。同名套件由最后一项整体替换。显式样式、模板和基础主题保留。运行中切换配色、形状和图标时，使用响应式 `components` 或设计集的 `DesignProvider design={...}`。单个组件切换、分组出入场等场景见[动效指南](motion.md)。

## 新能力怎么落地

1. 同一操作的不同反馈先考虑已有组件的变体。可复用的一组样式与交互在 `src/extensions/designs/collections` 增加系列入口。独立结构和专用参数留在系列内部，通用行为下沉到共享模块。系列之间互不导入。
2. 一组能力需要单独选装、独立发版或引入大型资源时，再评估独立扩展。不同渲染方式、技术名称和模块目录本身无需增加包。详见[设计集决策](adr/008-design-extensions.md)和[分包决策](adr/009-package-boundaries.md)。
3. 在所属包的 `nsh.json` 声明公开入口。同步[核心文件清单](../scripts/framework-files.json)或[扩展清单](../scripts/extensions.psd1)，补上工作台示例、交互测试和解压后的独立消费测试。
4. 运行 `node scripts/check-layers.mjs` 和 `./scripts/verify-package.ps1 -Extensions -Targets headless,windows,web`。检查依赖锁、单装、共存和产物裁剪。默认界面与无界面引擎还可用 `./scripts/verify-ai.ps1 -Targets headless,windows,web -Rust` 验证。

## 从旧预览版迁移

本轮预览包调整涉及导入路径变更。把表情改到 `maomi-ui/emoji`，富文本和文档改到编辑器的 `/rich`、`/view`，独立 AI 改到聊天包的 `/ai` 等入口。早期本地 widgets、motion、glass 的公共能力移至设计集根入口，玻璃控件从 `maomi-ui-designs/glass` 导入。按[迁移表](packaging.md#从独立包迁移到合并版)同时更新依赖与源码，运行 `nsh check` 核对锁文件。兼容归档用于旧主包入口，不能解析已移除的独立包名。

## 导出策略

- 根入口只导出稳定公开 API。
- Experimental 可以通过子入口导出，不进入稳定根入口。
- Platform-specific 不伪装成同构 API；导入时应暴露能力缺失或明确平台条件。
- 原生类型在包装时可重导出，但框架不将原生私有 Prop 整体透传为稳定 API。
- 废弃 API 必须保留至少一个 minor 周期，并提供迁移示例。

## 版本策略

以 [maomi-ui 的清单](../src/framework/nsh.json) 为基准。核心使用 `X.Y.0-预发布标识`，第三位固定为 0。核心在同一条版本线上修订时递增预发布序号，例如从 `0.1.0-preview.6` 到 `0.1.0-preview.7`。切换到下一条版本线时可以从 `0.2.0-preview.1` 开始。

子包使用 `X.Y.Z-预发布标识`，第三位可独立递增。建议沿用核心的主、次版本，硬性下限是子包的完整版本号大于或等于核心。先比较三个数字，再按 SemVer 顺序比较预发布标识。两个包的版本号可以不同，子包的 `dependencies.maomi-ui` 仍须精确锁定所适配的核心版本。

以核心 `0.1.0-preview.6` 为例，以下子包都依赖 `"maomi-ui": "=0.1.0-preview.6"`。

| 子包版本 | 检查结果 | 原因 |
| --- | --- | --- |
| `0.1.0-preview.6` | 通过 | 和核心同步 |
| `0.1.0-preview.10` | 通过 | 预发布序号 10 大于 6 |
| `0.1.1-preview.1` | 通过 | 子包独立修订，第三位已经更高 |
| `0.1.0-preview.5` | 拒绝 | 预发布序号低于核心 |
| `0.0.9-rc.1` | 拒绝 | 次版本低于核心 |

核心升级后逐一核对子包。若子包的新版本仍低于核心，至少升到核心版本。若只更新部分子包，其他子包可以保持原版本。已经发布过的包修改依赖后，重新发布时应使用未占用的新版本号。

1. 修改涉及的包清单，更新根工程和相关示例中的依赖版本。分别执行 `nsh check` 刷新对应的 `nsh.lock`。
2. 执行 `node --test tests/package-versions.test.mjs` 和 `node scripts/check-layers.mjs`，检查格式、版本下限、精确依赖与消费方清单。
3. ZIP 验证和 Cargo 发布预检共用这套检查。实际发版前核对线上可用版本，线上安装示例只填写已发布的版本。

该规则仅用于核心和官方扩展。工作台、示例应用、NSH 宿主及历史兼容归档有各自的版本。公开 API 的兼容要求见下文。

## API兼容规则

以下变化视为破坏：

- 将受控 prop 改为非受控或反之
- 将 `onChange` 参数从值改为事件对象
- 将空值语义从 `null` 改为 `undefined`
- 删除关闭原因、选择原因或事件字段
- 改变状态优先级或键盘激活时机
- 改变主题 token 名称或默认含义
- 改变稳定组件的默认尺寸或密度

以下变化通常非破坏：

- 新增可选 prop
- 新增可选回调
- 新增可选子组件
- 新增新的 theme 映射
- 为已有组件补充平台适配
- 修复同一语义下的状态和无障碍问题

## 废弃流程

废弃一个 API 时：

1. 在类型中标记 deprecated，并说明替代 API。
2. 在文档中标记迁移版本和删除版本。
3. 保持运行时行为至少一个 minor 周期。
4. 发出诊断 warning，但不得影响无调试模式或生产构建。
5. 发布迁移脚本或 codemod 时给出精确替换规则。
