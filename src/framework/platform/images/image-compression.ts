import { Image, OffscreenCanvas } from "nsh";
import { canvasPixels } from "./canvas-pixels";
import { encodeJpeg } from "./jpeg-encoder";

export interface ImageCompressionOptions {
  /** Longest output edge in pixels, default 1600. Smaller images are never enlarged. */
  maxDimension?: number;
  /** JPEG quality, 0 to 1. Defaults to 0.8. */
  quality?: number;
  /** Reduce dimensions further to fit this many bytes, or reject if impossible. */
  maxBytes?: number;
  /** Keep the original format by default. JPEG flattens transparency onto white. */
  format?: "png" | "jpeg";
  /** Region of the source image in pixels, before scaling. */
  crop?: { x: number; y: number; width: number; height: number };
}

function inputFormat(file: File) {
  const mime = file.type.toLowerCase().split(";")[0].trim();
  if (mime === "image/jpeg" || mime === "image/jpg") return "jpeg";
  if (mime === "image/png") return "png";
  if (mime && mime !== "application/octet-stream") return;
  if (/\.jpe?g$/i.test(file.name)) return "jpeg";
  if (/\.png$/i.test(file.name)) return "png";
}

// A native canvas may silently skip a truncated image even when getSize
// could read its header. Check the container before drawing it.
function isStaticImage(buffer: ArrayBuffer, format: "jpeg" | "png") {
  const view = new DataView(buffer);
  if (format === "jpeg") {
    if (buffer.byteLength >= 4 && view.getUint16(0) === 0xffd8) {
      for (let i = buffer.byteLength - 2; i >= 2; i--) {
        if (view.getUint16(i) === 0xffd9) return true;
      }
    }
    throw new Error("Invalid or incomplete JPEG");
  }
  if (buffer.byteLength < 33 || view.getUint32(0) !== 0x89504e47 || view.getUint32(4) !== 0x0d0a1a0a ||
      view.getUint32(12) !== 0x49484452) throw new Error("Invalid PNG");
  let hasPixels = false;
  for (let offset = 8; offset + 12 <= buffer.byteLength;) {
    const length = view.getUint32(offset);
    const tag = view.getUint32(offset + 4);
    offset += length + 12;
    if (offset > buffer.byteLength) break;
    if (tag === 0x6163544c) return false; // acTL: preserve APNG animation
    if (tag === 0x49444154 && length) hasPixels = true; // IDAT
    if (tag === 0x49454e44 && hasPixels) return true; // IEND
  }
  throw new Error("Incomplete PNG");
}

function outputName(name: string, format: "png" | "jpeg") {
  const extension = format === "png" ? ".png" : ".jpg";
  return name.replace(/\.[^.]*$/, "") + extension;
}

/** Prepare a static PNG or JPEG locally. Other files pass through unchanged. */
export async function compressImage(file: File, options: ImageCompressionOptions = {}, signal?: AbortSignal): Promise<File> {
  signal?.throwIfAborted();
  const original = inputFormat(file);
  if (!original) return file;
  const { maxDimension = 1600, quality = 0.8, maxBytes, format = original, crop } = options;
  if (!Number.isSafeInteger(maxDimension) || maxDimension < 1 || maxDimension > 16384) {
    throw new RangeError("maxDimension must be an integer from 1 to 16384");
  }
  if (maxBytes !== undefined && (!Number.isSafeInteger(maxBytes) || maxBytes < 1)) {
    throw new RangeError("maxBytes must be a positive integer");
  }
  if (!Number.isFinite(quality) || quality < 0 || quality > 1) throw new RangeError("quality must be between 0 and 1");
  if (format !== "png" && format !== "jpeg") throw new TypeError("Unsupported image format");
  const buffer = await file.arrayBuffer();
  signal?.throwIfAborted();
  if (!isStaticImage(buffer, original)) return file;
  // NSH 0.8.1's native canvas skips long concatenated QuickJS strings.
  // join produces a flat URL that drawImage can record, including on Windows.
  const base64 = Buffer.from(buffer).toString("base64");
  const url = ["data:image/", original, ";base64,", base64].join("");
  const size = await Image.getSize(url);
  const region = crop ?? { x: 0, y: 0, width: size.width, height: size.height };
  const { x, y, width, height } = region;
  if (![x, y, width, height].every(Number.isSafeInteger) || x < 0 || y < 0 || width < 1 || height < 1 ||
      x + width > size.width || y + height > size.height) {
    throw new RangeError("Crop must be a non-empty rectangle inside the image " + size.width + "x" + size.height);
  }
  const longest = Math.max(width, height);
  let edge = Math.min(longest, maxDimension);
  const canKeep = !crop && original === format && longest <= maxDimension && file.size <= (maxBytes ?? Infinity);
  const name = original === format ? file.name : outputName(file.name, format);
  // Always sample the original, avoiding repeated lossy encoding and cumulative rounding.
  while (edge >= 1) {
    signal?.throwIfAborted();
    const w = Math.max(1, Math.round(width * edge / longest));
    const h = Math.max(1, Math.round(height * edge / longest));
    if (format === "jpeg" && (w * 4 + 1) * h > 64 * 1024 * 1024) {
      throw new RangeError("JPEG output is too large. Reduce maxDimension");
    }
    const canvas = new OffscreenCanvas(w, h);
    const context = canvas.getContext("2d");
    if (format === "jpeg") {
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, w, h);
    }
    context.drawImage(url, x, y, width, height, 0, 0, w, h);
    const png = await canvas.convertToBlob({ scale: 1 });
    signal?.throwIfAborted();
    const data = format === "png" ? png : await encodeJpeg(
      await canvasPixels(png, w, h, signal), Math.max(1, Math.round(quality * 100)), signal,
    );
    const result = new File([data], name, { type: "image/" + format, lastModified: file.lastModified });
    if (canKeep && file.size <= result.size) return file;
    if (maxBytes === undefined || result.size <= maxBytes) return result;
    if (edge === 1) break;
    const ratio = Math.min(0.85, Math.sqrt(maxBytes / result.size) * 0.95);
    edge = Math.max(1, Math.floor(edge * ratio));
  }
  throw new RangeError("Cannot fit the image within maxBytes");
}
