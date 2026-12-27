import { mount, signal, Text, View } from "nsh";
import { Window } from "nsh/desktop";
import { FileUpload } from "../src/framework";

function Fields() {
  const files = signal<File[]>([]);
  const changes = signal(0);
  const receipt = signal("");
  const errors = signal(0);
  let retry = false;
  return (
    <View style={{ gap: 12, padding: 12 }}>
      <FileUpload testID="pick" multiple accept={[".TXT", "md"]} maxFiles={3} maxSize={4}
        value={files()} onChange={next => { files.set(next); changes.update(n => n + 1); }} />
      <Text>{"changes " + changes()}</Text>
      <FileUpload testID="single" accept={["txt"]} defaultValue={[new File(["old"], "old.txt")]}
        onUpload={async batch => {
          if (!retry) { retry = true; throw new Error("offline"); }
          const body = new FormData();
          body.append("attachment", batch[0]);
          const file = body.get("attachment") as File;
          receipt.set(file.name + " / " + await file.text());
        }} onError={() => errors.update(n => n + 1)} />
      <Text>{receipt()}</Text>
      <Text>{"errors " + errors()}</Text>
      <FileUpload testID="fixed" value={[new File(["a"], "fixed.txt")]} onChange={() => {}} />
      <FileUpload testID="disabled" disabled errorMessage="只读附件" />
    </View>
  );
}

mount(() => <Window id="main"><Fields /></Window>);
