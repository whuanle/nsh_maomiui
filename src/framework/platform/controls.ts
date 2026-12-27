import { Clipboard, Picker, type ClipboardItem, type PickFilesOptions, type PickImagesOptions } from "nsh";
import { invoke } from "./result";

export function createClipboard(clipboard = Clipboard) {
  return {
    native: clipboard === Clipboard,
    readText: () => invoke(() => clipboard.readText()),
    writeText: (text: string) => invoke(() => clipboard.writeText(text), state => state === "failed" ? "failed" : undefined),
    write: (item: ClipboardItem) => invoke(() => clipboard.write(item), state => state === "failed" ? "failed" : undefined),
    readFiles: () => invoke(() => clipboard.readFiles()),
    readImage: () => invoke(() => clipboard.readImage()),
    writeImage: (src: string) => invoke(() => clipboard.writeImage(src)),
  };
}

export function createPicker(picker = Picker) {
  return {
    files: (options?: PickFilesOptions) => invoke(() => picker.pickFiles(options), files => files.length ? undefined : "cancelled"),
    images: (options?: PickImagesOptions) => invoke(() => picker.pickImages(options), images => images.length ? undefined : "cancelled"),
  };
}
