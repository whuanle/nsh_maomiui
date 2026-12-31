import { cleanup, mount, signal, Text, View } from "nsh";
import { Window } from "nsh/desktop";
import { Button, MotionView, ThemeProvider, useTheme, type DesignKit } from "maomi-ui";
import { softFade } from "maomi-ui-designs/fade";

const compact: DesignKit = {
  name: "compact",
  components: { Button: { class: "bg-[#334455]" } },
  transitions: { exit: 0 },
};

function Settings(props: { name: string }) {
  const options = useTheme().transitions;
  return <Text>{props.name + ":" + (options.page ? [options.page, options.exit, options.control].join(":") : "default")}</Text>;
}

function Example() {
  const show = signal(true);
  const snapshot = signal("");
  let removed = "";
  function Probe(props: { name: string }) {
    cleanup(() => { removed += props.name; });
    return <Text>{props.name}</Text>;
  }
  function hide() {
    show.set(false);
    setTimeout(() => snapshot.set("Removed " + removed), 100);
  }
  return (
    <View style={{ gap: 8 }}>
      <Settings name="outside" />
      <Button testID="outside" label="Outside" />
      <ThemeProvider kits={[softFade, compact]}>
        <Settings name="inside" />
        <Button testID="inside" label="Hide" onPress={hide} />
        <Text>{snapshot()}</Text>
        <MotionView testID="quick" visible={show()} appear={false}><Probe name="Q" /></MotionView>
        <MotionView testID="explicit" visible={show()} duration={850} appear={false}><Probe name="E" /></MotionView>
        <ThemeProvider kits={[{ name: "child", transitions: { control: 90 } }]}
          components={{ Button: { class: "bg-[#112233]" } }}>
          <Settings name="nested" />
          <Button testID="local" label="Local" />
        </ThemeProvider>
      </ThemeProvider>
    </View>
  );
}
mount(() => <Window id="main"><Example /></Window>);
