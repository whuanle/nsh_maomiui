import { cleanup, View, type JSX } from "nsh";
import { useI18n } from "../design/i18n";
import { Image, Svg } from "../controls/media";

// Paths share a 32 × 36 document silhouette. No file data goes into the SVG.
const artwork = {
  pdf: ["#dc3844", "M7 27C9 22 23 20 25 23C27 27 16 23 14 13C13 9 18 9 16 16C14 23 6 32 7 27Z"],
  word: ["#2460c4", "M8 14L11.5 26L16 16L20.5 26L24 14"],
  spreadsheet: ["#118054", "M8 14H24V27H8ZM8 18H24M8 22.5H24M14 14V27"],
  presentation: ["#cd561b", "M14 13V21H22A8 8 0 1 1 14 13ZM18 11V17H24A6 6 0 0 0 18 11Z"],
  archive: ["#a06a11", "M14 5H16M16 8H18M14 11H16M16 14H18M14 17H16M13 21H19L20 28H12ZM15 25H17"],
  video: ["#7643bd", "M9 13H23V27H9ZM14 17L19 20L14 23Z"],
  audio: ["#be3988", "M13 24V15L23 12V22M13 18L23 15M13 24A3 2.5 0 1 1 7 24A3 2.5 0 1 1 13 24M23 22A3 2.5 0 1 1 17 22A3 2.5 0 1 1 23 22"],
  code: ["#4653ba", "M11 16L6 21L11 26M21 16L26 21L21 26M18 13L14 28"],
  text: ["#437393", "M9 14H23M9 18H23M9 22H23M9 26H17"],
  image: ["#087d85", "M7 13H25V27H7ZM7 24L13 18L18 23L21 20L25 24M21 16.5H21.2"],
  font: ["#8b488b", "M8 27L15 12H17L24 27M11 22H21M6 27H10M22 27H26"],
  file: ["#637285", "M10 17H22M10 22H18"],
} as const;

export type FileKind = keyof typeof artwork;
export type FilePreviewMode = "auto" | "icon" | "none";
export type FileIconRenderer = (file: File, kind: FileKind, size: number) => JSX.Element;

const suffixes: Record<FileKind, string> = {
  pdf: "pdf",
  word: "doc docx docm dot dotx odt rtf wps pages",
  spreadsheet: "xls xlsx xlsm xlsb ods csv tsv et numbers",
  presentation: "ppt pptx pptm pps ppsx odp dps key",
  archive: "zip rar 7z tar gz gzip bz2 xz tgz zst jar",
  video: "mp4 mov m4v mkv avi webm flv wmv mpeg mpg 3gp",
  audio: "mp3 wav aac m4a flac ogg oga opus wma mid midi aiff",
  code: "js mjs cjs jsx ts tsx vue svelte html htm css less scss json jsonl yaml yml xml toml sql py rs go java cs c h cpp hpp rb php kt swift sh ps1 bat",
  text: "txt md mdx markdown log ini rst tex",
  image: "jpg jpeg jfif png apng gif bmp webp svg avif heic heif tif tiff ico jxl",
  font: "woff woff2 ttf otf eot",
  file: "",
};

// Keep the index out of applications that don't use file controls.
let kinds: Map<string, FileKind> | undefined;
function kindByName(name: string) {
  const ext = /\.([^.]+)$/.exec(name)?.[1].toLowerCase();
  if (!ext) return;
  if (!kinds) {
    kinds = new Map();
    for (const kind of Object.keys(suffixes) as FileKind[]) {
      for (const suffix of suffixes[kind].split(" ")) if (suffix) kinds.set(suffix, kind);
    }
  }
  return kinds.get(ext);
}

/** Presentation hint only. Use content validation separately for uploads. */
export function getFileKind(file: { name: string; type?: string }): FileKind {
  const mime = file.type?.split(";")[0].trim().toLowerCase() ?? "";
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("audio/")) return "audio";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("font/") || mime.startsWith("application/font-")) return "font";
  if (mime === "application/pdf" || mime === "application/x-pdf") return "pdf";
  if (/wordprocessingml|msword|ms-word|opendocument\.text|\/rtf$/.test(mime)) return "word";
  if (/spreadsheet|ms-excel|\/csv$|tab-separated-values/.test(mime)) return "spreadsheet";
  if (/presentation|powerpoint/.test(mime)) return "presentation";
  if (/json|javascript|typescript|xml|\/html$|\/css$/.test(mime)) return "code";
  const byName = kindByName(file.name);
  if (byName) return byName;
  if (/zip|compressed|\/x-rar|vnd\.rar|x-tar|x-7z|x-xz|zstd/.test(mime)) return "archive";
  return mime.startsWith("text/") ? "text" : "file";
}

function documentIcon(kind: FileKind) {
  const [ink, path] = artwork[kind];
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 36" width="32" height="36">' +
    '<path fill="' + ink + '" d="M6 1H19L29 11V32Q29 35 26 35H6Q3 35 3 32V4Q3 1 6 1Z"/>' +
    '<path fill="#fff" fill-opacity=".42" d="M19 1V8Q19 11 22 11H29Z"/>' +
    '<path stroke="#fff" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round" fill="none" d="' + path + '"/></svg>';
}

interface VisualProps {
  file: File;
  size: number;
  circle: boolean;
  mode?: FilePreviewMode;
  renderIcon?: FileIconRenderer;
}

export function FileVisual(props: VisualProps) {
  const i18n = useI18n();
  return () => {
    if (props.mode === "none") return null;
    const { file, size } = props;
    const kind = getFileKind(file);
    const style = { width: size, height: size, flexShrink: 0, borderRadius: props.circle ? size / 2 : size <= 24 ? 4 : 6 };
    const icon = () => props.renderIcon?.(file, kind, size) ?? (
      <Svg xml={documentIcon(kind)} alt={i18n.t("file.kind." + kind)} style={{ width: size, height: size }} />
    );
    if (kind !== "image" || props.mode === "icon") {
      return <View style={{ ...style, alignItems: "center", justifyContent: "center" }}>{icon()}</View>;
    }
    const url = URL.createObjectURL(file);
    cleanup(() => URL.revokeObjectURL(url));
    return <Image src={url} alt={file.name} style={style} shape={props.circle ? "circle" : "rounded"} fallback={icon()} />;
  };
}
