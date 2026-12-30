import { indexMarket, percent, shiftMonth } from "./market.mjs";
import { products } from "./labels.js";
import { partition } from "./partition.js";
import { createMap } from "./map.js";

const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const num = (value, decimals = 0) =>
  value == null
    ? "—"
    : value.toLocaleString("id-ID", { maximumFractionDigits: decimals });
const usd = (value) => (value == null ? "—" : "US$ " + num(value, 2));
const tonnes = (value) => (value == null ? "—" : num(value / 1000, 3) + " ton");
const delta = (v) => (v == null ? "—" : (v > 0 ? "+" : "") + num(v, 1) + "%");
const month = (p) =>
  new Intl.DateTimeFormat("id-ID", {
    year: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(p.slice(0, 4) + "-" + p.slice(4) + "-01T00:00:00Z"));
const catalog = new Map(HS);
const label = (hs) => products[hs]?.[0] || catalog.get(hs) || "HS " + hs;
const full = (hs) => products[hs]?.[1] || catalog.get(hs) || "HS " + hs;
const marketUrl = "https://github.com/JackAprocat/Atlas";
const signed = (v) => (v > 0 ? "gain" : v < 0 ? "loss" : "flat");
const hues = [
  "#873e44",
  "#704149",
  "#514246",
  "#454a48",
  "#345643",
  "#32694e",
  "#307c52",
];
function hue(v) {
  if (v == null || !v) return hues[3];
  return hues[
    v < 0 ? (v <= -10 ? 0 : v <= -4 ? 1 : 2) : v >= 10 ? 6 : v >= 4 ? 5 : 4
  ];
}
function dialog(title, contents) {
  $("dialogTitle").textContent = title;
  $("dialogBody").innerHTML = contents;
  if (!$("dialog").open) $("dialog").showModal();
}
function close() {
  if ($("dialog").open) $("dialog").close();
}
function countryName(id, fallback) {
  return COUNTRIES[id]?.name || fallback || "Wilayah " + id;
}
function line(title, value) {
  return (
    '<div class="reportline"><span>' +
    esc(title) +
    "</span><span>" +
    esc(value) +
    "</span></div>"
  );
}
function sourceLink(s) {
  return s
    ? '<a href="' +
        esc(s.source) +
        '" target="_blank" rel="noreferrer">Permintaan sumber UN Comtrade</a>'
    : "";
}
function downloadCsv(rows, name) {
  const text = rows
    .map((r) =>
      r.map((v) => '"' + String(v ?? "").replaceAll('"', '""') + '"').join(","),
    )
    .join("\r\n");
  const url = URL.createObjectURL(
    new Blob(["\ufeff", text], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
let archive;
try {
  const r = await fetch("./market.json");
  if (!r.ok) throw Error();
  archive = await r.json();
} catch {
  document.querySelector("main").innerHTML =
    '<h1>Snapshot belum dapat dimuat</h1><p>Periksa koneksi, lalu muat ulang halaman.</p><p><a href="./simulasi.html">Buka simulasi</a></p>';
  throw Error("Snapshot pasar tidak tersedia");
}
const market = indexMarket(archive);
const state = {
  c: 156,
  hs: "090111",
  unit: "usd",
  flow: "M",
  period:
    archive
      .filter(
        (d) =>
          d.reporter === 156 &&
          d.hs === "090111" &&
          d.flow === "M" &&
          d.revisions.at(-1).records.some((r) => r.partner === 0),
      )
      .map((d) => d.period)
      .sort()
      .at(-1) || market.periods.at(-1),
  zoom: 1,
  showAll: false,
};
const current = (p = state.period) =>
  market.get(p, state.c, state.flow, state.hs);
const isHeat = () => location.hash === "#peta-panas";
const mode = () => (state.flow === "M" ? "impor" : "ekspor");
const partners = () =>
  [...(current()?.partners || [])]
    .map((r) => ({
      ...r,
      id: r.partner,
      magnitude: r[state.unit],
      display: state.unit === "usd" ? usd(r.usd) : volumeNote(r),
    }))
    .sort((a, b) => (b.magnitude ?? -1) - (a.magnitude ?? -1));
const map = createMap({
  state,
  rowsForMap: partners,
  countries: COUNTRIES,
  format: num,
  escape: esc,
});
const total = (p = state.period) => current(p)?.world;
function volumeNote(r) {
  return tonnes(r?.kg) + (r?.kg != null && r.estimated ? " (estimasi)" : "");
}
function chart() {
  const series = Array.from({ length: 6 }, (_, i) => {
    const p = shiftMonth(state.period, i - 5);
    return { p, v: total(p)?.usd ?? null };
  });
  const available = series.filter((r) => r.v !== null);
  if (!available.length) {
    $("chart").innerHTML =
      '<p class="empty">Belum ada laporan pada rentang ini.</p>';
    return;
  }
  const max = Math.max(1, ...available.map((r) => r.v));
  let marks = "",
    prior = null;
  series.forEach(({ p, v }, i) => {
    const x = 50 + i * 89;
    marks +=
      '<text x="' +
      x +
      '" y="98" text-anchor="middle">' +
      p.slice(4) +
      "/" +
      p.slice(2, 4) +
      "</text>";
    if (v == null) {
      prior = null;
      return;
    }
    const y = 76 - (62 * v) / max;
    if (prior)
      marks +=
        '<path d="M' +
        prior.x +
        "," +
        prior.y +
        "L" +
        x +
        "," +
        y +
        '" stroke="#96dca8" stroke-width="2"/>';
    marks +=
      '<circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="3.5" fill="#9eeab0"><title>' +
      month(p) +
      " · " +
      usd(v) +
      "</title></circle>";
    prior = { x, y };
  });
  const tick = (y) => num(y / 1e6, 2) + " jt";
  $("chart").innerHTML =
    '<svg viewBox="0 0 530 106" fill="#bdc4c0" font-size="10" aria-label="Nilai dalam USD. Periode tanpa laporan ditampilkan sebagai celah."><path d="M50 14H500 M50 76H500" stroke="#363b37"/><text x="1" y="18">' +
    tick(max) +
    '</text><text x="1" y="79">0</text>' +
    marks +
    "</svg>";
}
function metric(name, value, detail, cls = "") {
  return (
    '<section class="card"><small>' +
    esc(name) +
    '</small><b class="' +
    cls +
    '">' +
    esc(value) +
    "</b><small>" +
    esc(detail) +
    "</small></section>"
  );
}
function renderAtlas() {
  const s = current(),
    w = s?.world,
    rows = partners(),
    c = COUNTRIES[state.c],
    prev = total(shiftMonth(state.period, -1)),
    prior = total(shiftMonth(state.period, -12));
  const mom = percent(w?.usd, prev?.usd),
    yoy = percent(w?.usd, prior?.usd);
  $("productText").textContent = label(state.hs).slice(0, 54);
  $("countryText").textContent = $("countryName").textContent = c.name;
  $("iso").textContent = c.iso;
  $("periodText").textContent = month(state.period);
  $("hsBadge").textContent = "HS " + state.hs;
  for (const [id, f] of [
    ["buy", "M"],
    ["sell", "X"],
  ]) {
    const on = state.flow === f;
    $(id).classList.toggle("on", on);
    $(id).setAttribute("aria-pressed", on);
  }
  $("metricLabel").textContent = "Total nilai " + mode() + " · semua mitra";
  $("metricValue").innerHTML =
    w?.usd != null
      ? "US$ " + num(w.usd / 1e6, 2) + " <small>juta</small>"
      : "—";
  $("metricUsd").textContent = w
    ? "Berat bersih · " + volumeNote(w)
    : "Total dunia belum tersedia dalam snapshot";
  $("partnerTitle").textContent =
    state.flow === "M" ? "Negara pemasok" : "Negara tujuan";
  $("topPartners").innerHTML =
    rows
      .slice(0, 4)
      .map((r) => {
        const denominator = w?.[state.unit];
        const share =
          denominator > 0 && r.magnitude != null
            ? (r.magnitude / denominator) * 100
            : null;
        return (
          '<button class="partnerrow" data-partner="' +
          r.id +
          '"><span class="alias">' +
          esc(COUNTRIES[r.id]?.iso || r.id) +
          '</span><span class="name">' +
          esc(countryName(r.id, r.name)) +
          '<span class="minitrack" style="display:block"><i style="width:' +
          Math.min(100, share ?? 0) +
          '%"></i></span></span><span class="val">' +
          (share == null ? "—" : num(share, 1) + "%") +
          "</span></button>"
        );
      })
      .join("") || '<p class="empty">Rincian mitra belum tersedia.</p>';
  $("comparisons").innerHTML =
    metric(
      "Perubahan bulanan",
      delta(mom),
      "Nilai vs " + month(shiftMonth(state.period, -1)),
      signed(mom),
    ) +
    metric(
      "Perubahan tahunan",
      delta(yoy),
      "Nilai vs " + month(shiftMonth(state.period, -12)),
      signed(yoy),
    ) +
    metric(
      "Nilai per ton",
      w?.kg > 0 && w.usd != null ? usd(w.usd / (w.kg / 1000)) : "—",
      "Nilai perdagangan ÷ berat bersih" + (w?.estimated ? " estimasi" : ""),
    );
  $("chartTitle").textContent = "Tren nilai " + mode();
  $("fullCode").textContent = "HS " + state.hs;
  $("fullDesc").textContent = full(state.hs);
  $("productIcon").innerHTML = ICONS[products[state.hs]?.[3] || "package"];
  $("infofoot").innerHTML = s
    ? sourceLink(s) +
      "<span>Diambil " +
      esc(s.retrievedAt.slice(0, 10)) +
      " UTC</span>"
    : "<span>Belum tercakup dalam snapshot.</span>";
  $("export").disabled = !s?.records.length;
  map.draw();
  chart();
}
function choose(kind) {
  const isHs = kind === "hs",
    scope = isHs ? market.products : market.reporters.map(String);
  const all = isHs
    ? HS.map(([id]) => [id, full(id)])
    : Object.entries(COUNTRIES).map(([id, c]) => [id, c.name]);
  all.sort(
    (a, b) =>
      Number(scope.includes(b[0])) - Number(scope.includes(a[0])) ||
      a[1].localeCompare(b[1], "id"),
  );
  dialog(
    isHs ? "Pilih komoditas" : "Pilih negara",
    '<label class="search">' +
      ICONS.search +
      '<input id="query" placeholder="' +
      (isHs ? "Kode HS atau nama produk" : "Negara atau kode ISO") +
      '"></label><p class="tiny">Pilihan dalam cakupan snapshot ditampilkan lebih dahulu.</p><div class="list" id="results"></div>',
  );
  function filter() {
    const q = $("query").value.toLowerCase().trim();
    const options = all.filter(([id, desc]) =>
      (
        id +
        " " +
        desc +
        " " +
        (isHs ? label(id) + " " + catalog.get(id) : COUNTRIES[id]?.iso || "")
      )
        .toLowerCase()
        .includes(q),
    );
    $("results").innerHTML =
      options
        .slice(0, 100)
        .map(
          ([id, name]) =>
            '<button class="result" data-choice="' +
            id +
            '"><span class="code">' +
            esc(isHs ? id : COUNTRIES[id].iso) +
            '</span><span class="desc">' +
            esc(name) +
            '</span><small class="tiny">' +
            (scope.includes(id) ? "Dalam cakupan" : "Katalog") +
            "</small></button>",
        )
        .join("") +
        (options.length > 100
          ? '<p class="tiny">Persempit pencarian untuk melihat hasil lainnya.</p>'
          : "") || "<p>Tidak ditemukan.</p>";
  }
  $("query").oninput = filter;
  filter();
  $("query").focus();
  $("results").onclick = (e) => {
    const id = e.target.closest("[data-choice]")?.dataset.choice;
    if (!id) return;
    if (isHs) state.hs = id;
    else state.c = +id;
    state.zoom = 1;
    state.showAll = false;
    close();
    go(false);
  };
}
function detailPartner(id) {
  const r = partners().find((r) => r.id === id);
  if (!r) return;
  dialog(
    countryName(id, r.name),
    "<p>" +
      esc(countryName(state.c)) +
      " · " +
      mode() +
      " · HS " +
      state.hs +
      " · " +
      month(state.period) +
      "</p>" +
      line("Nilai perdagangan", usd(r.usd)) +
      line("Berat bersih", volumeNote(r)) +
      line(
        "Nilai per ton",
        r.kg > 0 && r.usd != null ? usd(r.usd / (r.kg / 1000)) : "—",
      ) +
      "<p>" +
      sourceLink(current()) +
      "</p>",
  );
}
function allPartners() {
  const rows = partners();
  dialog(
    state.flow === "M" ? "Seluruh pemasok" : "Seluruh tujuan",
    "<p>" +
      esc(countryName(state.c)) +
      " · " +
      esc(label(state.hs)) +
      " · " +
      month(state.period) +
      '</p><div class="list">' +
      (rows
        .map(
          (r) =>
            '<button class="result" data-partner="' +
            r.id +
            '"><span class="desc">' +
            esc(countryName(r.id, r.name)) +
            "</span><span>" +
            r.display +
            "</span></button>",
        )
        .join("") || "<p>Belum ada rincian mitra.</p>") +
      "</div>" +
      (rows.length
        ? '<button class="soft" id="showAll">Tampilkan seluruh rute yang dapat dipetakan</button>'
        : ""),
  );
  if ($("showAll"))
    $("showAll").onclick = () => {
      close();
      state.showAll = true;
      go(false);
    };
}
function sources() {
  const s = current();
  const rowCount = archive.reduce(
    (n, d) => n + d.revisions.at(-1).records.length,
    0,
  );
  const revisions =
    s?.revisions
      .slice()
      .reverse()
      .map((r) => {
        const w = r.records.find((x) => x.partner === 0);
        return line(
          r.retrievedAt.replace("T", " ").slice(0, 19) + " UTC",
          usd(w?.usd) + " · " + r.records.length + " baris",
        );
      })
      .join("") || "<p>Seri ini belum diambil.</p>";
  dialog(
    "Sumber & riwayat",
    "<p>UN Comtrade · laporan kepabeanan bulanan · HS 2022</p>" +
      line(
        "Cakupan snapshot",
        market.reporters.length +
          " pelapor · " +
          market.products.length +
          " produk · " +
          market.periods.length +
          " periode",
      ) +
      line("Observasi terbaru dalam arsip", num(rowCount) + " baris") +
      '<p class="quality">Impor dan ekspor mengikuti negara yang melaporkan. Total memakai baris World. Persentase memakai periode kalender yang sama dan hanya dihitung jika nilai pembanding positif. Tanda — berarti angka tidak tersedia atau persentase tidak terdefinisi. Nilai per ton adalah nilai satuan rata-rata. Angka ini dapat dipengaruhi campuran mutu, ongkos angkut dan syarat penyerahan.</p><h3>Revisi seri terpilih</h3><p class="tiny">' +
      countryName(state.c) +
      " · " +
      mode() +
      " · " +
      state.hs +
      " · " +
      month(state.period) +
      '</p><div class="report-list">' +
      revisions +
      '</div><p class="link-row">' +
      sourceLink(s) +
      ' <a href="' +
      marketUrl +
      '/commits/main/" target="_blank" rel="noreferrer">Riwayat versi aplikasi</a> <a href="./simulasi.html">Buka simulasi</a></p>',
  );
}
function renderHeat() {
  const groups = market.heat(state.period, state.flow),
    old = $("heatCountry").value;
  $("heatCountry").innerHTML =
    '<option value="">Semua negara</option>' +
    groups
      .map(
        (g) =>
          '<option value="' +
          g.id +
          '">' +
          esc(countryName(g.id)) +
          "</option>",
      )
      .join("");
  if (groups.some((g) => String(g.id) === old)) $("heatCountry").value = old;
  $("heatMonth").value = state.period;
  $("heatHeading").textContent = "Nilai " + mode() + " · produk tercakup";
  $("heatCompared").textContent =
    month(state.period) + " vs " + month(shiftMonth(state.period, -1));
  for (const [id, f] of [
    ["heatBuy", "M"],
    ["heatSell", "X"],
  ]) {
    $(id).classList.toggle("on", f === state.flow);
    $(id).setAttribute("aria-pressed", f === state.flow);
  }
  $("heatGrid").innerHTML =
    groups
      .filter(
        (g) => !$("heatCountry").value || g.id === +$("heatCountry").value,
      )
      .map((g) => {
        const d = percent(g.value, g.previous),
          positive = g.products.filter((r) => r.value > 0);
        const tiles = positive.length
          ? partition(positive, 0, 0, 420, 184)
              .map((r) => {
                const pct = percent(r.value, r.previous),
                  desc =
                    label(r.hs) + " · " + usd(r.value) + " · " + delta(pct);
                return (
                  '<button class="heat-tile ' +
                  (r.height < 27 || r.width < 45
                    ? "mini"
                    : r.height < 80 || r.width < 110
                      ? "compact"
                      : "") +
                  '" data-hs="' +
                  r.hs +
                  '" title="' +
                  esc(desc) +
                  '" aria-label="' +
                  esc(desc) +
                  '" style="left:' +
                  r.x / 4.2 +
                  "%;top:" +
                  r.y / 1.84 +
                  "%;width:" +
                  r.width / 4.2 +
                  "%;height:" +
                  r.height / 1.84 +
                  "%;background:" +
                  hue(pct) +
                  '"><small>HS ' +
                  r.hs +
                  "</small><span>" +
                  esc(label(r.hs)) +
                  "</span><b>" +
                  delta(pct) +
                  "</b></button>"
                );
              })
              .join("")
          : '<p class="empty">Seluruh nilai dilaporkan nol.</p>';
        return (
          '<section class="heat-country" data-group="' +
          g.id +
          '"><button class="heat-country-head"><span class="row"><span class="code">' +
          esc(COUNTRIES[g.id]?.iso || g.id) +
          "</span><b>" +
          esc(countryName(g.id)) +
          '</b></span><strong class="' +
          signed(d) +
          '">' +
          delta(d) +
          '</strong></button><div class="heat-plot">' +
          tiles +
          "</div></section>"
        );
      })
      .join("") ||
    '<p class="empty">Total resmi belum tersedia untuk periode ini.</p>';
}
function heatDetails(id, hs) {
  const group = market.heat(state.period, state.flow).find((g) => g.id === id);
  if (!group) return;
  const r = group.products.find((r) => r.hs === hs);
  if (!r) {
    dialog(
      countryName(id),
      "<p>" +
        month(state.period) +
        " · " +
        mode() +
        '</p><div class="list">' +
        group.products
          .map(
            (row) =>
              '<button class="result" data-drill="' +
              row.hs +
              '"><span class="code">' +
              row.hs +
              '</span><span class="desc">' +
              esc(label(row.hs)) +
              "</span><b>" +
              usd(row.value) +
              "</b></button>",
          )
          .join("") +
        "</div>",
    );
    $("dialogBody").onclick = (e) => {
      const b = e.target.closest("[data-drill]");
      if (b) heatDetails(id, b.dataset.drill);
    };
    return;
  }
  dialog(
    countryName(id) + " · " + mode(),
    '<span class="code">HS ' +
      hs +
      "</span><h3>" +
      esc(full(hs)) +
      "</h3>" +
      line(month(state.period), usd(r.value)) +
      line(month(shiftMonth(state.period, -1)), usd(r.previous)) +
      line("Perubahan nilai", delta(percent(r.value, r.previous))) +
      line(
        "Berat bersih",
        volumeNote(market.get(state.period, id, state.flow, hs)?.world),
      ) +
      '<p><button class="soft" id="network">Lihat jaringan di peta</button></p>',
  );
  $("network").onclick = () => {
    state.c = id;
    state.hs = hs;
    state.showAll = false;
    state.zoom = 1;
    close();
    go(false);
  };
}
function view() {
  const heat = isHeat();
  $("heatView").hidden = !heat;
  $("atlasView").hidden = heat;
  $("home").classList.toggle("active", !heat);
  $("heatNav").classList.toggle("active", heat);
  if (heat) renderHeat();
  else renderAtlas();
}
function go(heat) {
  const hash = heat ? "#peta-panas" : "#peta-dunia";
  if (location.hash !== hash) history.pushState(null, "", hash);
  view();
}
$("mapUnit").onchange = (e) => {
  state.unit = e.target.value;
  $("mapLegend").textContent =
    "Ketebalan benang menunjukkan " +
    (state.unit === "usd" ? "nilai perdagangan (USD)" : "berat bersih (ton)");
  renderAtlas();
};
function setFlow(flow) {
  state.flow = flow;
  state.showAll = false;
  view();
}
document
  .querySelectorAll("[data-i]")
  .forEach((n) => (n.innerHTML = ICONS[n.dataset.i] || ""));
$("swatches").innerHTML = hues
  .map((c) => '<i style="background:' + c + '"></i>')
  .join("");
$("heatMonth").innerHTML = market.periods
  .map((p) => '<option value="' + p + '">' + month(p) + "</option>")
  .join("");
$("source").onclick = sources;
$("home").onclick = () => go(false);
$("heatNav").onclick = () => go(true);
$("catalog").onclick = $("product").onclick = () => choose("hs");
$("country").onclick = () => choose("country");
$("partnersNav").onclick = $("allpartners").onclick = allPartners;
$("month").onclick = () =>
  dialog(
    "Pilih periode",
    '<div class="list">' +
      market.periods
        .slice()
        .reverse()
        .map(
          (p) =>
            '<button class="result" data-month="' +
            p +
            '"><span class="desc">' +
            month(p) +
            "</span>" +
            (p === state.period ? "✓" : "") +
            "</button>",
        )
        .join("") +
      "</div>",
  );
$("heatMonth").onchange = (e) => {
  state.period = e.target.value;
  view();
};
$("heatCountry").onchange = renderHeat;
$("buy").onclick = $("heatBuy").onclick = () => setFlow("M");
$("sell").onclick = $("heatSell").onclick = () => setFlow("X");
$("reset").onclick = () => {
  state.zoom = 1;
  map.zoom();
};
$("plus").onclick = () => {
  state.zoom = Math.min(3, state.zoom + 0.25);
  map.zoom();
};
$("minus").onclick = () => {
  state.zoom = Math.max(0.75, state.zoom - 0.25);
  map.zoom();
};
$("close").onclick = close;
$("dialog").onclick = (e) => {
  if (e.target === $("dialog")) close();
};
document.addEventListener("click", (e) => {
  const p = e.target.closest("[data-partner]"),
    land = e.target.closest("[data-country]"),
    m = e.target.closest("[data-month]"),
    g = e.target.closest("[data-group]");
  if (p) detailPartner(+p.dataset.partner);
  else if (land && COUNTRIES[+land.dataset.country]) {
    state.c = +land.dataset.country;
    state.zoom = 1;
    state.showAll = false;
    view();
  } else if (m) {
    state.period = m.dataset.month;
    close();
    view();
  } else if (g)
    heatDetails(+g.dataset.group, e.target.closest("[data-hs]")?.dataset.hs);
});
$("export").onclick = () => {
  const s = current();
  if (!s) return;
  downloadCsv(
    [
      [
        "period",
        "reporter_code",
        "flow",
        "hs2022",
        "partner_code",
        "partner_name",
        "usd",
        "net_kg",
        "net_weight_estimated",
        "retrieved_utc",
        "source",
      ],
      ...s.records.map((r) => [
        s.period,
        s.reporter,
        s.flow,
        s.hs,
        r.partner,
        r.name,
        r.usd,
        r.kg,
        r.estimated,
        s.retrievedAt,
        s.source,
      ]),
    ],
    "atlas-" + [s.period, s.reporter, s.flow, s.hs].join("-") + ".csv",
  );
};
window.addEventListener("hashchange", view);
view();
import { bindComparisons } from "./comparisons.js";
bindComparisons({
  state,
  market,
  ui: $,
  format: {
    month,
    usd,
    tonnes,
    delta,
    escape: esc,
    name: countryName,
    label,
    change: percent,
    shift: shiftMonth,
  },
  display: dialog,
  openMarket: (c) => {
    state.c = c;
    state.zoom = 1;
    state.showAll = false;
    close();
    go(false);
  },
  exportFile: downloadCsv,
});
