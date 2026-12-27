import { mount, Text, View } from "nsh";
import { Window } from "nsh/desktop";
import { Tooltip } from "../src/framework/ui/composites/composites";
import { Button } from "../src/framework/ui/controls/controls";

function TooltipFixture() {
  let mounts = 0;
  function Child() {
    const count = ++mounts;
    return <Text>{`mounts: ${count}`}</Text>;
  }
  return (
    <View style={{ padding: 40, gap: 40 }}>
      <Tooltip label="Wrapped hint" testID="wrapped" delay={0}>
        <Child />
      </Tooltip>
      <Button label="Action" testID="direct" tooltip={<Tooltip label="Direct hint" delay={0} />} />
    </View>
  );
}

mount(() => <Window id="main"><TooltipFixture /></Window>);
