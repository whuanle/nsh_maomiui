import { Image, mount, OffscreenCanvas, signal, Text, View } from "nsh";
import { Window } from "nsh/desktop";
import { Button, compressImage, FileUpload } from "../src/framework";
import { canvasPixels } from "../src/framework/platform/images/canvas-pixels";
import dawn from "../cases/media/dawn.png";

async function dimensions(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const { width, height } = await Image.getSize(url);
    return width + "x" + height;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function Compression() {
  const result = signal("");
  const selection = signal("");
  const upload = signal("");
  const errors = signal(0);
  async function run() {
    try {
      result.set("Loading sample");
      const blob = await (await fetch(dawn.url)).blob();
      const file = new File([blob], "sunrise.png", { type: "image/png" });
      result.set("Scaling PNG");
      const png = await compressImage(file, { maxDimension: 160, maxBytes: 9000 });
      result.set("Encoding JPEG");
      const jpeg = await compressImage(file, { format: "jpeg", maxDimension: 320, quality: 0.9 });
      result.set("Recompressing JPEG");
      const smaller = await compressImage(jpeg, { quality: 0.4 });
      result.set("Cropping");
      const cropped = await compressImage(file, { crop: { x: 40, y: 10, width: 240, height: 160 }, maxDimension: 120 });
      result.set("Limiting bytes");
      const limited = await compressImage(file, { maxBytes: 1900 });
      if (limited.size > 1900) throw new Error("Exceeded the byte limit");
      try {
        await compressImage(file, { maxBytes: 1, maxDimension: 1 });
        throw new Error("Expected impossible byte limit to fail");
      } catch (error) {
        if (!(error instanceof RangeError && error.message.includes("maxBytes"))) throw error;
      }
      result.set("Checking pixels");
      const decoded = await compressImage(smaller, { format: "png", maxDimension: 160 });
      const { data } = await canvasPixels(decoded, 160, 90);
      // Sample the yellow sun and navy sky to catch a skipped draw or a blank JPEG.
      const sun = (40 * 160 + 92) * 4;
      if (data[sun] <= 200 || data[sun + 1] <= 140 || data[0] >= 100 || data[3] !== 255) {
        throw new Error("Lost image content during JPEG conversion");
      }
      const canvas = new OffscreenCanvas(16, 8);
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ff0000";
      ctx.fillRect(8, 0, 8, 8);
      const source = new File([await canvas.convertToBlob({ scale: 1 })], "alpha.png", { type: "image/png" });
      const alpha = await compressImage(source, { maxDimension: 8 });
      const pixels = await canvasPixels(alpha, 8, 4);
      if (pixels.data[3] !== 0 || pixels.data[31] !== 255) throw new Error("Lost PNG transparency");
      const region = await compressImage(source, { crop: { x: 8, y: 0, width: 8, height: 8 } });
      const red = await canvasPixels(region, 8, 8);
      if (red.data[0] !== 255 || red.data[3] !== 255) throw new Error("Incorrect crop origin");
      const body = new FormData();
      body.append("image", smaller);
      const part = body.get("image") as File;
      if (png.size >= file.size || part.size >= jpeg.size) throw new Error("Compression did not reduce the sample");
      result.set("Checking dimensions");
      result.set([
        await dimensions(file), await dimensions(png), await dimensions(jpeg), await dimensions(cropped),
        jpeg.name, part.type,
      ].join(" "));
    } catch (error) {
      result.set(String(error));
    }
  }
  return (
    <View style={{ gap: 10 }}>
      <Button label="Compress" onPress={run} />
      <Text>{result()}</Text>
      <FileUpload testID="compress" listType="picture" compress={{ maxDimension: 160 }}
        multiple autoUpload onError={() => errors.update(n => n + 1)}
        onChange={files => selection.set(files.map(f => f.name).join(","))}
        onUpload={files => upload.set(files.map(f => f.name + ":" + f.size).join(","))} />
      <Text>{"selected " + selection()}</Text>
      <Text>{"sent " + upload()}</Text>
      <Text>{"errors " + errors()}</Text>
    </View>
  );
}

mount(() => <Window id="main"><Compression /></Window>);
