// Standalone console sample used by the desktop test. It has no UI dependency.
const paint = (code, text) => "\x1b[" + code + "m" + text + "\x1b[0m";
const cells = (start, length, width) => Array.from({ length }, (_, i) =>
  paint("48;5;" + (start + i), " ".repeat(width))).join("");

console.log(paint(1, "Console") + "   " + process.env.TERM + "   " + process.env.COLORTERM);
console.log("  " + paint("1;32", "PASS") + "   " + paint(36, "GET") + " /health    " + paint(92, "200 OK") + "      普通文本");
console.log("  " + paint("1;33", "WARN") + "   " + paint(36, "GET") + " /search    " + paint("38;5;208", "429 Retry") + "   256 色");
console.error("  " + paint("1;31", "ERROR") + "  " + paint(35, "PUT") + " /orders    " + paint(91, "503 Busy") + "    stderr");
// An escape sequence may span separate PTY reads.
process.stdout.write("  \x1b[38;2;222;");
await new Promise(resolve => setTimeout(resolve, 45));
process.stdout.write("81;151mRGB 真彩\x1b[39m   恢复默认   " + paint(4, "Underline") + "   " + paint(7, " 反显 ") + "\n");

const names = ["Black", "Red", "Green", "Yellow", "Blue", "Magenta", "Cyan", "White"];
for (const [label, start] of [["\n标准色", 30], ["高亮色", 90]]) {
  console.log(label + "    " + names.map((name, i) => paint(start + i, name.padEnd(9))).join(""));
}
console.log("\n索引色    " + cells(0, 16, 4));
for (let i = 16; i < 232; i += 36) console.log("          " + cells(i, 36, 2));
console.log("灰阶      " + cells(232, 24, 3));
console.log("RGB       " + Array.from({ length: 72 }, (_, i) =>
  paint("48;2;" + (38 + 3 * i) + ";" + (221 - i * 2) + ";" + (252 - i), " ")).join(""));
