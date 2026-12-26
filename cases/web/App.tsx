import { host, mount, token, View } from "nsh";
import { SliderDemo } from "./Slider";
import { TextAreaDemo } from "./TextArea";
import { OtpInputDemo } from "./OtpInput";
import { CalendarDemo } from "./Calendar";
import { SwitchDemo } from "./Switch";
import { DialogDemo } from "./Dialog";

function Example() {
  switch (host.params.demo) {
    case "TextArea": return <TextAreaDemo />;
    case "OtpInput": return <OtpInputDemo />;
    case "Calendar": return <CalendarDemo />;
    case "Switch": return <SwitchDemo />;
    case "Dialog": return <DialogDemo />;
    default: return <SliderDemo />;
  }
}

mount(() => (
  <View style={{ flex: 1, justifyContent: "center", padding: 12, backgroundColor: token("card") }}>
    <Example />
  </View>
));
