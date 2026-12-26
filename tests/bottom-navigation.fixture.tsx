import { mount, signal, Text, View } from "nsh";
import { BottomNavigation, Button } from "../src/framework";

mount(() => {
  const value = signal("home");
  const locked = signal(true);
  const reject = signal(false);
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>
        <Text>{"Page " + value()}</Text>
      </View>
      <BottomNavigation testID="bar" value={value()} accessibilityLabel="Sections"
        onValueChange={key => { if (!reject()) value.set(key); }}
        items={[
          { key: "home", label: "Home", icon: "home", testID: "home" },
          { key: "inbox", label: "Inbox", icon: "inbox", disabled: locked(), badge: "3", testID: "inbox" },
          { key: "settings", label: "Settings", icon: "settings", badge: "", testID: "settings" },
        ]} />
      <View style={{ flexDirection: "row" }}>
        <Button label="Unlock" onPress={() => locked.set(false)} />
        <Button label="Reject" onPress={() => reject.set(true)} />
      </View>
    </View>
  );
});
