// Offsets refer to the packaged sources with LF newlines. The catalog stores a
// selection of the real source, so editing, copying and testing use one text.
export type SourcePart = string | [start: number, end: number, indent: number];

export interface ExampleFile {
  file: number;
  parts: SourcePart[];
  native?: ExampleFile;
}

export interface ExampleSection {
  files: ExampleFile[];
  assets: string[];
}

export function exampleText(text: string, section: ExampleFile) {
  const source = text.replaceAll("\r\n", "\n");
  return section.parts.map(part => {
    if (typeof part === "string") return part;
    const [start, end, indent] = part;
    const lines = source.slice(start, end).split("\n");
    const strip = lines[0].length - lines[0].trimStart().length;
    return lines.filter(line => !/^\s*\{(?:\/\* @demo \*\/|props\.footer\?\.\(.*\))\}\s*$/.test(line))
      .map(line => line.trim() ? " ".repeat(indent) + line.slice(strip) : "").join("\n");
  }).join(section.native ? "\n\n" : "\n");
}
