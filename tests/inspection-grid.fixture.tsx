import { mount, signal, View } from "nsh";
import { Button, DataTable } from "../src/framework";

function Sample() {
  const fixed = signal(false);
  const page = signal(0);
  const columns = () => [
    { key: "id", title: "编号", width: 150, fixed: fixed() },
    { key: "state", title: "状态", width: 160 },
  ];
  const rows = () => page() === 0 ? [["K01", "草稿"], ["K02", "完成"]] : [["K04", "草稿"], ["K03", "完成"]];
  return <View style={{ flex: 1 }}>
    <Button testID="page" label="换页" onPress={() => page.set(1 - page())} />
    <Button testID="fixed" label="切换固定列" onPress={() => fixed.set(!fixed())} />
    <DataTable testID="grid" semanticRowKey={row => row[0]} columns={columns()} rows={rows()} style={{ height: 240 }} />
  </View>;
}
mount(Sample);
