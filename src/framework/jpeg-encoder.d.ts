export function encodeJpeg(
  image: { width: number; height: number; data: Uint8Array },
  quality: number,
  signal?: AbortSignal,
): Promise<Uint8Array>;
