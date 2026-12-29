# ADR-004：环境 Context 与多语言边界

## 状态

已接受。

## 上下文

桌面框架需要同时处理主题、密度、locale、书写方向、平台能力和国际化格式。把这些混入组件 Props 或业务 Store 会让切换语言、主题、窗口和平台时出现重复状态和难以追踪的缓存文案。

## 决策

将稳定环境拆为独立 Context：

- `ThemeContext`：appearance、density、motion、accent 和 semantic tokens
- `I18nContext`：locale、direction、消息目录和 formatter
- `PlatformContext`：OS、scale factor、safe area 和 capability

Provider 可组合为 `AppEnvironmentProvider`，但组件不能把环境值写回全局变量或另一个 Context。

组件实现不得写死面向用户的文案。框架的默认提示集中放在中英文词典，业务文案由应用提供。组件通过 I18n 接口读取文案和格式化结果。

弹窗、Portal 和子窗体必须重新接收完整环境快照，不能假设独立宿主自动继承父窗口 Context。

## 后果

优点：

- 主题和语言切换可集中管理。
- 新窗口和浮层不会丢失环境。
- RTL、格式化和平台能力可测试。
- 组件不持久缓存过期文案。

代价：

- 业务组件需要明确依赖 I18n 和 theme provider。
- 独立 Window factory 需要重复包装 Provider。
- 翻译资源和 locale 切换需要资源取消和 fallback 策略。
