# 国际化、Context 与应用环境

本规范定义主题、语言、方向、格式化、平台能力和局部环境如何传递，不绑定具体 i18n 库或翻译文件格式。

## 环境边界

应用根部只建立以下环境：

```ts
interface ThemeEnvironment {
  appearance: "light" | "dark" | "highContrast"
  density: "compact" | "standard" | "comfortable"
  accent: string
  motion: "normal" | "reduced"
  tokens: ThemeTokens
}

interface LocaleEnvironment {
  locale: string
  direction: "ltr" | "rtl"
  fallbackLocale: string
  messages: MessageCatalog
  formatter: IntlEnvironment
}

interface PlatformEnvironment {
  os: "windows" | "macos" | "linux" | "ios" | "android" | "web"
  capabilities: readonly PlatformCapability[]
  scaleFactor: number
  safeArea: Edges
}

interface AppEnvironment {
  theme: ThemeEnvironment
  locale: LocaleEnvironment
  platform: PlatformEnvironment
}
```

环境 Context 的职责是稳定配置，不保存：

- 表格数据
- 当前路由或页面 Store
- 登录用户
- 每秒变化的计时器
- 未保存表单草稿
- 原生 WindowRef、WebViewRef 或 WebSocket

业务数据仍由 Store 和 resource 管理。

## Context 分层

推荐使用独立 Context，而不是把所有数据塞进一个全局 object：

```ts
const ThemeContext = context<ThemeEnvironment>()
const I18nContext = context<LocaleEnvironment>()
const PlatformContext = context<PlatformEnvironment>()
```

组合 Provider：

```tsx
export function AppEnvironmentProvider(props: {
  environment: AppEnvironment
  children?: JSX.Element
}) {
  return (
    <ThemeContext.Provider value={props.environment.theme}>
      <I18nContext.Provider value={props.environment.locale}>
        <PlatformContext.Provider value={props.environment.platform}>
          {props.children}
        </PlatformContext.Provider>
      </I18nContext.Provider>
    </ThemeContext.Provider>
  )
}
```

Context 可以局部覆盖：

```tsx
<DensityProvider value="compact">
  <DataTable ... />
</DensityProvider>
```

局部覆盖只允许完整环境覆盖，不允许子组件零散覆盖 margin、fontSize 和 radius。子组件的局部主题不得修改全局 Store。

## 国际化消息

组件的默认提示、占位文字和读屏名称统一从 `src/framework/foundation/i18n.ts` 读取。应用没有提供语言环境时使用 `zh-CN`。语言标识首段为 `zh` 时使用中文词典，其余使用英文。组件提供以下扩展点。

- 锚点和 slot
- 默认语义 role
- 可覆盖的 label、placeholder、empty、error 和 action
- 无明确文案时使用 `useI18n().t(key, params)`，依次查找 `messages`、`fallbackMessages` 和框架词典

应用在 `ApplicationProvider` 下调用 `app.setLocale("en-US")`。独立界面可以直接切换 `<I18nProvider value={english() ? en : zh}>` 的词典。局部提供器只影响子树。

表单必填校验失败后保存 `form.required`，显示时读取当前字段标题并代入 `{label}`。文件拒绝提示同样保留消息键和文件名。切换语言时无需重新校验或打开选择器。调用者提供的 `message` 和服务端返回的字符串保持原样，已交给 `onFinishFailed` 的错误列表保留提交时的语言。

新增默认提示时，同时添加中英文词条。运行 `nsh check` 检查键名，再运行 `nsh test tests/i18n.test.ts` 检查译文和占位参数。

组件内部不得拼接有语序歧义的句子：

```ts
// 错误示例
`${count} 条已选择`

// 正确示例
t("selection.count", { count })
```

消息目录推荐平面或分域结构：

```text
common.cancel
common.confirm
common.loading
table.empty
grid.ascending
form.required
file.tooLarge
pagination.previous
```

不允许把英文词拼接成新句子；复数、性别、书写方向和列表都由消息系统处理。

## I18n 接口

建议定义稳定接口，底层可接入任意翻译实现：

```ts
interface I18n {
  locale(): string
  direction(): "ltr" | "rtl"
  t(key: MessageKey, params?: Record<string, unknown>): string
  formatNumber(value: number, options?: Intl.NumberFormatOptions): string
  formatPercent(value: number, options?: Intl.NumberFormatOptions): string
  formatDate(value: Date | string | number, options?: Intl.DateTimeFormatOptions): string
  formatRelativeTime(value: number, unit: Intl.RelativeTimeFormatUnit): string
  formatList(values: readonly string[], options?: Intl.ListFormatOptions): string
}

const I18nContext = context<I18n>()
```

组件只调用接口，不直接生成区域格式字符串。

日期、时间、时区和数字必须保留语义值：

- 日期不把本地字符串作为 store 的正式格式保存
- ISO 数据统一保存 UTC 或明确时区偏移
- 界面只在渲染或格式化阶段调用 formatter
- 用户草稿与提交值分开，避免输入法、分隔符和国际化格式互相覆盖

## RTL 与书写方向

布局方向通过 `direction` 传递：

- 使用 `start/end`、`marginStart/paddingStart` 和 logical layout
- 不把 left/right 当作方向语义的唯一默认值
- icon 在适合镜像时按 RTL 镜像；不盲目镜像数字、品牌图标和媒体
- 菜单、Tabs、Tree 和 SplitView 使用 NSH direction 能力
- 文本混排不由组件强制整个段落方向

组件规格必须说明 RTL 验收：控件图标、sort arrow、back/forward、Tab、分页、弹窗 anchor 和浮层对齐。

## 动态切换语言和主题

应用切换 locale 或 theme 时：

1. 更新环境 Store 或一次性替换 AppEnvironment。
2. 更新 `document`/window title 与平台可访问标签。
3. 重新计算所有依赖 locale、direction 和 theme 的 `computed`。
4. 使用 `batch()` 合并连续环境变化。
5. 已打开的 Dialog、Popover、Toast 和子窗体重新读取 Context 或接收环境快照。
6. 不重新创建页面 Store 或丢失未保存草稿。

禁用运行时切换文案的组件不得缓存翻译字符串；禁止在模块顶层读取一次 locale 后永久保存。

## 导入用户翻译

资源包是 UTF-8 JSON，包含 `locale`、可选的 `direction` 和扁平的 `messages`。参考 [法语示例](../examples/locale-packs/fr-FR.json)。独立界面用 `createI18n(parseLocalePack(json))` 创建词典。使用应用运行时的页面可按以下方式导入。

```ts
const locale = app.importLocalePack(await file.text());
app.setLocale(locale);
```

导入会先检查语言标识、方向、词条类型和内置提示的占位符。失败时抛出异常，已注册的资源不会改变。每个应用实例独立保存资源包。重新导入相同语言会替换之前的整包，缺失的词条依次回退到该语言的模块词典、回退语言的资源包和模块词典、框架默认提示。

运行 `node scripts/build-maomi-docs.mjs --locales` 可以从当前词典生成编辑器和模板，运行 `node scripts/build-maomi-docs.mjs --check` 检查文件是否同步。

## 资源加载和翻译拆包

多语言资源可以按 namespace 懒加载：

```ts
const tableMessages = resource(locale => loadMessages(locale, "table"))
```

资源加载遵循：

- locale 变化必须取消过期翻译请求
- 新 locale 不应被旧 locale 请求覆盖
- fallback locale 明确且可见地执行
- 缺失 key 只展示开发诊断，不破坏组件布局
- 生产构建禁止把缺失文案错误作为用户界面崩溃

## Provider 组件约束

所有 Provider：

- 接收不可变快照或稳定 Store accessor
- 不持久化业务数据
- 不在 render 中发起网络请求
- 不在子组件离开后保留订阅
- 语言切换时保留组件身份和草稿
- 子窗体和 Portal 使用独立根 Provider

