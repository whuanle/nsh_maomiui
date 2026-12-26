# 包结构、导出与 API兼容策略

## 当前预览包

普通桌面应用依赖 `maomi-ui`。专用宿主依赖按需安装，`maomi-ui-webview` 与 `maomi-ui-terminal` 各自只依赖 NSH。核心包及其子入口不得反向引用扩展。扩展提供探测函数，通用 `PlatformGate` 负责等待、降级和释放。旧平台入口的兼容构建和迁移方式见[接入说明](packaging.md#从-preview2-迁移)。

## 包结构

建议使用一个核心包和少量平台或领域包，不从一开始制作过多包名。

```text
@nsh-maomi/primitives
@nsh-maomi/controls
@nsh-maomi/composites
@nsh-maomi/application
@nsh-maomi/theme
@nsh-maomi/icons
@nsh-maomi/testing
@nsh-maomi/bench
```

实际工程可以先用 workspace 内的统一 package 发布，再拆包；拆包必须保持导入路径兼容。

## 依赖方向

```text
application -> composites -> controls -> primitives -> theme
                                  \-> nsh host
```

禁止：

- primitives 依赖 application
- controls 依赖页面或 Store
- theme 依赖组件实现
- composite 依赖特定业务领域
- domain 依赖 nsh、tsx 或组件包

## 根目录规范

建议项目源码：

```text
src/framework/theme/
src/framework/primitives/
src/framework/controls/
src/framework/composites/
src/framework/application/
src/framework/testing/
```

每个组件目录只包含：

```text
Component.tsx
Component.types.ts
Component.spec.ts
index.ts
```

若组件实现超过一个文件，按真实职责拆分，不按任意层级拆成空壳。

## 导出策略

- 根入口只导出稳定公开 API。
- Experimental 可以通过子入口导出，不进入稳定根入口。
- Platform-specific 不伪装成同构 API；导入时应暴露能力缺失或明确平台条件。
- 原生类型在包装时可重导出，但框架不将原生私有 Prop 整体透传为稳定 API。
- 废弃 API 必须保留至少一个 minor 周期，并提供迁移示例。

## 版本策略

建议遵循语义化版本：

- Major：删除公开 API、改变受控语义、改变主题 token 名称或组件状态机。
- Minor：新增组件、新增可选 Prop、新入口或不破坏旧行为的能力。
- Patch：修复视觉、交互、无障碍、资源泄漏和性能回归。

稳定度不是由版本号自动决定；组件可在 0.x 中已有稳定 API，但仍需稳定度标签和兼容承诺。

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

