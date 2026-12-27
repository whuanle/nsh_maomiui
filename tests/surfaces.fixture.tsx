import { mount, signal } from "nsh";
import { Button, ResizablePanel, ResizablePanelGroup, SplitView, Text, View } from "../src/framework";
import { Window, WindowTitleBar } from "../src/framework/platform";
import { Editor, DiffView } from "../src/extensions/editor";
import { TextView } from "../src/extensions/text-view";
import { Plot, Bar } from "../src/extensions/plot";

function SurfaceExample() {
  const custom = signal(false);
  const draft = signal("data");
  return (
    <View class="flex-1 bg-card gap-2">
      <WindowTitleBar embedded testID="title" title="Archive" titleBarVariant="filled" titleBarAccent="purple"
        titleClass="text-[#663399]" classList={{ "bg-[#ffeebb]": custom() }} />
      <Button label="Customize" onPress={() => custom.set(!custom())} />
      <ResizablePanelGroup style={{ height: 90 }} handleColor="cyan" handleVariant="hover">
        <ResizablePanel testID="side" variant="filled" color="cyan" classList={{ "bg-[#aabbcc]": custom() }}>
          <Text>Folders</Text>
        </ResizablePanel>
        <ResizablePanel testID="body" variant="outlined" color="green" class="p-2"><Text>Documents</Text></ResizablePanel>
      </ResizablePanelGroup>
      <SplitView style={{ height: 90 }} sidebarWidth={{ ideal: 200 }} handleColor="pink" handleVariant="line"
        sidebarClass={custom() ? "px-6" : "px-2"} detailClass="p-3"
        sidebar={<Text testID="folder">Folder</Text>} detail={<Text>Preview</Text>} />
      <Editor testID="doc" variant={custom() ? "outlined" : "filled"} accessibilityLabel="Document" value={draft()}
        onChange={draft.set} class="h-20" classList={{ "bg-[#aaeecc]": custom() }} />
      <DiffView testID="changes" before="data" after={draft()} accessibilityLabel="Changes"
        variant="outlined" class="h-16 bg-[#eeddee]" />
      <TextView testID="notes" variant="filled" markdown="**Notes**" class="bg-[#99aabb]" />
      <Plot testID="plot" variant="outlined" summary="One" xScale={{ type: "band" }} data={[{ id: "a", value: 1 }]} x="id" y="value"
        class="h-20" loading={custom()} loadingLabel="Fetching" statusLabelClass="text-[#1155aa]"
        classList={{ "bg-[#abcdee]": custom() }}>
        <Bar value="value" class="fill-chart-1" />
      </Plot>
    </View>
  );
}
mount(() => <Window id="main"><SurfaceExample /></Window>);
