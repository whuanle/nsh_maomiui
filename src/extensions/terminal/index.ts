import { platform } from "nsh";

export { Terminal } from "nsh/base";
export type { TerminalProps, TerminalRef } from "nsh/base";

/** Check the host for the terminal view without starting a process. */
export function canMountTerminal(): boolean {
  return platform.idiom !== "terminal" && platform.name === platform.os;
}
