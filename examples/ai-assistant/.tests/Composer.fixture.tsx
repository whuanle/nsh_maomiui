import { cleanup, Image, mount, OffscreenCanvas, signal } from "nsh";
import { View, Text, Button } from "maomi-ui";
import { ChatComposer } from "maomi-ui-chat";
import { createComposer } from "maomi-ui-chat/runtime";

function Demo() {
  const value = signal("");
  const state = signal("");
  const event = signal("");
  let fail = true;
  const editor = createComposer({
    onError: (e) => state.set(String(e)),
    onTrigger: (q) => event.set(q?.trigger ?? ""),
    onSelect: (item) => {
      state.set("selected " + item.id);
    },
    async search(q) {
      await new Promise<void>((resolve) => setTimeout(resolve, q.query === "a" ? 360 : 40));
      return [{ kind: "mention", id: q.query || "all", label: q.query || "all" }];
    },
    files: {
      maxFiles: 2,
      async pick(kind) {
        if (kind === "file") return [new File(["data"], "report.csv", { type: "text/csv" })];
        const canvas = new OffscreenCanvas(320, 200);
        const context = canvas.getContext("2d");
        context.fillStyle = "#11396a";
        context.fillRect(0, 0, 320, 200);
        context.fillStyle = "#80c2ff";
        for (let i = 0; i < 5; i++) context.fillRect(60 + i * 42, 150 - i * 24, 28, 25 + i * 24);
        return [new File([await canvas.convertToBlob({ scale: 1 })], "chart.png", { type: "image/png" })];
      },
      async upload(file, ctx) {
        if (file.name === "report.csv" && fail) {
          fail = false;
          throw Error("offline");
        }
        if (ctx.thumbnail) {
          const url = URL.createObjectURL(ctx.thumbnail);
          try {
            const { width, height } = await Image.getSize(url);
            state.set(width + "x" + height);
          } finally {
            URL.revokeObjectURL(url);
          }
        }
        ctx.progress(42);
        await new Promise<void>((resolve) => setTimeout(resolve, 450));
        if (ctx.signal.aborted) state.set("aborted");
        return { id: "remote-" + file.name };
      },
    },
  });
  cleanup(() => editor.dispose());
  return (
    <View class="flex-1 p-5 bg-background gap-4 justify-end">
      <Text color="default">{state()}</Text>
      <Text color="default">{event()}</Text>
      <ChatComposer
        value={value()}
        controller={editor}
        onChange={(s) => value.set(s)}
        busy={false}
        onStop={() => {}}
        onSubmit={(_, extras) => state.set(extras?.files[0]?.id ?? extras?.references[0]?.id ?? "empty")}
        footerStart={<Button size="small" appearance="subtle" label="选择工具" />}
        footerEnd={
          <Text color="default" variant="caption">
            分析模式
          </Text>
        }
      />
    </View>
  );
}
mount(() => <Demo />);
