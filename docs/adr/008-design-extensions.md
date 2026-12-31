# ADR-008 Maomi 设计集与系列命名

## 一个安装包，按套件或系列提供入口

Maomi UI 核心保留默认 UI、主题和基础动效。应用选择安装 `maomi-ui-designs` 后，可以直接使用一个按钮，也可以选用整套设计。安装包名表达用途，套件名描述应用场景、视觉风格或交互方式，组件名说明用户能用它做什么。

| 公开入口 | 用途 | 示例 |
| --- | --- | --- |
| `maomi-ui-designs` | 跨系列复用的组件、交互行为和过渡 | LikeButton、Loader、MotionSwitch、useLike、DesignProvider |
| `maomi-ui-designs/aurora` | 极光系列 | 深色圆角、薄荷色图标和粒子反馈 |
| `maomi-ui-designs/paper` | 纸墨系列 | 暖色纸面、直角边框和回弹反馈 |
| `maomi-ui-designs/desktop` | 个人桌面工具 | ToolLauncher 和 desktopTools，提供搜索、键盘提交和工具选择 |
| `maomi-ui-designs/glass` | 玻璃系列 | 专用 GlassSurface、GlassDock，或为原有 Dialog 启用 liquidGlass |
| `maomi-ui-designs/fade` | 淡入淡出 | softFade 为现有页面、弹窗和可见性过渡提供默认值 |

```tsx
import { DesignProvider, LikeButton } from "maomi-ui-designs";
import { paper } from "maomi-ui-designs/paper";
import { GlassSurface } from "maomi-ui-designs/glass";

export function ReadingCard() {
  return (
    <DesignProvider design={paper}>
      <GlassSurface tone="light" style={{ padding: 16 }}>
        <LikeButton count={128} />
      </GlassSurface>
    </DesignProvider>
  );
}
```

`DesignProvider` 通过核心的 `ThemeProvider` 传递局部样式，同时为复合组件提供默认参数和图标。它不替换整棵组件树。高对比度模式跳过局部视觉预设。玻璃系列有自己的结构、材质和交互，可以独立使用，也可以像上例那样承载其他系列的内容。

## 套件怎样影响核心 UI

依赖方向为应用 → 套件 → 主包。主包提供 `DesignKit` 契约和 `ThemeProvider`，无需知道桌面工具、液态玻璃或任何具体套件。第三方只依赖主包即可编写自己的套件。每个套件可以只导出复合组件，也可以导出一份供主包应用的配置，两者可以分别使用。

```tsx
import { Button, Dialog, ThemeProvider } from "maomi-ui";
import { ToolLauncher, desktopTools } from "maomi-ui-designs/desktop";
import { liquidGlass } from "maomi-ui-designs/glass";
import { softFade } from "maomi-ui-designs/fade";

export function Tools(props: { open: boolean; show: () => void; close: () => void }) {
  return (
    <ThemeProvider kits={[desktopTools, liquidGlass, softFade]}>
      <ToolLauncher items={[{ key: "preview", label: "预览" }]} onLaunch={props.show} />
      <Button label="打开" onPress={props.show} />
      <Dialog open={props.open} title="预览" onCancel={props.close} />
    </ThemeProvider>
  );
}
```

- `components` 对现有控件应用样式。规则从外向内叠加，同层按套件顺序合并，再应用本层显式配置和组件实例的类。高对比度下跳过套件样式。
- `templates` 可定制 Button、Switch 和 Dialog 内部内容，焦点、事件与无障碍角色仍由原控件负责。同一个模板由后面的套件覆盖，本层显式模板优先。液态玻璃模板只包裹弹窗内容，保留原有确认操作，材质随宿主能力降级。
- `transitions` 为 RouterView 页面、Dialog、MotionView 以及按钮和开关过渡提供默认值。后面的套件只覆盖自己提供的字段。实例的 preset、animation、transition 和 duration 优先，系统减少动态效果设置优先级最高。
- `kits` 支持运行时切换。先用 `excludeKits` 按名称排除继承项，或用 `inheritKits={false}` 清空继承套件，然后安装本层套件。同名套件由最后一项整体替换。显式样式、模板和基础主题保留。需要动态切换配色与图标时，继续使用可响应更新的 `components` 或 `DesignProvider design={...}`。不要在模块加载时修改全局默认样式。

运行 `nsh run cases/kits-case.tsx`，在[文本工具箱](../../cases/kits.tsx)中切换工具、搜索并查看结果。只需要工具启动器时，直接导入 ToolLauncher，无需启用上述任何配置。

## 收录一个新设计时

先看用户希望复用什么。一个系列可以从单个作品开始，不需要先凑齐按钮、表单和导航。

| 新设计 | 放在哪里 |
| --- | --- |
| 一个有趣的收藏反馈或加载图形 | 若只是同一操作的不同反馈，增加现有组件的变体。通用行为继续共享 |
| 一套统一的配色、形状、图标和响应方式 | 在 `collections/<系列名>.tsx` 导出 `DesignPreset`。参考极光和纸墨 |
| 一组采用特殊结构的组件，例如带机械翻页效果的时钟和计数器 | 在 `collections/<系列名>/` 维护独立组件和类型，从该系列的入口导出。参考玻璃系列 |
| 与多个系列有关的通用机制 | 放在共享模块，例如进退场与切换。只有确定跨系列复用时才提取 |
| 必须引入额外宿主特性、大型资源或需要独立升级 | 单独评估是否建包，避免所有设计集用户承担额外依赖 |

推荐使用稳定、简短的英文系列名，中文名称与检索词放入工作台。渐变、3D、弹簧等技术可作为检索词。升级内部绘制方式无需改变用户的导入路径。独立作品可拥有自己的参数，避免把专用字段都堆到 `DesignPreset` 上。

## 实现边界

- 包根只导出共享能力。系列直接引用共享模块，禁止共享模块导入系列，也禁止系列互相导入。应用层决定组合顺序。
- 每个系列只在 `src/extensions/designs/nsh.json` 中声明公开入口。新增内部文件同步登记到 `scripts/extensions.psd1` 的 `files` 白名单。子入口不会创建独立安装包。
- 新增组件通过 `defineStyledComponent` 使用 `designs.<组件名>` 或带系列名前缀的样式键。可仅导入 `useLike` 或 `useCopy` 自行绘制组件。
- 在工作台登记示例和检索词。使用 `node scripts/check-layers.mjs` 验证依赖方向，使用 `./scripts/verify-package.ps1 -Extensions -Targets headless,windows,web` 验证解压后的独立应用。重点检查单独使用加载器、极光、玻璃、过渡时的构建产物。

[可运行组合示例](../../examples/extensions/designs.tsx) · [风格与交互](../widgets.md) · [组件切换](../motion.md) · [玻璃系列](../glass.md) · [安装与迁移](../packaging.md#视觉扩展本地预览)
