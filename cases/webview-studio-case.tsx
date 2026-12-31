import { mount } from "nsh";
import { Window } from "maomi-ui/platform";
import { WebViewStudio } from "./webview-studio";

mount(() => (
  <Window id="main" title="Maomi 浏览器" defaultSize={{ width: 1100, height: 820 }}>
    <WebViewStudio />
  </Window>
));
