import { mount, token, View } from "nsh";
import { Window } from "../src/framework/platform";
import { VideoExample } from "./video";

mount(() => (
  <Window id="main" title="本地视频" defaultSize={{ width: 800, height: 640 }}>
    <View style={{ flex: 1, padding: 24, backgroundColor: token("background") }}>
      <VideoExample />
    </View>
  </Window>
));
