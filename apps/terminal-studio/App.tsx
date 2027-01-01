import { mount } from "nsh";
import icon from "./icon.svg";
import { Desktop } from "./Desktop";
import { LogToolbar } from "./LogToolbar";

mount(() => <Desktop icon={icon} logToolbar={pane => <LogToolbar pane={pane} />} />);
