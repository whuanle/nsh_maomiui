import { mount, signal } from "nsh";
import { Button, ThemeProvider, useAppLinks } from "maomi-ui";
import manifest from "./nsh.json";
import { macStyles } from "./mac.styles";
import { Window } from "maomi-ui/platform";

mount(() => {
  const count = signal(0);
  useAppLinks({
    schemes: manifest.schemes, focusWindow: "main",
    accept: link => link.path === "/" || link.path === "/counter",
  });
  return (
    <ThemeProvider components={macStyles}>
      <Window id="main">
        <Button testID="counter" class="h-12" label={`点击 ${count()}`} onPress={() => count.update(n => n + 1)} />
      </Window>
    </ThemeProvider>
  );
});
