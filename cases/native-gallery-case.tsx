import { cleanup, mount, Scroll, token } from "nsh";
import { canMount, Menu, Window } from "maomi-ui/platform";
import { NativeGallery } from "./native-gallery";

mount(() => {
  // The app owns the global menu. Embedded galleries use the existing application menu.
  if (canMount("Window")) {
    Menu.setApplicationMenu([{ label: "Reader", submenu: [{ role: "minimize" }, { role: "close" }] }]);
    cleanup(() => Menu.setApplicationMenu(null));
  }
  return (
    <Window id="main" title="Maomi Reader" defaultSize={{ width: 940, height: 750 }}>
      <Scroll style={{ flex: 1, backgroundColor: token("background") }} contentStyle={{ padding: 18 }}>
        <NativeGallery />
      </Scroll>
    </Window>
  );
});
