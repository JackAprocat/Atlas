import {
  mkdir,
  readFile,
  writeFile,
  copyFile,
  readdir,
} from "node:fs/promises";
const read = (p) => readFile(p, "utf8");
await mkdir("dist", { recursive: true });
const shapes = await read("assets/countries.svg.fragment");
const demo = (await read("src/template.html"))
  .replace("<!--SHAPES-->", () => shapes)
  .replace(
    "Data ilustrasi</span>",
    'Data ilustrasi · <a href="./index.html">Data resmi</a></span>',
  );
const official = (await read("src/official.html")).replace(
  "<!--SHAPES-->",
  () => shapes,
);
await writeFile("dist/index.html", official);
await writeFile("dist/simulasi.html", demo);
await writeFile(
  "dist/style.css",
  (await read("src/style.css")) + "\n" + (await read("src/official.css")),
);
for (const f of [
  "official.js",
  "map.js",
  "market.mjs",
  "labels.js",
  "partition.js",
  "comparisons.js",
])
  await copyFile("src/" + f, "dist/" + f);
await copyFile("src/demo.js", "dist/app.js");
await copyFile("assets/references.js", "dist/references.js");
const datasets = [];
for (const file of (await readdir("data/observations"))
  .filter((f) => f.endsWith(".json"))
  .sort())
  datasets.push(JSON.parse(await read("data/observations/" + file)));
if (!datasets.some((d) => d.revisions.at(-1).records.length))
  throw Error("Snapshot resmi kosong.");
await writeFile("dist/market.json", JSON.stringify(datasets));
console.log("Build selesai:", datasets.length, "seri bulanan.");
