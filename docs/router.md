# 页面路由

运行 `nsh run`。在标题栏点**跳转**，输入“订单”或 `/orders`，按 Enter 打开订单页。标题栏显示当前路径，← 和 → 可以回到刚才的页面或重新前往订单。宽度不足 900 点时，从 **☰ → 跳转** 进入搜索和历史导航。侧栏、底栏、页内跳转与桌面通知共用工作台路由。

在**组件演练**搜索 `RouterView`，或单独运行 `nsh run cases/router-case.tsx`。点**查看订单 1042**，地址变为 `/orders/1042?tab=summary`。点**查看物流**，查询参数变为 `tab=shipping`。此时后退一次回到列表，前进一次直接显示物流信息。这个例子有自己的历史，演练中的操作不会改变工作台选中的页面。

在全屏页面上给 `RouterView` 设置 `transition="auto"` 和 `gestureEnabled`，可以从屏幕起始边缘滑动返回。手势和后退按钮都会经过同一个离开确认。详见[页面过渡与手势返回](https://docs.whuanle.cn/zh/nsh__maomiui/motion#页面过渡与手势返回)。

## 按模块注册

从 `maomi-ui` 导入 `createRouter` 和 `RouterView`。每个模块导出路径表和页面工厂，应用入口分别合并。路由名用于关联路径和页面，建议跨模块的名称加业务前缀。下例假定已有列表、详情和设置组件。

```tsx
import { createRouter, RouterView, type RoutePages } from "maomi-ui";

const orderRoutes = {
  orders: "/orders",
  orderDetail: "/orders/:id",
};
const orderPages: RoutePages<keyof typeof orderRoutes> = {
  orders: () => <OrderList />,
  orderDetail: route => (
    <OrderDetail id={route.params.id} tab={route.query.tab ?? "summary"} />
  ),
};

export function Workspace() {
  const router = createRouter({
    routes: { ...orderRoutes, settings: "/settings" },
    initial: "/orders",
  });
  return <RouterView router={router} pages={{
    ...orderPages,
    settings: () => <Settings />,
  }} />;
}
```

默认只为当前地址创建页面。用 `layout` 保留公共布局，设置 `keepAlive={{ include: ["orders"], max: 2, ttl: 300000 }}` 可在返回时保留列表输入，缓存页内用 `usePageActive()` 暂停不可见时的轮询。需要在页面卸载后保留的筛选条件、选中项或草稿，放在路由视图外的 Store 中。工作台的[路径表](../src/workbench/domain/Shell.ts)和[页面工厂](../src/App.tsx)可以对照查看。新增工作台一级页面还需补齐中英文名称，并在[底部导航](../src/workbench/application/WorkbenchBottomBar.tsx)中选择固定入口或“更多”。

## 页面内跳转

`useRouter()` 返回最近一层 `RouterView` 的路由实例。需要按名称检查拼写时，可直接使用 `createRouter` 返回的实例，它会从路径表推断可选名称。

```tsx
import { Button, useRouter } from "maomi-ui";

function OpenOrder(props: { id: string }) {
  const router = useRouter();
  return <Button label="查看物流" onPress={() => router.push({
    name: "orderDetail",
    params: { id: props.id },
    query: { tab: "shipping" },
  })} />;
}
```

| 调用 | 效果 |
| --- | --- |
| `router.push("/orders/1042?tab=shipping")` | 追加页面。后退后改去新页面会清除前进记录 |
| `router.replace("/orders/1042?tab=summary")` | 替换当前地址，保留其余历史 |
| `router.current()` | 读取响应式的 `name`、`path`、`fullPath`、`params` 和 `query` |
| `router.resolve("/orders/1042")` | 预先解析地址，匹配失败返回 `null`，不切页 |
| `router.back()`、`router.forward()` | 在历史中移动。用 `canGoBack()` 和 `canGoForward()` 控制按钮可用性 |

路径从 `/` 开始，`:id` 匹配单个非空段。静态的 `/orders/new` 优先于 `/orders/:id`。命名跳转自动编码参数，订单号 `A/B` 会写成 `A%2FB`。查询参数按键排序，重复键保留最后一个值。未知路径、缺少必填参数、重复跳转到当前地址均返回 `false`，历史保持不变。初始地址无效或注册两个形状相同的路径会在创建时抛错。

## 离开前确认

在创建路由时提供 `beforeEach({ from, to, action, retry })`。返回 `false` 会阻止本次跳转，包括前进和后退。工作台提交设置时直接阻止离开，有草稿时保存 `retry` 并打开对话框。选择**继续编辑**时清除回调，选择**放弃**时先重置草稿，再调用 `retry()`。它会重新检查守卫并执行原来的历史操作。若历史已变化，旧回调返回 `false`。

守卫也可返回 `Promise<boolean>`。用 `await router.navigate(target)` 和 `await router.go(-1)` 等待实际结果，`router.pending()` 跟踪等待状态。更新的导航会让旧的异步结果失效。守卫异常通过 `onError` 接收。

每个实例默认在内存中保存自己的历史。用 `useRouterPersistence(router, "main.history")` 跨重启恢复，用 `useRouterHost` 接入浏览器地址栏和系统协议链接。活动路由视图开启 `systemBack` 时，有后退历史就会处理 Android 返回键。详见[页面缓存、系统导航与状态恢复](https://docs.whuanle.cn/zh/nsh__maomiui/navigation-state)和[应用模块与依赖注入](https://docs.whuanle.cn/zh/nsh__maomiui/application-modules)。

工作台声明了 `maomi-ui` 协议。在仓库根目录执行 `node src/framework/package-windows.mjs`，解压 `.nsh/out` 下的 ZIP 并运行一次 EXE。随后在浏览器里打开 `maomi-ui://orders` 或 `maomi-ui://settings`。NSH 0.11.1 会将 `schemes` 写入 Windows 发布包的 `nsh/app.json`，脚本会核对应用 ID 和协议。应用接入、白名单和各平台登记方式见[协议注册与浏览器唤起应用](https://docs.whuanle.cn/zh/nsh__maomiui/app-links)。

参考[订单示例](../cases/router.tsx)、[框架实现](../src/framework/router.tsx)和[路由回归测试](../tests/router.test.tsx)。
