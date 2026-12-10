import { readdir } from "node:fs/promises";
import sharp from "sharp";

// Source plates are retained at desktop resolution. Small screens select these
// lower-bandwidth variants through srcset without changing the artwork's crop.
for (const file of await readdir("assets")) {
  if (
    !file.endsWith(".webp") ||
    file.startsWith("map-") ||
    file.endsWith("-small.webp")
  )
    continue;
  await sharp("assets/" + file)
    .resize({ width: 720, withoutEnlargement: true })
    .webp({ quality: 74 })
    .toFile("assets/" + file.replace(".webp", "-small.webp"));
}
