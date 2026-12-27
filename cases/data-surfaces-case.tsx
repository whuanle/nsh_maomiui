import { mount } from "nsh";
import { Window } from "nsh/desktop";
import { ApplicationI18nProvider } from "../src/workbench/application/ApplicationI18n";
import { DataSurfacesCase } from "./data-surfaces";

export { DataSurfacesCase };

mount(() => (
  <Window id="main">
    <ApplicationI18nProvider locale="zh-CN">
      <DataSurfacesCase />
    </ApplicationI18nProvider>
  </Window>
));
