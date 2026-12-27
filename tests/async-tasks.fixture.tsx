import { mount, resource, signal, Text, View } from "nsh";
import { Window } from "nsh/desktop";
import { AsyncBoundary, ErrorBoundary, TaskCenterView } from "../src/framework/ui/async-boundary";
import { useTaskCenter } from "../src/framework/runtime/async-tasks";
import { Button } from "../src/framework/ui/controls/controls";
import { createI18n, I18nProvider } from "../src/framework/ui/design/i18n";

function Workspace() {
  const center = useTaskCenter({ concurrency: 1 });
  const count = signal(0);
  let reads = 0;
  let finish!: () => void;
  const document = resource(async () => {
    if (++reads === 1) throw new Error("offline");
    await new Promise<void>(resolve => { finish = resolve; });
    return "Invoice 1042";
  });
  function submit() {
    center.run("Export", async ({ attempt, signal, reportProgress }) => {
      if (attempt === 1) throw new Error("invalid location");
      if (attempt === 2) {
        reportProgress(25);
        await new Promise<void>(resolve => signal.addEventListener("abort", () => resolve()));
      }
    });
  }
  return (
    <I18nProvider value={createI18n({ locale: "en-US" })}>
      <View style={{ gap: 10 }}>
        <Button label={"Count " + count()} onPress={() => count.update(n => n + 1)} />
        <ErrorBoundary fallback={(_error, retry) => <Button label="Recover" onPress={retry} />}>
          <View onPress={() => { throw new Error("broken listener"); }}><Text>Throw</Text></View>
          <Button label="Reject" onPress={async () => { throw new Error("rejected callback"); }} />
          <Button label="Fail" onPress={() => { throw new Error("failed callback"); }} />
        </ErrorBoundary>
        <AsyncBoundary resource={document} loading={() => <Button label="Finish" onPress={finish} />}
          render={value => <Text>{value}</Text>} />
        <Button label="Submit" onPress={submit} />
        <TaskCenterView center={center} renderError={error => <Text>{String(error)}</Text>} />
      </View>
    </I18nProvider>
  );
}

mount(() => <Window id="main"><Workspace /></Window>);
