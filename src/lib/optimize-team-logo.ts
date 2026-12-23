import sharp from "sharp";

const LOGO_SIZE = 64;

function asBuffer(body: ArrayBuffer | Buffer): Buffer {
  return Buffer.isBuffer(body) ? body : Buffer.from(body);
}

function isSvg(contentType: string, body: Buffer): boolean {
  if (contentType.includes("svg")) return true;
  const start = body.subarray(0, 80).toString("utf8").trimStart().toLowerCase();
  return start.startsWith("<svg") || start.startsWith("<?xml");
}

/** Shrink raster team logos to the scoreboard display size. SVGs stay as SVG. */
export async function optimizeTeamLogo(
  body: ArrayBuffer | Buffer,
  contentType: string,
): Promise<{ body: Buffer; contentType: string }> {
  const input = asBuffer(body);
  if (isSvg(contentType, input)) {
    return { body: input, contentType: "image/svg+xml" };
  }

  try {
    const output = await sharp(input, { failOn: "none" })
      .rotate()
      .resize(LOGO_SIZE, LOGO_SIZE, { fit: "cover" })
      .webp({ quality: 78 })
      .toBuffer();
    return { body: output, contentType: "image/webp" };
  } catch {
    return { body: input, contentType };
  }
}
