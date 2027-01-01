# 主题设计器

## 独立启动与打包

Maomi Theme Studio 是独立桌面应用。macOS 打开 `Maomi Theme Studio.app`。Windows 解压整个便携包，双击 `Maomi Theme Studio.exe`，保留同目录下的运行时和资源。两者都直接进入编辑器，无需启动 Gallery 或安装开发工具。

从源码运行时，在仓库根目录执行 `nsh run apps/theme-studio`。[应用入口](../apps/theme-studio/App.tsx)使用原生窗口，[独立清单](../apps/theme-studio/nsh.json)指定应用标识 `org.maomi.themestudio`，只依赖 maomi-ui、maomi-ui-designs 和 maomi-ui-shader。选择目标平台执行以下打包命令。macOS 的 `--sign -` 用于本机临时签名。

```sh
nsh package --target macos --sign - -o output/theme-studio/macos apps/theme-studio
nsh package --target windows -o output/theme-studio/windows apps/theme-studio
```

Gallery 的「主题设计器」内嵌同一套[编辑器](../apps/theme-studio/theme-studio.tsx)。两个应用各自保存草稿。需要把 Gallery 中的设计继续带到独立版时，在「文件」选择「完整」并导出，再在独立版读取文件、预览替换并确认。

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
| [maomi.json](../examples/theme-studio/maomi.json) | 完整色板、排版、间距、渐变、玻璃、控件覆盖与过渡参数 | 用 replace 导入版本 1 的 full 文档 |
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

迁移到独立项目时，复制 [theme-project.ts](../cases/theme-project.ts) 和 [project-theme.tsx](../cases/project-theme.tsx) 到项目的 cases 目录。将自己的 `theme.json` 放在上一级作为基准，保留相对路径。按应用内容选择基准，示例补丁基于 macOS 预设。

```tsx
import { importProject, newProject } from "./cases/theme-project";
import { ProjectTheme } from "./cases/project-theme";
import changes from "./maomi.patch.json";

const project = importProject(JSON.stringify(changes), newProject("macos"), "merge");
function Page() {
  return <ProjectTheme project={project} mode="light"><MyForm /></ProjectTheme>;
}
```

组件级编辑当前覆盖 Button、TextField 和 Dialog 的圆角、背景和文字等指定部位，前两者还有悬停和禁用设置。危险操作和高对比度保留语义配色。预览页用 `gradient(project.design)` 绘制渐变背景，接入应用自行决定用作哪一层的 backgroundImage。玻璃弹窗可注入 [GlassLens](../cases/glass-lens.tsx) 并按[宿主能力](glass.md)启用折射。没有 Shader 扩展时仍能读入相同文件并使用普通玻璃背景。项目接入层属于示例代码，未引入额外发布包。

## 可重复验收

在仓库根目录执行以下命令。第二项使用独立临时目录和真实文件读写，仅替代文件选择器。输出保存在 `output/theme-*`，包含三类文件、四次 App 启动的日志和截图。

```sh
nsh test tests/theme-studio.test.tsx
node bench/theme/roundtrip.mjs
cd examples/theme-studio
nsh test --target macos --headless App.tsx < verify.steps
```

Windows 可在该示例目录用 PowerShell 执行 `Get-Content -Raw verify.steps | nsh test --target windows --headless App.tsx`。另用前台文件选择器检查取消、只读文件夹和重启后的草稿。

## 桌面控件的响应速度

在「动效」调整「控件响应」和全局速度，点击「更新读数」。预览中的 DesktopGauge 会在 32% 与 91% 之间切换，旁边给出当前生效的毫秒数。可同时打开「原稿对照」检查差异。选择 none 或减少动效时立即呈现新读数。

项目格式在 design 中保存可选的 control，取值为 0 到 2000 毫秒。旧文件省略时用 280 毫秒。ProjectTheme 将它除以 speed 并四舍五入，写入套件 transitions.control。DesktopGauge 继承该值和 easing，显式 duration 优先，系统减少动效和不可见状态优先于动画。完整与增量 JSON 均可保存此设置，原生 theme.json 只保存色板和全局圆角。
