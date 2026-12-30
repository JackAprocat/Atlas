function numeric(value, field) {
  if (value == null) return null;
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0)
    throw Error("Angka tidak valid: " + field);
  return value;
}
export function normalize(rows, { reporter, period, flow, codes }) {
  const output = Object.fromEntries(codes.map((code) => [code, []]));
  const seen = new Set();
  for (const r of rows) {
    if (
      String(r.reporterCode) !== reporter ||
      String(r.period) !== period ||
      r.flowCode !== flow ||
      !output[r.cmdCode] ||
      r.freqCode !== "M" ||
      r.typeCode !== "C" ||
      r.partner2Code !== 0 ||
      r.customsCode !== "C00" ||
      String(r.motCode) !== "0"
    )
      throw Error("Dimensi respons berbeda dari permintaan.");
    if (r.classificationCode !== "H6")
      throw Error(
        "Pelapor memakai edisi " +
          r.classificationCode +
          "; seri ini memerlukan HS 2022.",
      );
    const key = r.cmdCode + "-" + r.partnerCode;
    if (seen.has(key) || !Number.isInteger(r.partnerCode))
      throw Error("Identitas mitra tidak unik.");
    seen.add(key);
    const usd = numeric(r.primaryValue, "USD"),
      kg = numeric(r.netWgt, "kg");
    output[r.cmdCode].push({
      partner: r.partnerCode,
      name: r.partnerDesc || String(r.partnerCode),
      usd,
      kg: kg === 0 && usd > 0 ? null : kg,
      estimated: r.isNetWgtEstimated === true,
    });
  }
  for (const list of Object.values(output))
    list.sort((a, b) => a.partner - b.partner);
  return output;
}
