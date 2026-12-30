import { mkdir, readFile, writeFile, rename, rm } from "node:fs/promises";
import { parseArgs } from "node:util";
import { setTimeout as sleep } from "node:timers/promises";
import { randomUUID } from "node:crypto";
import { normalize } from "./normalize.mjs";
const { values } = parseArgs({
  options: {
    reporters: { type: "string" },
    periods: { type: "string" },
    flows: { type: "string" },
    products: { type: "string" },
    refresh: { type: "boolean" },
    recent: { type: "string" },
  },
});
const config = JSON.parse(await readFile("data/coverage.json", "utf8"));
if (values.recent) {
  const count = Number(values.recent);
  if (values.periods || !Number.isInteger(count) || count < 1 || count > 60)
    throw Error("--recent harus 1–60 dan digunakan sendiri tanpa --periods.");
  const now = new Date();
  config.periods = Array.from({ length: count }, (_, i) =>
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i - 1, 1))
      .toISOString()
      .slice(0, 7)
      .replace("-", ""),
  );
}
for (const [field, pattern] of Object.entries({
  reporters: /^[1-9]\d{0,2}$/,
  periods: /^\d{4}(0[1-9]|1[0-2])$/,
  flows: /^[MX]$/,
  products: /^\d{6}$/,
})) {
  const selected = values[field]?.split(",") || config[field];
  if (!selected.length || !selected.every((x) => pattern.test(x)))
    throw Error("Filter tidak valid: " + field);
  config[field] = [...new Set(selected.map(String))].sort();
}
const token = process.env.COMTRADE_API_KEY;
const limit = token ? 100000 : 500;
const folder = "data/observations";
await mkdir(folder, { recursive: true });
let last = 0;
async function fetchBatch(reporter, period, flow, codes) {
  const url = new URL(
    "https://comtradeapi.un.org/" +
      (token ? "data/v1/get" : "public/v1/preview") +
      "/C/M/HS",
  );
  url.search = new URLSearchParams({
    reporterCode: reporter,
    period,
    flowCode: flow,
    cmdCode: codes.join(","),
    partner2Code: "0",
    customsCode: "C00",
    motCode: "0",
    maxRecords: String(limit),
    includeDesc: "true",
  });
  for (let attempt = 0; attempt < 5; attempt++) {
    await sleep(Math.max(0, 1250 - (Date.now() - last)));
    last = Date.now();
    let response;
    try {
      response = await fetch(url, {
        headers: token ? { "Ocp-Apim-Subscription-Key": token } : {},
        signal: AbortSignal.timeout(30000),
      });
    } catch (error) {
      if (attempt === 4) throw error;
      await sleep(1500 * 2 ** attempt);
      continue;
    }
    if (response.status === 429 || response.status >= 500) {
      if (attempt === 4)
        throw Error(
          "UN Comtrade HTTP " +
            response.status +
            "; jalankan ulang untuk melanjutkan.",
        );
      const wait = response.headers.get("retry-after");
      await sleep(Math.max(2500 * 2 ** attempt, (Number(wait) || 0) * 1000));
      continue;
    }
    if (!response.ok) throw Error("UN Comtrade HTTP " + response.status);
    const json = await response.json();
    if (
      json.error ||
      !Array.isArray(json.data) ||
      json.count !== json.data.length
    )
      throw Error("Respons tidak lengkap.");
    if (json.count >= limit) {
      if (codes.length === 1)
        throw Error(
          "Batas respons tercapai untuk " +
            codes[0] +
            ". Gunakan akses terdaftar.",
        );
      const mid = Math.ceil(codes.length / 2);
      await fetchBatch(reporter, period, flow, codes.slice(0, mid));
      await fetchBatch(reporter, period, flow, codes.slice(mid));
      return;
    }
    const snapshots = normalize(json.data, { reporter, period, flow, codes });
    for (const [hs, records] of Object.entries(snapshots)) {
      const file =
        folder + "/" + [period, reporter, flow, hs].join("-") + ".json";
      const saved = (await load(file)) || {
        period,
        reporter: +reporter,
        flow,
        hs,
        revisions: [],
      };
      const old = saved.revisions.at(-1);
      if (old && JSON.stringify(old.records) === JSON.stringify(records))
        continue;
      saved.revisions.push({
        retrievedAt: new Date().toISOString(),
        source: url.toString(),
        records,
      });
      const tmp = file + "." + randomUUID() + ".tmp";
      await writeFile(tmp, JSON.stringify(saved) + "\n");
      await rename(tmp, file);
    }
    console.log(period, reporter, flow, json.count, "baris");
    return;
  }
}
async function load(file) {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (e) {
    if (e.code === "ENOENT") return null;
    throw e;
  }
}
await mkdir(".sync.lock").catch((e) => {
  throw Error("Sinkronisasi lain aktif atau lock perlu diperiksa: " + e.code);
});
try {
  for (const period of config.periods)
    for (const reporter of config.reporters)
      for (const flow of config.flows) {
        const missing = [];
        for (const hs of config.products) {
          if (
            values.refresh ||
            !(await load(
              folder + "/" + [period, reporter, flow, hs].join("-") + ".json",
            ))
          )
            missing.push(hs);
        }
        for (let i = 0; i < missing.length; i += 5)
          await fetchBatch(reporter, period, flow, missing.slice(i, i + 5));
      }
} finally {
  await rm(".sync.lock", { recursive: true });
}
