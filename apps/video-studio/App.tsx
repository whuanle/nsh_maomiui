import { mount } from "nsh";
import dawn from "./dawn.mp4";
import logo from "./icon.svg?url";
import { Player } from "./Player";

mount(() => <Player logo={logo} dawn={dawn} />);
