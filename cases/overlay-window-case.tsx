import { mount } from "nsh";
import { Window } from "nsh/desktop";
import { ApplicationI18nProvider } from "../src/application/ApplicationI18n";
import { OverlayWindowCase } from "./overlay-window";

export { OverlayWindowCase };

mount(() => (
  <Window id="main">
    <ApplicationI18nProvider locale="zh-CN">
      <OverlayWindowCase />
    </ApplicationI18nProvider>
  </Window>
));
