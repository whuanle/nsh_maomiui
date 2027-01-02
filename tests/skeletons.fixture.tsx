import { mount, signal, Text, View } from "nsh";
import { Button } from "nsh/base";
import { Window } from "nsh/desktop";
import { ArticleSkeleton, ListSkeleton, TableSkeleton } from "maomi-ui-designs/desktop";

function Preview() {
  const pending = signal(true);
  const compact = signal(false);
  return <View style={{ width: compact() ? 240 : 400, gap: 8 }}>
    <Button testID="toggle" onPress={() => pending.set(!pending())}><Text>Toggle</Text></Button>
    <Button testID="layout" onPress={() => compact.set(!compact())}><Text>Resize</Text></Button>
    <TableSkeleton testID="orders" loading={pending()} label="Fetching orders"
      rows={compact() ? 2 : 3} columns={[3, 2, 1]} header={!compact()}>
      <Text>Orders ready</Text>
    </TableSkeleton>
    <ListSkeleton testID="contacts" rows={2} avatar={false} active={false} animation="wave" />
    <ArticleSkeleton testID="article" cover={false} lines={3} animation="pulse" height={120} />
  </View>;
}

mount(() => <Window id="main"><Preview /></Window>);
