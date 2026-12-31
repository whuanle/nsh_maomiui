import { withComponentStyles } from "maomi-ui";
import { Terminal as NativeTerminal } from "nsh/base";
import { platform } from "nsh";

export const Terminal = withComponentStyles("Terminal", NativeTerminal, "cursorClass");
export type { TerminalProps, TerminalRef } from "nsh/base";

/** Check the host for the terminal view without starting a process. */
export function canMountTerminal(): boolean {
  return platform.idiom !== "terminal" && platform.name === platform.os;
}

export * from "./session";
