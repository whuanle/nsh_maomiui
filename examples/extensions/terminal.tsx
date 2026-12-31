import { mount, Text } from "nsh";
import { PlatformGate, Window } from "maomi-ui/platform";
import { canMountTerminal, Terminal } from "maomi-ui-terminal";

mount(() => (
  <Window id="main">
    <PlatformGate feature={canMountTerminal} fallback={<Text>Local log</Text>}
      render={() => <Terminal readOnly testID="log" accessibilityLabel="Local log" style={{ height: 120 }}
        ref={ref => ref.write("Local log")} />} />
  </Window>
));
