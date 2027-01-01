import type { RichNodeJSON } from "maomi-ui-editor/rich";
import type { Sample } from "./Documents";
import type { Glyph } from "./Tools";
import cover from "./samples/valley.jpg?url";
import light from "./samples/light.ts?url";
import notes from "./samples/field-notes.md?url";
import letter from "./samples/letter.html?url";

async function asset(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Cannot load example");
  return response;
}

async function journal() {
  const photo = Buffer.from(await (await asset(cover)).arrayBuffer()).toString("base64");
  const text = (value: string, bold = false): RichNodeJSON => ({
    type: "text", text: value, marks: bold ? [{ type: "bold" }] : [],
  });
  const paragraph = (...content: RichNodeJSON[]): RichNodeJSON => ({ type: "paragraph", content });
  const row = (values: string[], header = false): RichNodeJSON => ({
    type: "tableRow", content: values.map(value => ({
      type: header ? "tableHeader" : "tableCell", content: [paragraph(text(value))],
    })),
  });
  const content: RichNodeJSON[] = [
    { type: "heading", attrs: { level: 2 }, content: [text("山谷的第一束光")] },
    paragraph(text("06:18  ·  北岸栈道", true), text("     晨雾越过松林，最远的山脊先亮了起来。")),
    paragraph({ type: "image", attrs: { src: "data:image/jpeg;base64," + photo, alt: "山谷与湖面", width: 650, height: 395 } }),
    paragraph(text("我在栈道尽头架好相机。风停了几秒，湖里多出了一座山。")),
    paragraph(text("拍摄记录", true)),
    { type: "table", content: [
      row(["机位", "时间", "镜头"], true), row(["北岸栈道", "05:53", "24 mm"]), row(["山脊", "06:18", "85 mm"]),
    ] },
    paragraph(text("下次出发前")),
    { type: "bulletList", content: ["提前半小时上山，等第一班渡船。", "带一块偏振镜，试试不同角度的倒影。"]
      .map(value => ({ type: "listItem", content: [paragraph(text(value))] })) },
    paragraph({ type: "text", text: "Maomi UI 项目主页", marks: [{ type: "link", attrs: { href: "https://github.com/whuanle/nsh_maomiui" } }] }),
  ];
  return JSON.stringify({ version: 1, doc: { type: "doc", content } });
}

const original = `export const location = "南岸";
export const sunrise = "06:28";

const equipment = [
  "相机",
  "三脚架",
  "快门线",
];

function pack() {
  return equipment.join("、");
}

export function itinerary() {
  const title = "晨光计划";
  const departure = "06:00";
  return { title, departure, location };
}
`;

export const samples: (Sample & { title: string; component: string; icon: Glyph })[] = [
  { id: "note", title: "图文笔记", component: "RichEditor", icon: "note",
    name: "山谷手记.maomi", mode: "edit", content: journal },
  { id: "source", title: "代码编辑", component: "Editor", icon: "code",
    name: "light.ts", mode: "edit", content: async () => (await asset(light)).text() },
  { id: "markdown", title: "Markdown", component: "Editor + TextView", icon: "markdown",
    name: "field-notes.md", mode: "split", content: async () => (await asset(notes)).text() },
  { id: "html", title: "HTML 阅读", component: "TextView", icon: "html",
    name: "letter.html", mode: "read", content: async () => (await asset(letter)).text() },
  { id: "review", title: "差异审阅", component: "DiffView", icon: "diff",
    name: "itinerary.ts", mode: "diff", original,
    content: () => original.replace("南岸", "北岸").replace("06:28", "06:18")
      .replace('  "快门线",', '  "偏振镜",\n  "备用电池",').replace("06:00", "05:30").replace("location };", "location, items: pack() };") },
];
