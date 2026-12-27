import { mount } from "nsh";
import { Window } from "nsh/desktop";
import { RouterExample } from "./router";

mount(() => <Window id="main" title="页面路由"><RouterExample /></Window>);
