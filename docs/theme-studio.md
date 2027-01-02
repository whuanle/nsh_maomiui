# 主题设计器

## 在 Gallery 里边设计边查看

运行 `nsh run Gallery.tsx`，打开要调试的组件。把鼠标移到标题栏右侧的「主题设计器」，在展开的面板中调整参数。[Gallery](gallery.md) 的标题栏、侧栏、弹窗和组件示例共用当前草稿。改动立即生效，导入时需先查看差异并点击「应用以上方案」。

移开鼠标会收起面板。点击入口可保持展开，方便操作滑块或输入数值。按 Esc、点击关闭按钮或点击面板外部都可收起。再次展开时，之前的选项、撤销记录和待确认的导入都还在。「文件」中可以命名、复制和保存草稿。

标题栏和设计器共用外观、密度和「减少动效」设置。密度随主题保存，外观和「减少动效」是本次运行的显示偏好。浅色和深色各有一套色板，高对比度使用固定配色。示例中明确指定的颜色和变体会保留。修改主题不会改写工程里的 `theme.json`。

## 切换组件风格

| 想做什么 | 操作 | 预期效果 |
| --- | --- | --- |
| 只换控件外观 | 「风格」中选 Maomi、macOS、Fluent、Material、Minimal、Square 或已注册的团队风格 | 保留色板、密度、动作时长、组件族和局部修改。原页面和示例输入保留 |
| 使用一整套主题 | 「颜色」上方的「新建」行选 Material、Fluent、macOS 或 Minimal，窄窗口使用「新建主题」 | 两套色板、尺寸和风格一起切换，设为新的基准。撤销可恢复上一个项目 |
| 统一一组组件 | 在「风格」底部选择组件族，设置圆角、边框、阴影和关联色 | 列出受影响组件和已有例外。单项点 ↺ 清除，整组点「恢复继承」 |
| 为单个控件保留例外 | 「组件」中选择部位和状态，修改需要的属性 | 单项修改优先于组件族。「编辑同族」可直接查看公共设置 |
| 从当前草稿派生 | 「文件」中选择「复制为副本」，修改名称，再导出完整项目或增量 | 副本以复制时的草稿为基准。原有撤销记录仍在 |

工作空间示例可输入名称、选择同步频率和切换备份。输入框下方通过 `useStyleTrace` 列出示例命中的样式层。打开「胶囊主按钮」，观察主按钮与还原按钮的区别。点「编辑示例卡片」可修改通过扩展接口注册的 `SettingsGroup`。

macOS 的[组件规则和配色](../src/framework/ui/design/macos.tsx)涵盖 64 个内置组件。标准密度下，常规按钮、单行输入框和下拉框高 24 点，开关为 54 × 24 点。开关滑块两端各留 2 点，多行输入框按行数排版。普通下拉框有上下双箭头，可输入的组合框有独立的展开按钮。传入自定义 `suffix` 时，组合框保留该内容。标题栏设计器也使用这组基础控件，组件族和局部覆盖仅应用于示例与 Gallery 页面。

输入框和常规按钮使用全局圆角，弹窗默认 16 像素，菜单面板默认 11 像素。切换明暗会改用对应的语义色。高对比度暂停视觉风格和自定义模板，切回后重新应用。窗口控件模板只装饰应用绘制的标题栏，原生按钮动作、输入、焦点、键盘操作和弹窗关闭仍由控件宿主管理。系统文件选择器及系统提供的窗口装饰由平台绘制。

### Material Design 3

在「颜色」里新建 Material 主题，载入浅色和深色基准色板。只想用当前配色看 Material 控件时，在「风格」中选 Material。点进「工作空间」的名称框，清空文字后移开焦点，再次点入可观察标签上浮和底线加粗。展开同步频率，选项会从字段边缘弹出。

Material 的[组件规则和配色](../src/framework/ui/design/material.tsx)覆盖 64 个内置组件。默认宽松密度下，常规按钮高 40 个逻辑像素，单行输入框和下拉框高 56，开关为 52 × 32，滑块直径随开关状态从 16 变为 24。带 `label` 的普通文本框使用填充背景和底线，设置 `variant="outlined"` 可使用带标签缺口的描边。搜索框使用独立的圆角样式。

尺寸和状态对照了 Google Material Web 的[按钮](https://material-web.dev/components/button/)、[文本框](https://material-web.dev/components/text-field/)、[下拉框](https://material-web.dev/components/select/)和[开关](https://material-web.dev/components/switch/)。文字沿用平台字体。高对比度模式会暂停风格模板，并保留正在编辑的内容。

### Windows 11 与 Fluent

在标题栏展开主题设计器，进入「颜色」，新建 Fluent 主题。要沿用现有主色，只需到「风格」选择 Fluent。切换后可以在「工作空间」中输入文字、展开选项、用方向键选中一项并按回车，或在侧栏打开 Dialog 查看确认操作。

Fluent 的[组件规则和配色](../src/framework/ui/design/fluent.tsx)覆盖 64 个内置组件。标准密度下，常规按钮、输入框和下拉框高 32 个逻辑像素，紧凑密度下为 24。预设的控件圆角为 4，弹窗圆角为 8。输入框获得焦点时，底边加粗并切换为主色。开关轨道为 40 × 20，滑块在悬停时放大。高对比度模式会暂停风格模板。

尺寸与状态参考微软的 [Windows 11 几何规范](https://learn.microsoft.com/windows/apps/design/signature-experiences/geometry)、[WinUI 控件模板](https://github.com/microsoft/microsoft-ui-xaml/tree/main/controls/dev/CommonStyles)、[ComboBox](https://github.com/microsoft/microsoft-ui-xaml/blob/main/controls/dev/ComboBox/ComboBox_themeresources.xaml) 和[紧凑密度资源](https://github.com/microsoft/microsoft-ui-xaml/blob/main/controls/dev/dll/DensityStyles/Compact.xaml)。Maomi 保留宿主的输入、焦点和窗口行为。系统字体、缩放与窗口装饰会随平台变化。

## 从主色生成浅色和深色

1. 在「颜色」里选「均衡」「鲜明」或「柔和」。点「松绿」等六个色系中的任意一个，即可生成新色板。也可以点主色色块，用取色器或十六进制输入框调色，再点「主色一键配色」。当前模式保留你选的主色，另一套会适配明暗背景。
2. 点上方的「浅色」或「深色」预览整页。开启「明暗双套」时，一键配色和对比度修复同时作用于两套，关闭后只处理当前模式。手动调色始终只改当前模式。「撤销」可以一次退回整次配色。
3. 全局色板每套有 24 个色块，包含背景、各类文字、卡片、浮层、交互状态、边框、焦点环和五个图表色。悬停查看名称和色值，点击即可编辑。要保留某个值，选中后点「锁色」。锁定只约束自动配色和修复，按明暗模式分别记录，本次运行有效。
4. 展开「文字对比度」，左右两列分别显示浅色和深色下 8 组文字与背景的对比度。点数值可直接编辑对应的文字色。「修复低对比」只调整对比度低于 4.5∶1 的未锁定文字。背景透明时按当前模式的画布估算，图片和玻璃背景需要在实际页面检查。

一键配色保留圆角、排版、动效、组件覆盖和项目自定义变量。「新建」行的「默认」、Fluent、macOS、Material 和 Minimal 会载入整套主题并切换基准。

## 让组件跟随全局色板

Gallery 的「组件」页支持搜索 [64 个内置组件的 282 个部位](../src/framework/ui/design/style-parts.ts)，还会显示已注册的业务组件。例如打开 Switch，保持「跟随示例」开启，在「轨道」中选「勾选背景」，将其关联到 `primary`。然后把「滑块」设为固定颜色。再换一个色系，选中的轨道跟随主色，滑块保留原色。

手动切换到其他组件会暂停跟随。重新打开「跟随示例」即可回到当前示例。可以在「已修改」中查看改动过的组件。按部位调整交互状态、边框、圆角、内边距、阴影、字号和字重。「清除」移除当前颜色覆盖，「重置组件」移除该组件的所有覆盖。高对比度预览暂停自定义颜色。

## 独立启动与打包

Maomi Theme Studio 是独立桌面应用。macOS 打开 `Maomi Theme Studio.app`。Windows 解压整个便携包，双击 `Maomi Theme Studio.exe`，保留同目录下的运行时和资源。两者都直接进入编辑器，无需启动 Gallery 或安装开发工具。

从源码运行时，在仓库根目录执行 `nsh run apps/theme-studio`。[应用入口](../apps/theme-studio/App.tsx)使用原生窗口，[独立清单](../apps/theme-studio/nsh.json)指定应用标识 `org.maomi.themestudio`，只依赖 maomi-ui、maomi-ui-designs 和 maomi-ui-shader。选择目标平台执行以下打包命令。macOS 的 `--sign -` 用于本机临时签名。

```sh
nsh package --target macos --sign - -o output/theme-studio/macos apps/theme-studio
nsh package --target windows -o output/theme-studio/windows apps/theme-studio
```

Gallery 使用同一套[编辑器](../apps/theme-studio/theme-studio.tsx)，以当前组件页作为预览。独立版还可以切换预览背景、查看单个组件或并排对照原稿。两个应用各自保存草稿。需要把 Gallery 中的设计继续带到独立版时，在「文件」选择「完整」并导出，再在独立版读取文件、预览替换并确认。

## 从一份已有配置开始

1. 在文件区选「替换」，读取项目的 `theme.json`，看完变更和冲突后应用。替换会以导入结果为新基准。也可以从 Fluent、macOS、Material、Minimal 等预设开始。
2. 在浅色和深色下分别选主色。改全局圆角，然后在组件覆盖中给 Dialog 设另一个值。再改全局值，预览中 Button 跟随改变，Dialog 保留独立值。清除覆盖就恢复继承。试一下 TextField 的错误态与 Button 的禁用态。
3. 在玻璃区为弹窗启用材质，调色调、填充不透明度、模糊、高光与阴影。切换纯色、图片或动态背景。打开弹窗，看清前景文字后，再用动效页更改速度、缓动和进退场时长，重播检查。高对比度会使用实色。减少动态效果时检查最终状态。
4. 在渐变区调整方向、色标位置与透明度。支持线性和径向渐变，接受 2 到 8 个有序色标。切换基准和草稿检查差异，随时撤销、重做或恢复。保存草稿后在相同应用标识下重启可继续编辑。打包应用、测试进程及不同浏览器来源的存储各自独立。
5. 在文件区检查输出内容，复制或保存成文件。导入时「合并」把字段叠加在当前草稿上，保留其他设置和原基准。预览中的冲突表示本地已改过同一字段。预览后继续编辑会使旧确认失效。取消或解析失败时原草稿保持不变。

## 选用文件

| 文件 | 保存的内容 | 接入方式 |
| --- | --- | --- |
| `theme.json` | NSH 色板、主题变量与全局圆角 | 在应用的 `nsh.json` 指定 theme，重启宿主读取该文件 |
| [maomi.json](../examples/theme-studio/maomi.json) | 基础风格标识与版本、组件族、部位覆盖、完整色板、排版、间距、渐变、玻璃与过渡参数 | 用 replace 导入版本 1 的 full 文档 |
| [maomi.patch.json](../examples/theme-studio/maomi.patch.json) | 相对于基准的变更，删除字段用 null，数组整体替换 | 在接收项目的基准上用 merge 应用版本 1 的 patch |

后两种文件交给应用解析。文件只作 JSON 数据读取。文件上限 512 KiB，嵌套深度上限 14，禁止原型键。已知颜色支持六位或八位十六进制以及可解析的 `var(--name)` 引用。版本、循环引用、数值范围、行高、排序和必填字段会经过[校验](../cases/theme-project.ts)。导入已有主题时应先确认自定义变量的类型兼容。读取或写入需要宿主支持所选文件的访问，浏览器可用文本框与复制功能。

## 在另一个应用中验证导出结果

Maomi Theme Preview 是接入示例，仅依赖当前源码的 maomi-ui 与 maomi-ui-designs，两个 JSON 均由设计器实际导出。可换成自己的文件。下列命令从仓库根目录开始。

```sh
cd examples/theme-studio
nsh check
nsh run
```

[示例入口](../examples/theme-studio/App.tsx) 在「合并增量配置」时保留应用原有 company 色值 #204060，「载入完整主题」会去掉这个示例自定义值。两种方式的浅色及深色按钮分别为 #7845c9 和 #57745e，圆角 8 点。玻璃弹窗圆角 9 点。进场时间为 260 ms 除以速度 1.25，得到 208 ms。该时间用于内容动效，系统弹窗外框遵循宿主设置。

迁移到独立项目时，复制 [theme-components.ts](../cases/theme-components.ts)、[theme-project.ts](../cases/theme-project.ts) 和 [project-theme.tsx](../cases/project-theme.tsx) 到项目的 cases 目录。将自己的 `theme.json` 放在上一级作为基准，保留相对路径。按应用内容选择基准，示例补丁基于 macOS 预设。

```tsx
import { importProject, newProject } from "./cases/theme-project";
import { ProjectTheme } from "./cases/project-theme";
import changes from "./maomi.patch.json";

const project = importProject(JSON.stringify(changes), newProject("macos"), "merge");
function Page() {
  return <ProjectTheme project={project} mode="light"><MyForm /></ProjectTheme>;
}
```

组件覆盖保存在 `design.overrides`。主部位直接使用组件名下的字段，其他部位放在 `parts` 中。固定颜色使用十六进制，跟随色板的颜色保存为 `var(--primary)` 等引用。旧版仅含 Button、TextField 和 Dialog 的文件仍可导入。

预览页用 `gradient(project.design)` 绘制渐变背景，接入应用自行决定用作哪一层的 backgroundImage。玻璃弹窗可注入 [GlassLens](../cases/glass-lens.tsx) 并按[宿主能力](glass.md)启用折射。没有 Shader 扩展时仍能读入相同文件并使用普通玻璃背景。项目接入层属于示例代码，未引入额外发布包。

## 在应用里扩展风格

[风格注册表](../src/framework/ui/design/style-registry.ts)使用 `id` 和 `version` 识别风格。应用启动时先注册父风格，然后注册子风格，最后挂载设计器。下例让团队风格继承 macOS，给输入控件增加统一边框，并保留 Select 的菜单和选项样式。

```tsx
import { composeComponentStyles, familyStyles, registerStyle } from "maomi-ui";

const team = { id: "studio", version: 1 };
const unregister = registerStyle({
  ...team, label: "Studio", extends: { id: "macos", version: 1 },
  radii: { Dialog: { class: 20 } },
  create: () => ({
    components: composeComponentStyles(
      familyStyles("fields", "border-[2px]"),
      { Select: { labelClass: "font-semibold" } },
    ),
  }),
});
```

应用可把 `switchStyle(project, team)` 的结果交给 `ProjectTheme`。只需组件风格时，可把 `resolveStyle(team, { appearance: "light", density: "standard", radius: 8 })` 返回的数组交给 `ThemeProvider` 的 `kits`。使用响应式参数时，在 getter 中重新解析。`excludeKits={["studio"]}` 能让某个区域跳过团队层。`create` 也可以提供 `templates` 和 `transitions`。`radii` 描述固定圆角，渲染和设计器共用数值。按控件状态计算的样式使用函数规则。项目的时长、速度与减少动效设置优先。

[部位注册表](../src/framework/ui/design/style-parts.ts)把 13 个组件族映射到具体部位。例如 `fields` 对应 TextField 的 `class`、Select 的 `triggerClass` 和 SearchBox 的 `inputClass`。Select 的 `popupClass` 则属于 `menus`。开发者可在启动时把业务组件接入同一套映射。

```tsx
import { Text, View } from "nsh";
import { defineStyledComponent, registerStyleComponent, type TailwindProps } from "maomi-ui";

type CardProps = TailwindProps & { title: string; titleClass?: string };
const Card = defineStyledComponent<CardProps>("orders.Card", ["titleClass"], p =>
  <View class={"bg-card p-4 " + (p.class ?? "")}>
    <Text class={"text-foreground " + (p.titleClass ?? "")}>{p.title}</Text>
  </View>
);
const remove = registerStyleComponent(Card, {
  class: { kind: "box", family: "cards" },
  titleClass: { kind: "text" },
});
```

第一个部位作为主部位，注册后应保持稳定。`Card.styleKey` 为 `custom:orders.Card`，`Card.styles(...)` 可以生成带类型检查的组件规则。`registerStyle` 和 `registerStyleComponent` 均返回注销函数。完整接入示例见[工作空间卡片](../apps/theme-studio/theme-styles.tsx)和[多层覆盖测试](../tests/style-inheritance.fixture.tsx)。

项目依次应用控件默认、父级与子级风格、项目通用设置、组件族、主按钮选项、单个组件和部位设置。页面可以继续加局部 `ThemeProvider`，实例显式样式最后生效。玻璃弹窗开启时优先使用玻璃模板。输入校验、禁用和显式危险操作保留状态反馈。

项目 JSON 在 `design.style` 中存储风格标识与版本，在 `design.families` 中存储组件族差异。旧版项目缺少 `style` 时保留原有外观，重命名不会切换风格。缺少对应版本或其父风格时，设计器提示并以 Maomi 回退预览，同时保留原始配置和未安装组件的数据。JSON 不携带脚本，模板和规则由应用代码注册。

## 可重复验收

在仓库根目录执行以下命令。第二项使用独立临时目录和真实文件读写，仅替代文件选择器。输出保存在 `output/theme-*`，包含三类文件、四次 App 启动的日志和截图。

```sh
nsh test tests/theme-studio.test.tsx tests/theme-palette.test.tsx tests/gallery-theme.test.tsx tests/gallery-palette.test.tsx tests/theme-styles.test.tsx tests/gallery-styles.test.tsx
node bench/theme/roundtrip.mjs
cd examples/theme-studio
nsh test --target macos --headless App.tsx < verify.steps
```

Windows 可在该示例目录用 PowerShell 执行 `Get-Content -Raw verify.steps | nsh test --target windows --headless App.tsx`。另用前台文件选择器检查取消、只读文件夹和重启后的草稿。

## 桌面控件的响应速度

在「动效」调整「控件响应」和全局速度，点击「更新读数」。预览中的 DesktopGauge 会在 32% 与 91% 之间切换，旁边给出当前生效的毫秒数。可同时打开「原稿对照」检查差异。选择 none 或减少动效时立即呈现新读数。

项目格式在 design 中保存可选的 control，取值为 0 到 2000 毫秒。旧文件省略时用 280 毫秒。ProjectTheme 将它除以 speed 并四舍五入，写入套件 transitions.control。DesktopGauge 继承该值和 easing，显式 duration 优先，系统减少动效和不可见状态优先于动画。完整与增量 JSON 均可保存此设置，原生 theme.json 只保存色板和全局圆角。
