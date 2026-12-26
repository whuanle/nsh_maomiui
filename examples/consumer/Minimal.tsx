import { mount, signal } from "nsh";
import { Button } from "maomi-ui";
import { Window } from "maomi-ui/platform";

mount(() => {
  const count = signal(0);
  return (
    <Window id="main">
      <Button label={`点击 ${count()}`} onPress={() => count.update(n => n + 1)} />
    </Window>
  );
});
