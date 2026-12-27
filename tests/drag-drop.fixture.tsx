import { mount, signal } from "nsh";
import { Button, DragDropProvider, Draggable, DropZone, Text, View, moveItem, useDragDrop } from "../src/framework";
import { Window } from "../src/framework/platform";

function Board() {
  const drag = useDragDrop();
  const items = signal(["A", "B", "C"]);
  const end = signal("idle");
  const files = signal("");
  const show = signal(true);
  return (
    <View class="p-3 gap-2">
      <Text>{"items:" + items().join("")}</Text>
      <Text>{"drag:" + (drag.data()?.value ?? "-") + "/" + (drag.over() ?? "-")}</Text>
      <Text>{"end:" + end()}</Text>
      <Text>{"files:" + files()}</Text>
      <If when={show()}>
        <Draggable type="item" value={items()[0]} testID="source" label="Pick first"
          class="p-4" preview={<Text>Moving</Text>}
          onDragEnd={(data, dropped) => end.set(dropped ? data.operation : "cancel")}>
          <Text>{items()[0]}</Text>
        </Draggable>
      </If>
      <DropZone id="target" testID="target" label="Move to end" accept={["item"]} class="p-4"
        overClass="bg-blue-100" canDrop={data => data.operation === "move"}
        onDrop={data => items.set(moveItem(items(), items().indexOf(String(data.value)), 2))}
        onFileDrop={event => files.set(event.uris.join(","))}>
        <Text>End</Text>
      </DropZone>
      <DropZone id="bad" testID="bad" label="Other" accept="other" class="p-4" onDrop={() => end.set("wrong")}>
        <Text>Other</Text>
      </DropZone>
      <DropZone id="off" testID="off" label="Disabled" disabled class="p-4" onDrop={() => end.set("wrong")}>
        <Text>Disabled</Text>
      </DropZone>
      <Button label="Remove" onPress={() => show.set(false)} />
    </View>
  );
}

mount(() => <Window id="main"><DragDropProvider><Board /></DragDropProvider></Window>);
