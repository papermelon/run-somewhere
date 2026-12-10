import { mapCourses } from './map-courses.mjs';
import { VectorTile } from "@mapbox/vector-tile";
import { PbfReader } from "pbf";
import sharp from "sharp";
import { layout } from "../courses.js";

const manifest = await (
  await fetch("https://tiles.openfreemap.org/planet")
).json();
const base = manifest.tiles[0];
const palette = {
  landcover: {
    wood: "#496548",
    grass: "#56694e",
    farmland: "#596b50",
    scrub: "#506748",
  },
  landuse: {
    residential: "#52635a",
    industrial: "#59685f",
    commercial: "#59695c",
    cemetery: "#576f53",
    park: "#547852",
  },
  park: "#526f4e",
  water: "#2c5660",
  waterway: "#49737a",
};
for (const [slug, course] of Object.entries(mapCourses)) {
  const { left, top, scale } = layout(course);
  const z = 12,
    n = 2 ** z,
    tileSize = 1 / (n * scale);
  const layers = {
    landcover: [],
    landuse: [],
    park: [],
    water: [],
    waterway: [],
    transportation: [],
  };
  const defs = [];
  for (
    let x = Math.floor(left * n);
    x <= Math.floor((left + 1000 * scale) * n);
    x++
  ) {
    for (
      let y = Math.floor(top * n);
      y <= Math.floor((top + 700 * scale) * n);
      y++
    ) {
      const url = base.replace("{z}", z).replace("{x}", x).replace("{y}", y);
      const response = await fetch(url, { signal: AbortSignal.timeout(25000) });
      if (!response.ok) throw Error("Map tile " + response.status);
      const tile = new VectorTile(
        new PbfReader(new Uint8Array(await response.arrayBuffer())),
      );
      const ox = (x / n - left) / scale,
        oy = (y / n - top) / scale;
      const clip = "t" + x + "_" + y;
      defs.push(
        `<clipPath id="${clip}"><rect x="${ox}" y="${oy}" width="${tileSize + 0.15}" height="${tileSize + 0.15}"/></clipPath>`,
      );
      for (const name of Object.keys(layers)) {
        const layer = tile.layers[name];
        if (!layer) continue;
        const elements = [];
        for (let i = 0; i < layer.length; i++) {
          const f = layer.feature(i),
            cls = f.properties.class;
          const line = f.type === 2;
          if (
            name === "transportation" &&
            ![
              "motorway",
              "trunk",
              "primary",
              "secondary",
              "tertiary",
              "minor",
              "rail",
            ].includes(cls)
          )
            continue;
          if (name === "park" && f.type !== 3) continue;
          const color =
            name === "transportation"
              ? cls === "rail"
                ? "#66736a"
                : "#778278"
              : typeof palette[name] === "string"
                ? palette[name]
                : palette[name]?.[cls];
          if (!color || f.type === 1) continue;
          const width =
            name === "waterway"
              ? 0.9
              : ["motorway", "trunk", "primary"].includes(cls)
                ? 1.5
                : 0.64;
          const geom = f
            .loadGeometry()
            .map(
              (ring) =>
                ring
                  .map(
                    (p, j) =>
                      (j ? "L" : "M") +
                      (ox + (p.x / layer.extent) * tileSize).toFixed(1) +
                      " " +
                      (oy + (p.y / layer.extent) * tileSize).toFixed(1),
                  )
                  .join("") + (line ? "" : "Z"),
            )
            .join("");
          elements.push(
            `<path d="${geom}" ${line ? 'fill="none" stroke="' + color + '" stroke-width="' + width + '"' : 'fill="' + color + '" fill-rule="evenodd"'}/>`,
          );
        }
        layers[name].push(
          `<g clip-path="url(#${clip})">${elements.join("")}</g>`,
        );
      }
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="1260" viewBox="0 0 1000 700"><defs>${defs.join("")}</defs><rect width="1000" height="700" fill="#536655"/>${Object.values(layers).flat().join("")}</svg>`;
  await sharp(Buffer.from(svg))
    .webp({ quality: 86 })
    .toFile("assets/map-" + slug + ".webp");
  console.log(slug + " map built");
}
