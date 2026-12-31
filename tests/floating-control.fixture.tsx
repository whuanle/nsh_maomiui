import { cleanup, mount, signal, Text, View } from "nsh";
import { Button } from "maomi-ui";
import { canMount, FloatingWindow, Window } from "maomi-ui/platform";

function Fixture() {
  const shown = signal(true);
  const active = signal(0);
  const closed = signal(0);
  const disposed = signal(0);
  function Content() {
    active.set(active() + 1);
    cleanup(() => {
      active.set(active() - 1);
      disposed.set(disposed() + 1);
    });
    return <Text>Entry</Text>;
  }
  if (!canMount("Window")) return <Text>Inline</Text>;
  return (
    <View style={{ padding: 16, gap: 8 }}>
      <Button label="Close host" onPress={() => Window.get("widget")?.close()} />
      <Button label="Reopen" onPress={() => shown.set(true)} />
      <Text>Active {active()} disposed {disposed()} callbacks {closed()}</Text>
      <FloatingWindow id="widget" title="Widget" open={shown()} transition="none"
        onOpenChange={event => {
          if (!event.open) {
            shown.set(false);
            closed.set(closed() + 1);
          }
        }}>
        <Content />
      </FloatingWindow>
    </View>
  );
}

mount(() => <Window id="main" title="Controller"><Fixture /></Window>);
