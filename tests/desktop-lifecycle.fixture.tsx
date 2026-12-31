import { mount, signal, Text, View } from "nsh";
import { Button } from "maomi-ui";
import { canMount, Window } from "maomi-ui/platform";
import { DesktopGauge, useDesktopMotionActive } from "maomi-ui-designs/desktop";

function Meter(props: { reading: number }) {
  const active = useDesktopMotionActive();
  return (
    <View style={{ gap: 8, padding: 16 }}>
      <DesktopGauge value={props.reading} label="Meter" variant="signal" />
      <Text>{active() ? "Meter active" : "Meter static"}</Text>
    </View>
  );
}

function Controller() {
  const reading = signal(0.2);
  const widget = () => Window.get("meter");
  if (!canMount("Window")) return <Text>Single surface</Text>;
  return (
    <View style={{ gap: 12, padding: 16 }}>
      <Button label="Hide" onPress={() => widget()?.hide()} />
      <Button label="Minimize" onPress={() => widget()?.minimize()} />
      <Button label="Read" onPress={() => reading.set(0.8)} />
      <Button label="Focus" onPress={() => widget()?.focus()} />
      <Text>{widget()?.state()?.visible ? "Visible" : "Hidden"}</Text>
      <Window id="meter" title="Meter" defaultSize={{ width: 240, height: 140 }}>
        <Meter reading={reading()} />
      </Window>
    </View>
  );
}

mount(() => <Window id="main" title="Controller"><Controller /></Window>);
