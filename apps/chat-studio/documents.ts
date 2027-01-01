import { signal } from "nsh";
import { compressImage } from "maomi-ui";
import { AgentError, type Dict, type FileReference } from "maomi-ui-chat/ai";
import type { ComposerOptions } from "maomi-ui-chat/runtime";
import { csv } from "./dashboard";
import { imageSizes, type Generation } from "./generation";

const textTypes = ["txt", "md", "csv", "json", "ts", "js", "py", "log"];
const imageTypes = ["png", "jpg", "jpeg"];
const maxText = 32 * 1024;
const maxImage = 10 * 1024 * 1024;
const maxEncoded = 1536 * 1024;
export const isPicture = (name: string) => /\.(?:png|jpe?g)$/i.test(name);
const mime = (file: File) => /\.png$/i.test(file.name) ? "image/png" : "image/jpeg";
async function dataURL(file: File) {
  return ["data:", mime(file), ";base64,", Buffer.from(await file.arrayBuffer()).toString("base64")].join("");
}

// File references in messages contain only IDs and metadata. Bytes stay local to this room.
export function documents(preferences?: () => Generation) {
  const texts = new Map([["sample", csv]]);
  const pictures = new Map<string, { image: File; thumbnail: string }>();
  const vision = () => preferences?.().vision ?? "off";
  const preview = signal<File>();
  const files: ComposerOptions["files"] = {
    maxFiles: 3, maxBytes: preferences ? maxImage : maxText,
    get images() { return vision() !== "off"; },
    get accept() { return preferences ? [...textTypes, ...imageTypes] : textTypes; },
    validate(file) {
      if (!isPicture(file.name)) {
        if (file.type.startsWith("image/")) return "仅支持 PNG、JPEG 图片";
        if (file.size > maxText) return "文本附件不能超过 32 KiB";
      } else {
        if (vision() === "off") return "请先在输入框的模型设置中开启视觉输入";
        if (!file.size || (file.type && !["application/octet-stream", "image/jpg", mime(file)].includes(file.type)))
          return "请选择有效的 PNG 或 JPEG 图片";
      }
    },
    candidates: () => [{ id: "sample", name: "请求样本.csv", mime: "text/csv", size: csv.length }],
    thumbnail: file => pictures.get(file.id)?.thumbnail,
    onPreview: file => preview.set(pictures.get(file.id)?.image),
    async upload(file, { signal, progress, thumbnail }) {
      const id = crypto.randomUUID();
      progress(15);
      if (!isPicture(file.name)) {
        const text = await file.text();
        signal.throwIfAborted();
        texts.set(id, text);
        return { id, discard: () => texts.delete(id) };
      }
      // The composer decodes and validates the image to prepare its own small preview first.
      if (!thumbnail || thumbnail.size > maxEncoded) throw new AgentError("invalid_image");
      const thumb = await dataURL(thumbnail);
      progress(40);
      const image = await compressImage(file, { maxDimension: imageSizes.high, maxBytes: maxEncoded, quality: 0.88 }, signal);
      signal.throwIfAborted();
      if (image.size > maxEncoded) throw new AgentError("invalid_image");
      pictures.set(id, { image, thumbnail: thumb });
      return { id, discard: () => pictures.delete(id) };
    },
  };
  function read(id: string) {
    const value = texts.get(id);
    if (value === undefined) throw new AgentError("missing_file");
    return value;
  }
  async function part(file: FileReference, signal: AbortSignal): Promise<Dict> {
    if (!isPicture(file.name)) return { type: "text", text: "附件 " + file.name + "\n" + read(file.id) };
    const detail = vision();
    // Turning vision off also omits earlier pictures when rebuilding the next request's history.
    if (detail === "off") return { type: "text", text: "[视觉已关闭，图片未发送]" };
    const original = pictures.get(file.id);
    if (!original) throw new AgentError("missing_file");
    const scaled = detail === "high" ? original.image : await compressImage(original.image,
      { maxDimension: imageSizes[detail], maxBytes: maxEncoded, quality: 0.86 }, signal);
    const url = await dataURL(scaled);
    signal.throwIfAborted();
    return { type: "image_url", image_url: { url, detail } };
  }
  return { files, read, preview, part };
}
