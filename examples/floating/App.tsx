import { mount, Scroll, token, View } from "nsh";
import { canMount, currentWindow, useTray, Window } from "maomi-ui/platform";
import { createFloatingDemo, FloatingStudio } from "../../cases/floating-studio";

function Demo() {
  const win = canMount("Window") ? currentWindow() : null;
  const controls = createFloatingDemo();
  controls.show("pet");
  useTray(() => controls.tray() ? {
    tooltip: "Maomi · 桌面悬浮窗",
    title: [{ text: "Maomi" }],
    onClick: () => controls.show(),
    menu: [
      { label: "显示并恢复交互", onSelect: () => controls.show() },
      { label: "隐藏悬浮窗", onSelect: () => controls.visible.set(false) },
      { label: "关闭悬浮窗", onSelect: controls.close },
      { type: "separator" },
      { label: "打开主窗口", onSelect: () => win?.focus() },
    ],
  } : null);
  return (
    <Scroll style={{ flex: 1, backgroundColor: token("background") }}>
      <View style={{ padding: 22, maxWidth: 980, width: "100%", alignSelf: "center" }}><FloatingStudio controls={controls} overlayGranted /></View>
    </Scroll>
  );
}

mount(() => canMount("Window")
  ? <Window id="main" title="Maomi · 桌面悬浮窗" defaultSize={{ width: 820, height: 560 }}><Demo /></Window>
  : <Demo />);
