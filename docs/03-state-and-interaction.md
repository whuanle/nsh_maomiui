# 状态与通信规范

## 默认数据流

```text
Store State
    │
    ▼
Props / Context
    │
    ▼
Component View
    │ callback / keymap / native event
    ▼
Store Action
    │
    ▼
更新 Signal / Resource
```

组件不得直接修改父组件的可变对象。

## 受控组件

所有表单和选择组件优先采用受控 API：

```tsx
<TextField
  value={store.query()}
  onChange={store.query.set}
  placeholder="搜索订单"
/> 
```

通用模式：

```text
value / checked / selected / open
onChange / onCheckedChange / onSelectedChange / onOpenChange
```

组件可以提供非受控初始值，但必须在文档中明确：

- 初始值属性名
- 受控与非受控能否同时使用
- 清除和重置行为
- 是否支持外部禁用

## Props 通信

Props 用于父子直接通信：

- 展示数据
- 当前状态
- 回调
- 布局和语义约束

Props 只能从父组件向子组件传递，不允许子组件反向查询父组件内部状态。

## Callback 通信

Callback 用于子组件通知父组件或 Store：

```ts
onValueChange(nextValue: string): void
onSelectionChange(keys: readonly string[]): void
onOpenChange(open: boolean): void
onConfirm(value: FormValue): void
```

Callback 必须表达意图，不应传递宿主元素或 DOM 原生事件，除非组件明确提供平台事件。

## Context 通信

Context 只用于稳定的环境配置：

- theme 和 appearance
- density 和 component size
- locale、direction 和 i18n formatter
- motion 和 reduced motion
- portal/root surface
- window、overlay 或 current document identity

Context 不用于替代业务 Store，也不允许存放高频变化的数据表、大对象、平台 Ref 或可变 Service 实例。

可覆盖在局部组件树中的环境由 Provider 传递；一个弹窗、Sheet、Popover 或子窗体的根节点必须重新包裹完整环境 Provider，不得假定其继承父窗口的 JS Context。

环境分为只读快照和可变 Store：

```ts
interface AppEnvironment {
  theme: ThemeEnvironment
  density: Density
  locale: LocaleEnvironment
  motion: MotionPreference
}

const EnvironmentContext = context<AppEnvironment>()
```

应用可在环境变化时替换整体快照；组件不得直接修改 Context 对象。

## Store 通信

Store 用于跨页面和跨组件共享状态：

- 当前页面
- 登录用户和组织
- 全局通知
- 最近打开文件
- 编辑草稿
- 应用级数据缓存

每个 Store 应包含：

- `createXxxStore()` 工厂
- 明确公开的只读 accessor
- 命名清晰的 action
- 依赖资源的取消或失效规则

禁止组件读取任意全局变量，也禁止组件直接调用另一个组件的实例方法。

## Signal 使用规范

### 读取

在 TSX、`computed` 或跟踪上下文中读取 Signal：

```tsx
<Text>{store.total()}</Text>
```

只在不依赖响应式更新的纯事件中读取缓存值，仍应优先调用 getter。

### 写入

同时更新多个相关值时使用 `batch()`：

```ts
batch(() => {
  store.loading.set(true);
  store.error.set(undefined);
  store.requestId.set(nextId);
});
```

禁止在循环中逐项触发大批量视图更新。应先计算，再一次性更新或使用原生批量集合接口。

### computed

过滤、排序、聚合、校验等派生值必须使用 `computed()`。派生值不得手动维护重复状态。

### resource

异步内容优先使用 `resource()`：

- `loading()` 表示加载状态
- `error()` 表示错误
- `state()` 表示生命周期
- `mutate()` 表示乐观更新
- `refetch()` 表示刷新

组件不得自行启动不可取消的定时请求和重复网络加载。

## 交互优先级

组件交互遵循以下优先级：

1. 禁用状态优先于所有操作。
2. 键盘焦点和辅助技术状态优先于动画效果。
3. 原生状态样式优先于 TSX 手动状态判断。
4. 用户的最近一次操作优先于自动刷新。
5. 异步过期结果不得覆盖新请求结果。

