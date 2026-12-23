import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { optimizeTeamLogo } from "./optimize-team-logo";

describe("optimizeTeamLogo", () => {
  it("shrinks a large raster logo to a 64px webp", async () => {
    const input = await sharp({
      create: { width: 450, height: 450, channels: 3, background: { r: 20, g: 80, b: 160 } },
    })
      .jpeg()
      .toBuffer();

    const optimized = await optimizeTeamLogo(input, "image/jpeg");
    const meta = await sharp(optimized.body).metadata();

    expect(optimized.contentType).toBe("image/webp");
    expect(meta.format).toBe("webp");
    expect(meta.width).toBe(64);
    expect(meta.height).toBe(64);
    expect(optimized.body.byteLength).toBeLessThan(input.byteLength);
  });

  it("leaves SVG logos unchanged", async () => {
    const svg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72"><rect width="72" height="72"/></svg>',
    );

    const optimized = await optimizeTeamLogo(svg, "image/svg+xml");

    expect(optimized.contentType).toBe("image/svg+xml");
    expect(Buffer.from(optimized.body).equals(svg)).toBe(true);
  });
});
