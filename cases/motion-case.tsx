import { mount, View } from "nsh";
import { Window } from "nsh/desktop";
import { MotionExample } from "./motion";

mount(() => (
  <Window id="main" title="组件动效">
    <View style={{ flex: 1, padding: 16, justifyContent: "center" }}><MotionExample /></View>
  </Window>
));
