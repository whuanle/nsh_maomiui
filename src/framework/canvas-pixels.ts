import { inflateSync } from "zlib";

// NSH exposes an encoded PNG rather than getImageData(). Only read the host's
// own non-interlaced 8-bit RGB/RGBA output here, never a user-supplied PNG.
export async function canvasPixels(png: Blob, width: number, height: number, signal?: AbortSignal) {
  const buffer = await png.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const channels = bytes[25] === 6 ? 4 : 3;
  if (view.getUint32(0) !== 0x89504e47 || view.getUint32(16) !== width || view.getUint32(20) !== height ||
      bytes[24] !== 8 || (bytes[25] !== 6 && bytes[25] !== 2) || bytes[28] !== 0) {
    throw new Error("Unsupported canvas PNG format");
  }
  // Concatenate the IDAT payloads in place, skipping chunk headers and CRCs.
  let length = 0;
  for (let offset = 8; offset + 12 <= bytes.length;) {
    const size = view.getUint32(offset);
    if (offset + size + 12 > bytes.length) throw new Error("Incomplete canvas PNG");
    if (view.getUint32(offset + 4) === 0x49444154) {
      bytes.copyWithin(length, offset + 8, offset + 8 + size);
      length += size;
    }
    offset += size + 12;
  }
  const stride = width * channels;
  const expected = (stride + 1) * height;
  const rows = inflateSync(bytes.subarray(0, length), { maxOutputLength: expected });
  if (rows.length !== expected) throw new Error("Incomplete canvas pixels");
  const rgba = new Uint8Array(width * height * 4);
  let lastYield = performance.now();
  for (let y = 0; y < height; y++) {
    const start = y * (stride + 1) + 1;
    const filter = rows[start - 1];
    if (filter > 4) throw new Error("Invalid canvas PNG filter");
    for (let x = 0; filter && x < stride; x++) {
      const index = start + x;
      const left = x >= channels ? rows[index - channels] : 0;
      const up = y ? rows[index - stride - 1] : 0;
      const diagonal = y && x >= channels ? rows[index - stride - 1 - channels] : 0;
      switch (filter) {
        case 1: rows[index] += left; break;
        case 2: rows[index] += up; break;
        case 3: rows[index] += (left + up) >> 1; break;
        case 4: rows[index] += paeth(left, up, diagonal); break;
      }
    }
    if (channels === 4) {
      rgba.set(rows.subarray(start, start + stride), y * stride);
    } else {
      for (let i = start, out = y * width * 4; i < start + stride; i += 3, out += 4) {
        rgba[out] = rows[i];
        rgba[out + 1] = rows[i + 1];
        rgba[out + 2] = rows[i + 2];
        rgba[out + 3] = 255;
      }
    }
    if (performance.now() - lastYield >= 16) {
      await new Promise(resolve => setTimeout(resolve, 0));
      signal?.throwIfAborted();
      lastYield = performance.now();
    }
  }
  return { width, height, data: rgba };
}

function paeth(left: number, up: number, diagonal: number) {
  const estimate = left + up - diagonal;
  const a = Math.abs(estimate - left);
  const b = Math.abs(estimate - up);
  const c = Math.abs(estimate - diagonal);
  if (a <= b && a <= c) return left;
  return b <= c ? up : diagonal;
}
