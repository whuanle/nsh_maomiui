import { configureDevTools } from "./framework/shell/devtools";

// Only copied into the dedicated inspector target, including its packaged EXE.
configureDevTools({ enabled: true, locale: "auto", shortcut: "f12", pickShortcut: "mod+shift+c" });
