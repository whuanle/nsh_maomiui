import { mount } from "nsh";
import { Window } from "nsh/desktop";
import { ApplicationI18nProvider } from "../src/workbench/application/ApplicationI18n";
import { OverlayWindowCase } from "./overlay-window";
import { FeedbackProvider } from "../src/framework";

export { OverlayWindowCase };

mount(() => (
  <Window id="main">
    <ApplicationI18nProvider locale="zh-CN">
      <FeedbackProvider><OverlayWindowCase /></FeedbackProvider>
    </ApplicationI18nProvider>
  </Window>
));
