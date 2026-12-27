import { mount, signal, Text, View } from "nsh";
import { Button } from "../src/framework/ui/controls/controls";
import { useAccessibility } from "../src/framework/ui/accessibility";
import { createDiagnostics, DiagnosticsProvider, useDiagnostics } from "../src/framework/shell/diagnostics";
import { usePageLifecycle, useWindowLifecycle } from "../src/framework/shell/lifecycle";
import { createThemeEnvironment, ThemeProvider } from "../src/framework/ui/design/theme";
import { WindowAdapter } from "../src/framework/shell/window-adapter";

const reduced = signal(false);
const theme = createThemeEnvironment(() => ({
  appearance: reduced() ? "highContrast" : "light", density: "standard", motion: reduced() ? "reduced" : "normal",
}));

function Home() {
  const access = useAccessibility();
  const diagnostics = useDiagnostics();
  useWindowLifecycle({});
  usePageLifecycle({});
  return (
    <View class="gap-2 p-3">
      <Button label="Reduce" onPress={() => reduced.set(true)} />
      <Button label="Measure" onPress={() => { void diagnostics.measure("load", async () => 42); }} />
      <Text>{access.highContrast ? "high contrast" : "standard"}</Text>
      <Text>{"duration " + access.duration(180)}</Text>
      <Text>{"font scale " + (access.fontScale > 0)}</Text>
      <Text>{"screen reader " + typeof access.screenReaderEnabled}</Text>
      <Each of={diagnostics.events()} key="index">
        {item => <Text>{[item().name, item().windowId, item().status].join("/")}</Text>}
      </Each>
    </View>
  );
}

mount(() => (
  <DiagnosticsProvider value={createDiagnostics()}>
    <ThemeProvider value={theme}>
      <WindowAdapter id="reports"><Home /></WindowAdapter>
    </ThemeProvider>
  </DiagnosticsProvider>
));
