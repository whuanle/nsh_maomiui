import { cleanup, mount, Text } from "nsh";
import { Window } from "nsh/desktop";
import { createAgentRuntime } from "maomi-ui-chat/ai";
import { memoryStore } from "maomi-ui-chat/storage";

mount(() => {
  const engine = createAgentRuntime({ store: memoryStore() });
  cleanup(() => engine.dispose());
  const binding = engine.bindSurface({
    scope: "demo", surface: "preview", resource: "notes", revision: () => 0, tools: [],
  });
  return <Window id="main"><Text testID="engine">{binding.id}</Text></Window>;
});
