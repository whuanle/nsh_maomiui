import { mount, signal, Text, View } from "nsh";
import { Button } from "../src/framework/controls";
import { useAccessibility } from "../src/framework/accessibility";
import { createDiagnostics, DiagnosticsProvider, useDiagnostics } from "../src/framework/diagnostics";
import { usePageLifecycle, useWindowLifecycle } from "../src/framework/lifecycle";
import { createThemeEnvironment, ThemeProvider } from "../src/framework/theme";
import { WindowAdapter } from "../src/framework/window-adapter";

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
