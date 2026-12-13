// Only stage locally supplied originals. Public builds use the type treatment.
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const source = process.env.FIVE_STAR_PHOTOS;
if (source) {
  const dir = "assets-private/triple-j-five-star";
  await fs.mkdir(dir, { recursive: true });
  const manifest = {};
  for (const name of ["tenderloin", "brisket"]) {
    const photo = sharp(path.join(source, name + ".jpg"));
    const { width, height } = await photo.metadata();
    const widths = [480, 800, 1080].filter((w) => w < width);
    widths.push(width);
    for (const w of widths) {
      await photo
        .clone()
        .resize(w)
        .webp({ quality: 78 })
        .toFile(path.join(dir, name + "-" + w + ".webp"));
      await photo
        .clone()
        .resize(w)
        .avif({ quality: 46 })
        .toFile(path.join(dir, name + "-" + w + ".avif"));
    }
    manifest[name] = { kind: "photo", width, height, widths, formats: ["avif", "webp"] };
  }
  // Discard only obsolete sizes from this generator, preserving other local files.
  for (const file of await fs.readdir(dir)) {
    const match = /^(tenderloin|brisket)-(\d+)\.(avif|webp)$/.exec(file);
    if (match && !manifest[match[1]].widths.includes(Number(match[2]))) await fs.unlink(path.join(dir, file));
  }
  await fs.writeFile(path.join(dir, "images.json"), JSON.stringify(manifest));
}
