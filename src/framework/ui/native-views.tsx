import { withComponentStyles } from "./design/component-styles";
import {
  MenuBar as NativeMenuBar,
  NavPage as NativeNavPage,
  NavStack as NativeNavStack,
  Scrollbar as NativeScrollbar,
  TitleBar as NativeTitleBar,
} from "nsh/base";
import { Canvas as NativeCanvas } from "nsh";

export const Canvas = withComponentStyles("Canvas", NativeCanvas);
export const MenuBar = withComponentStyles("MenuBar", NativeMenuBar,
  "titleClass", "popupClass", "itemClass", "shortcutClass", "checkClass", "separatorClass");
export const NavPage = withComponentStyles("NavPage", NativeNavPage, "headerClass");
export const NavStack = withComponentStyles("NavStack", NativeNavStack);
export const Scrollbar = withComponentStyles("Scrollbar", NativeScrollbar, "thumbClass");
export const TitleBar = withComponentStyles("TitleBar", NativeTitleBar);
