import { mount } from "nsh";
import { Window } from "maomi-ui/platform";
import { TextView } from "maomi-ui-text-view";

mount(() => (
  <Window id="main">
    <TextView testID="document" markdown="# Extension document" />
  </Window>
));
