import { cleanup, mount, signal, Text, View } from "nsh";
import { EmojiPicker } from "../src/extensions/emoji";
import { createRichEditor, RichEditor } from "../src/extensions/rich-editor";
import { canMountTerminal, Terminal, type TerminalRef } from "../src/extensions/terminal";
import { Button } from "../src/framework";
import {
  Carousel, CarouselContent, CarouselItem, CarouselNext, DockArea,
} from "../src/framework/experimental";
import { PlatformGate, Window } from "../src/framework/platform";

function NativeAdapters() {
  const editor = createRichEditor({ content: "Session text" });
  cleanup(() => editor.dispose());
  const page = signal(0);
  const output = signal("");
  let terminal: TerminalRef | undefined;
  return (
    <View style={{ flex: 1, gap: 8, padding: 16 }}>
      <RichEditor editor={editor} editable={false} accessibilityLabel="Review" style={{ height: 68 }} />
      <DockArea style={{ height: 110 }}
        defaultLayout={{ center: { type: "split", axis: "horizontal", children: [{ type: "tabs", panels: ["Readme"] }] } }}
        renderPanel={({ id }) => <Text>{"Pane " + id}</Text>} />
      <Carousel index={page()} onChange={({ index }) => page.set(index)} style={{ height: 80 }}>
        <CarouselContent style={{ height: 40 }}>
          <CarouselItem style={{ width: "100%" }}><Text>Spring</Text></CarouselItem>
          <CarouselItem style={{ width: "100%" }}><Text>Autumn</Text></CarouselItem>
        </CarouselContent>
        <CarouselNext accessibilityLabel="Next"><Text>Next</Text></CarouselNext>
      </Carousel>
      <Text>{"Page " + (page() + 1)}</Text>
      <EmojiPicker groups={["recent"]} recent={["🐱"]} searchable={false} style={{ height: 90 }}
        itemStyle={{ width: 36, height: 36 }} renderItem={({ emoji }) => <Text>{"Recent " + emoji}</Text>} />
      <PlatformGate feature={canMountTerminal} fallback={<Text>Log unavailable</Text>}
        render={() => (
          <Terminal accessibilityLabel="Local buffer" style={{ height: 84 }}
            ref={(ref) => { terminal = ref; }} />
        )} />
      <Button label="Write" onPress={() => terminal?.write("local log")} />
      <Button label="Read" onPress={async () => output.set((await terminal?.text())?.trim() ?? "")} />
      <Text>{"Buffer " + output()}</Text>
    </View>
  );
}

mount(() => <Window id="main"><NativeAdapters /></Window>);
