import { mount } from "nsh";
import icon from "./icon.svg";
import { Desktop } from "../Desktop";
import { openLocalPty } from "../../../examples/terminal/bridge";

mount(() => <Desktop icon={icon} create={openLocalPty} />);
