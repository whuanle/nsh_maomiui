import { mount, Scroll, token } from "nsh";
import { Window } from "maomi-ui/platform";
import { VideoStudio } from "./video-studio";

mount(() => <Window id="main" title="Maomi Media Desk" defaultSize={{ width: 920, height: 790 }}>
  <Scroll style={{ flex: 1, backgroundColor: token("background") }} contentStyle={{ padding: 18 }}>
    <VideoStudio />
  </Scroll>
</Window>);
