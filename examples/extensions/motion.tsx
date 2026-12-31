import { mount, signal, Text, View } from "nsh";
import { Button } from "maomi-ui";
import { Window } from "maomi-ui/platform";
import { MotionGroup, MotionSwitch } from "maomi-ui-designs";

mount(() => {
  const page = signal(0);
  return (
    <Window id="main">
      <View style={{ padding: 20, gap: 12 }}>
        <MotionSwitch testID="motion-demo" value={page()} preset="fly"
          render={key => <Text>{key ? "Arrival" : "Flight"}</Text>} />
        <Button label="Switch" onPress={() => page.set(1 - page())} />
        <MotionGroup items={["KEF", "RAK"]} keyBy={code => code} preset="rise"
          render={code => <Text>{code()}</Text>} />
      </View>
    </Window>
  );
});
