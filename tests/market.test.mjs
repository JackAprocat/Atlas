import test from "node:test";
import assert from "node:assert/strict";
import { indexMarket, percent, shiftMonth } from "../src/market.mjs";
import { normalize } from "../scripts/normalize.mjs";
const row = {
  typeCode: "C",
  freqCode: "M",
  reporterCode: 156,
  period: "202411",
  flowCode: "M",
  cmdCode: "090111",
  partnerCode: 0,
  partner2Code: 0,
  customsCode: "C00",
  motCode: 0,
  classificationCode: "H6",
  primaryValue: 200,
  netWgt: 100,
  isNetWgtEstimated: true,
};
const req = {
  reporter: "156",
  period: "202411",
  flow: "M",
  codes: ["090111", "100630"],
};
function series(period, hs, records) {
  return { period, hs, reporter: 156, flow: "M", revisions: [{ records }] };
}
test("Berat tidak tersedia tetap kosong dan estimasi tetap ditandai", () => {
  const groups = normalize([row, { ...row, partnerCode: 76, netWgt: 0 }], req);
  assert.equal(groups["090111"][0].estimated, true);
  assert.equal(groups["090111"][1].kg, null);
  assert.deepEqual(groups["100630"], []);
  assert.equal(
    normalize([{ ...row, primaryValue: 0, netWgt: 0 }], req)["090111"][0].kg,
    0,
  );
});
test("Duplikat, HS edisi lain, nilai negatif dan dimensi yang berbeda ditolak", () => {
  assert.throws(() => normalize([row, row], req));
  for (const other of [
    { classificationCode: "H5" },
    { primaryValue: -1 },
    { partner2Code: 9 },
    { flowCode: "X" },
  ])
    assert.throws(() => normalize([{ ...row, ...other }], req));
});
test("Persentase memakai bulan kalender dan menangani nol", () => {
  assert.equal(shiftMonth("202501", -1), "202412");
  assert.equal(shiftMonth("202411", -12), "202311");
  assert.equal(percent(120, 100), 20);
  assert.equal(percent(0, 100), -100);
  for (const base of [0, null, undefined])
    assert.equal(percent(100, base), null);
  assert.equal(percent(null, 100), null);
});
test("World dan rincian bilateral tidak terhitung dua kali", () => {
  const records = normalize(
    [row, { ...row, partnerCode: 76, primaryValue: 70 }],
    req,
  )["090111"];
  const current = series("202411", "090111", records),
    prior = series("202410", "090111", [{ partner: 0, usd: 100 }]);
  const market = indexMarket([prior, current]);
  const g = market.heat("202411", "M")[0];
  assert.deepEqual([g.value, g.previous], [200, 100]);
  assert.equal(market.get("202411", 156, "M", "090111").partners.length, 1);
  assert.equal(market.heat("202411", "X").length, 0);
});
test("Perubahan komposisi produk tidak menghasilkan perbandingan agregat", () => {
  const a = series("202410", "090111", [{ partner: 0, usd: 100 }]),
    b = series("202411", "100630", [{ partner: 0, usd: 10 }]);
  assert.equal(indexMarket([a, b]).heat("202411", "M")[0].previous, null);
});
test("Revisi terbaru dipakai dan versi lama tersimpan", () => {
  const s = series("202411", "090111", [{ partner: 0, usd: 190 }]);
  s.revisions.push({ records: [{ partner: 0, usd: 200 }] });
  assert.equal(
    indexMarket([s]).get("202411", 156, "M", "090111").world.usd,
    200,
  );
  assert.equal(s.revisions[0].records[0].usd, 190);
  assert.throws(() => indexMarket([s, s]));
});
