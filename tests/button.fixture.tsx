import { mount, signal, token, View } from "nsh";
import { Window } from "nsh/desktop";
import {
  Button, ThemeProvider, createThemeEnvironment, type ButtonColor, type ButtonVariant, type ThemeAppearance,
} from "../src/framework";

const colors: ButtonColor[] = [
  "default", "primary", "danger", "red", "volcano", "orange", "gold", "yellow",
  "lime", "green", "cyan", "blue", "geekblue", "purple", "magenta", "pink",
];
const variants: ButtonVariant[] = ["solid", "outlined", "dashed", "filled", "text", "link"];

function Buttons() {
  const mode = signal<ThemeAppearance>("light");
  const theme = createThemeEnvironment(() => ({ appearance: mode(), density: "standard", motion: "reduced" }));
  const busy = signal(false);
  const changed = signal(false);
  return (
    <ThemeProvider value={theme}>
      <View testID="card" style={{ padding: 8, gap: 4, backgroundColor: token("card") }}>
        {colors.map(color => (
          <View style={{ flexDirection: "row", gap: 6 }}>
            {variants.map(variant => (
              <Button label={variant} testID={color + "-" + variant} color={color} variant={variant} />
            ))}
          </View>
        ))}
        <View style={{ flexDirection: "row", gap: 6 }}>
          {(["light", "dark", "highContrast"] as const).map(value =>
            <Button label={value} onPress={() => mode.set(value)} />)}
          <Button label="Change" onPress={() => changed.set(!changed())} />
          <Button label="Reset" onPress={() => busy.set(false)} />
          <Button label="Action" testID="action" appearance="danger"
            color={changed() ? "purple" : undefined} variant={changed() ? "link" : "outlined"}
            loading={busy()} onPress={() => busy.set(true)} />
        </View>
      </View>
    </ThemeProvider>
  );
}

mount(() => <Window id="main"><Buttons /></Window>);
