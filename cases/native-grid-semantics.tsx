// NSH-only reproducer for the split row. The two tables differ only in fixed.
import { mount, View } from "nsh";
import { DataTable } from "nsh/base";

function Grid(props: { fixed: boolean }) {
  return <DataTable testID={props.fixed ? "fixed" : "plain"} style={{ height: 144 }}
    columns={[{ key: "key", title: "ID", fixed: props.fixed }, { key: "state", title: "Status" }]}
    data={[["K01", "Draft"], ["K02", "Done"]]} />;
}
mount(() => <View><Grid fixed={false} /><Grid fixed={true} /></View>);
