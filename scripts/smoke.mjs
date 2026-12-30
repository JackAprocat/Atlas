import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
const server = spawn(process.execPath, ["scripts/serve.mjs"], {
  env: { ...process.env, PORT: "0", HOST: "127.0.0.1" },
  stdio: ["ignore", "pipe", "inherit"],
});
let browser;
try {
  const [message] = await once(server.stdout, "data");
  const port = String(message).match(/port (\d+)/)?.[1];
  assert.ok(port);
  const origin = "http://127.0.0.1:" + port;
  browser = await chromium.launch({
    headless: true,
    ...(process.env.BROWSER_PATH
      ? { executablePath: process.env.BROWSER_PATH }
      : {}),
  });
  const p = await browser.newPage({
    viewport: { width: 1440, height: 960 },
    acceptDownloads: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.goto(origin);
  await p.click("#month");
  await p.click('[data-month="202411"]');
  await p.waitForFunction(
    () => document.querySelectorAll(".route").length === 5,
  );
  const snapshot = JSON.parse(await readFile("dist/market.json", "utf8"));
  const series = snapshot.find(
    (d) =>
      d.period === "202411" &&
      d.flow === "M" &&
      d.reporter === 156 &&
      d.hs === "090111",
  );
  const records = series.revisions.at(-1).records;
  const world = records.find((r) => r.partner === 0);
  assert.ok(
    (await p.locator("#metricValue").innerText()).includes(
      (world.usd / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 2 }),
    ),
  );
  const [download] = await Promise.all([
    p.waitForEvent("download"),
    p.click("#export"),
  ]);
  const csv = await readFile(await download.path(), "utf8");
  assert.ok(csv.includes(String(world.usd)));
  assert.equal(csv.trim().split("\r\n").length, records.length + 1);
  await p.click("#allpartners");
  await p.click("#showAll");
  await p.waitForFunction(() => document.querySelectorAll(".route").length > 5);
  await p.locator(".partnerrow").first().click();
  assert.match(await p.locator("dialog").innerText(), /Nilai per ton/);
  await p.click("#close");
  await p.click("#sell");
  assert.equal(await p.locator("#partnerTitle").innerText(), "Negara tujuan");
  await p.click("#buy");
  await p.click("#history");
  assert.ok((await p.locator("[data-period]").count()) >= 6);
  await p.click('[data-period="202410"]');
  await p.click("#compare");
  assert.ok((await p.locator("[data-market]").count()) >= 2);
  await p.click('[data-market="360"]');
  assert.equal(await p.locator("#countryName").innerText(), "Indonesia");
  await p.click("#heatNav");
  await p.selectOption("#heatMonth", "202411");
  await p.click("#heatBuy");
  await p.selectOption("#heatCountry", "156");
  await p.click(".heat-country-head");
  await p.click('[data-drill="090111"]');
  await p.click("#network");
  await p.waitForSelector("#atlasView:visible");
  assert.equal(await p.locator("#countryName").innerText(), "China");
  await p.click("#catalog");
  await p.fill("#query", "845011");
  await p.click('[data-choice="845011"]');
  assert.match(await p.locator("#hsBadge").innerText(), /845011/);
  await p.click("#country");
  await p.fill("#query", "Andorra");
  await p.click('[data-choice="20"]');
  assert.equal(await p.locator("#metricValue").innerText(), "—");
  await p.click("#source");
  assert.match(await p.locator("dialog").innerText(), /Riwayat versi aplikasi/);
  await p.click("#close");
  await p.goto(origin + "/simulasi.html#peta-panas");
  await p.waitForSelector(".heat-tile");
  assert.match(await p.locator("header").first().innerText(), /Data ilustrasi/);
  assert.deepEqual(errors, []);
  console.log("UI resmi dan simulasi terverifikasi.");
} finally {
  await browser?.close();
  server.kill();
}
