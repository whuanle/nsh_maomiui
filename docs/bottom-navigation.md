# 底部导航 BottomNavigation

将底栏放在可滚动内容的下方，页面用 `flex: 1` 占据剩余高度。页面和底栏共用一个选中值。每项用唯一、稳定的 `key` 标识，切换语言或调整顺序时只需更新 `items`。

```tsx
import { signal, Text, View } from "nsh";
import { BottomNavigation } from "maomi-ui";

export function PhonePage() {
  type Page = "home" | "inbox" | "settings";
  const page = signal<Page>("home");
  const unread = signal(3);
  const titles = { home: "首页", inbox: "消息", settings: "设置" };
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>
        <Text>{titles[page()]}</Text>
      </View>
      <BottomNavigation<Page>
        accessibilityLabel="主导航"
        value={page()}
        onValueChange={key => {
          page.set(key);
          if (key === "inbox") unread.set(0);
        }}
        items={[
          { key: "home", label: titles.home, icon: "home" },
          { key: "inbox", label: titles.inbox, icon: "inbox", badge: unread() ? String(unread()) : null },
          { key: "settings", label: titles.settings, icon: "settings" },
        ]}
      />
    </View>
  );
}
```

## 平台与图标

默认 `appearance="auto"` 在 iOS 使用 UITabBar，在 Android 使用 Material 3 导航栏，由系统计算高度。桌面与 Web 使用带图标的 Tabs，支持方向键、Home 和 End。含 `disabled: true` 的菜单会使用可禁用单项的 Tabs。

内置图标有 `home`、`orders`、`chart`、`inbox`、`settings`、`more`。也可以为某项传入自定义图标，例如搜索按钮。

```tsx
{
  key: "search",
  label: "搜索",
  icon: {
    ios: "magnifyingglass",
    android: "android:ic_menu_search",
    path: "M17 10A7 7 0 1 1 3 10A7 7 0 1 1 17 10ZM15 15L21 21",
  },
}
```

`ios` 使用 SF Symbol 名称，`android` 使用系统或应用 drawable 名称。应用自带的 `android/res/drawable/search.xml` 在打包后用 `"search"` 引用。开发宿主可用系统图标。`path` 是通用栏在 24 × 24 画布上描边的路径。

用 `badge: ""` 显示红点，传短字符串显示数量，传 `null` 清除。原生栏由系统读出标题和角标。通用栏可用每项的 `accessibilityLabel` 补充红点含义。

指定 `appearance="ios"`、`"android"` 或 `"standard"` 可在任意端预览绘制样式。绘制栏默认留出左右和底部安全区，嵌入已处理安全区的容器时传 `safeArea={false}`。原生栏应贴齐窗口底部，让系统处理手势区域。

工作台在可用宽度小于 600 点或手机横屏高度小于 600 点时显示底栏。概览、订单、分析和设置直接切换，更多打开性能和组件演练。所有入口共用同一个离开设置页的确认流程。[工作台实现](../src/workbench/application/WorkbenchBottomBar.tsx)
