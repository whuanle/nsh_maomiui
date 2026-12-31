import { mount, signal, Text, View } from "nsh";
import { Window } from "maomi-ui/platform";
import type { TerminalTransport } from "maomi-ui-terminal";
import { TerminalStudio } from "../cases/terminal-studio";

mount(() => {
  const wire = signal("");
  const create = (): TerminalTransport => ({
    write(data) { wire.set(wire() + JSON.stringify(data)); },
    subscribe() { return () => {}; },
    resize() {},
    close() {},
  });
  return (
    <Window id="main">
      <View style={{ padding: 12 }}>
        <TerminalStudio create={create} />
        <Text testID="received">{"Wire " + wire()}</Text>
      </View>
    </Window>
  );
});
