const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const icon = (name) => ICONS[name] || "";
const num = (x, d = 0) =>
  x.toLocaleString("id-ID", { maximumFractionDigits: d });
const products = {
  "090111": [
    "Kopi hijau",
    "Biji kopi belum disangrai, tanpa dekafeinasi",
    "Kopi, teh dan rempah",
    "coffee",
  ],
  "090112": [
    "Kopi hijau dekafeinasi",
    "Biji kopi belum disangrai, didekafeinasi",
    "Kopi, teh dan rempah",
    "coffee",
  ],
  100630: [
    "Beras giling",
    "Beras setengah giling atau giling penuh",
    "Serealia",
    "wheat",
  ],
  120190: [
    "Kedelai konsumsi",
    "Kacang kedelai selain untuk benih",
    "Biji dan buah berminyak",
    "wheat",
  ],
  845011: [
    "Mesin cuci otomatis",
    "Mesin cuci otomatis penuh, kapasitas kering ≤ 10 kg",
    "Mesin dan peralatan mekanis",
    "washing-machine",
  ],
  841510: [
    "AC ruangan",
    "AC tipe jendela, dinding, langit-langit atau lantai",
    "Mesin dan peralatan mekanis",
    "wind",
  ],
};
const samples = {
  "090111": [
    [76, 156, 6480, 5200],
    [704, 156, 4860, 4300],
    [170, 156, 3040, 5500],
    [231, 156, 2270, 5100],
    [360, 156, 1890, 4600],
    [604, 156, 720, 4800],
    [156, 276, 385, 6200],
    [156, 392, 260, 6000],
    [156, 410, 135, 5700],
  ],
  100630: [
    [704, 156, 38400, 555],
    [764, 156, 27350, 620],
    [586, 156, 19200, 510],
    [156, 410, 6150, 645],
    [156, 392, 2430, 635],
  ],
  845011: [
    [156, 276, 840, 3500],
    [156, 392, 720, 3980],
    [276, 156, 210, 4150],
  ],
  120190: [
    [76, 156, 420000, 460],
    [842, 156, 170000, 489],
  ],
};
const months = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];
const state = {
  c: 156,
  hs: "090111",
  flow: "buy",
  m: 10,
  showAll: false,
  zoom: 1,
};
const factors = [
  0.71, 0.67, 0.78, 0.84, 0.76, 0.79, 0.69, 0.85, 0.81, 0.91, 1, 1.07,
];
const hsMap = new Map(HS);
function product() {
  const label = hsMap.get(state.hs);
  return (
    products[state.hs] || [
      label,
      label,
      "Bab " + state.hs.slice(0, 2),
      "package",
    ]
  );
}
function sampleVolume(hs, seller, buyer, base, month) {
  // Keep November's baseline, with product- and route-specific monthly sample profiles.
  const phase = ((Number(hs) * 13 + seller * 17 + buyer * 23) % 79) / 11;
  const offset =
    0.2 * (Math.sin(phase + month * 1.24) - Math.sin(phase + 10 * 1.24));
  return Math.round(base * (factors[month] + offset));
}
function data(m = state.m) {
  const buy = state.flow === "buy";
  return (samples[state.hs] || [])
    .filter((a) => a[buy ? 1 : 0] === state.c)
    .map(([a, b, v, price]) => {
      const vol = sampleVolume(state.hs, a, b, v, m);
      return { id: buy ? a : b, vol, usd: vol * price };
    })
    .sort((a, b) => b.vol - a.vol);
}
function sum(rs, key) {
  return rs.reduce((t, r) => t + r[key], 0);
}
function period(m = state.m) {
  return months[m] + " 2025";
}
function positions() {
  const rows = data(),
    selected = COUNTRIES[state.c],
    p = selected.point;
  document.querySelectorAll(".land").forEach((n) => {
    const id = +n.dataset.country;
    n.classList.toggle("focus", id === state.c);
    n.classList.toggle(
      "peer",
      rows.some((r) => r.id === id),
    );
  });
  let content = "";
  const visible = state.showAll ? rows : rows.slice(0, 5);
  if (p) {
    for (const r of visible) {
      const q = COUNTRIES[r.id].point;
      if (!q) continue;
      const lift = Math.max(16, Math.abs(q[0] - p[0]) * 0.22);
      content +=
        '<path class="route" data-partner="' +
        r.id +
        '" d="M' +
        q.join(" ") +
        " Q" +
        (p[0] + q[0]) / 2 +
        " " +
        (Math.min(p[1], q[1]) - lift) +
        " " +
        p.join(" ") +
        '" stroke-width="' +
        (0.85 + (2 * r.vol) / (rows[0]?.vol || 1)) +
        '" opacity=".88"><title>' +
        esc(COUNTRIES[r.id].name) +
        " · " +
        num(r.vol) +
        " ton</title></path>";
    }
    for (const r of visible) {
      const q = COUNTRIES[r.id].point;
      if (!q) continue;
      const label = COUNTRIES[r.id].name;
      content +=
        '<g data-partner="' +
        r.id +
        '" style="cursor:pointer"><circle cx="' +
        q[0] +
        '" cy="' +
        q[1] +
        '" r="4" fill="#bcf5bf" stroke="#18331e" stroke-width="1.4"/><text x="' +
        (q[0] + 7) +
        '" y="' +
        (q[1] + 13) +
        '" fill="#e4e9e5" font-size="12" font-family="Segoe UI,Arial" stroke="#141617" stroke-width="2.6" paint-order="stroke">' +
        esc(label) +
        "</text></g>";
    }
    const w = Math.min(140, selected.name.length * 8 + 22),
      lx = Math.min(980 - w, p[0] + 10);
    content +=
      '<circle cx="' +
      p[0] +
      '" cy="' +
      p[1] +
      '" r="9" fill="none" stroke="#8feda6"/><circle cx="' +
      p[0] +
      '" cy="' +
      p[1] +
      '" r="4.5" fill="#a4f6b7"/><rect x="' +
      lx +
      '" y="' +
      (p[1] - 26) +
      '" width="' +
      w +
      '" height="22" rx="4" fill="#aaedb8"/><text x="' +
      (lx + 8) +
      '" y="' +
      (p[1] - 11) +
      '" fill="#132519" font-family="Segoe UI,Arial" font-size="13" font-weight="600">' +
      esc(selected.name) +
      "</text>";
  }
  $("lines").innerHTML = content;
  $("mapcount").textContent = visible.length + " mitra ditampilkan";
  zoom();
}
function zoom() {
  const z = state.zoom,
    p = COUNTRIES[state.c].point || [500, 214];
  $("maplayer").setAttribute(
    "transform",
    "translate(" +
      p.join(" ") +
      ") scale(" +
      z +
      ") translate(" +
      -p[0] +
      " " +
      -p[1] +
      ")",
  );
}
function chart() {
  const start = Math.max(0, state.m - 5),
    ms = Array.from({ length: state.m - start + 1 }, (_, j) => start + j);
  const vs = ms.map((m) => sum(data(m), "vol"));
  const peak = Math.max(...vs);
  if (!peak) {
    $("chart").innerHTML =
      '<p class="empty">Seri ilustrasi belum tersedia.</p>';
    return;
  }
  const ceil =
    Math.ceil(peak / Math.pow(10, Math.floor(Math.log10(peak)))) *
    Math.pow(10, Math.floor(Math.log10(peak)));
  const pts = vs.map((v, i) => [
    48 + (478 * i) / Math.max(1, vs.length - 1),
    77 - (68 * v) / ceil,
  ]);
  const coords = pts.map((p) => p.join(",")).join(" ");
  let s = "";
  for (let j = 0; j <= 2; j++) {
    const y = 9 + j * 34;
    s +=
      '<line x1="48" x2="528" y1="' +
      y +
      '" y2="' +
      y +
      '" stroke="#373b39" stroke-dasharray="3 4"/><text x="0" y="' +
      (y + 4) +
      '">' +
      num((ceil * (2 - j)) / 2) +
      "</text>";
  }
  s +=
    '<polygon points="48,77 ' +
    coords +
    " " +
    pts[pts.length - 1][0] +
    ',77" fill="#80da98" opacity=".09"/><polyline points="' +
    coords +
    '" fill="none" stroke="#8ad99e" stroke-width="2.2"/>';
  pts.forEach(([x, y], i) => {
    s +=
      '<circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="3" fill="#9ce8ae"/><text x="' +
      x +
      '" y="99" text-anchor="middle">' +
      months[ms[i]].slice(0, 3) +
      "</text>";
  });
  $("chart").innerHTML =
    '<svg viewBox="0 0 550 106" preserveAspectRatio="none" fill="#b5bcb7" font-family="Segoe UI,Arial" font-size="10.5">' +
    s +
    "</svg>";
}
function render() {
  const rs = data(),
    tot = sum(rs, "vol"),
    usd = sum(rs, "usd"),
    buy = state.flow === "buy",
    c = COUNTRIES[state.c],
    p = product();
  $("productText").textContent =
    p[0].length > 48 ? p[0].slice(0, 45) + "…" : p[0];
  $("countryText").textContent = $("countryName").textContent = c.name;
  $("iso").textContent = c.iso;
  $("periodText").textContent = period();
  $("hsBadge").textContent = "HS " + state.hs;
  $("buy").classList.toggle("on", buy);
  $("sell").classList.toggle("on", !buy);
  $("buy").setAttribute("aria-pressed", buy);
  $("sell").setAttribute("aria-pressed", !buy);
  $("metricLabel").textContent = buy
    ? "Total volume impor"
    : "Total volume ekspor";
  $("metricValue").innerHTML = rs.length
    ? num(tot) + " <small>ton</small>"
    : "—";
  $("metricUsd").textContent = rs.length
    ? "Nilai perdagangan · US$ " + num(usd / 1e6, 2) + " juta"
    : "Belum ada data ilustrasi";
  $("partnerTitle").textContent = buy ? "Negara pemasok" : "Negara tujuan";
  $("topPartners").innerHTML =
    rs
      .slice(0, 4)
      .map(
        (r) =>
          '<button class="partnerrow" data-partner="' +
          r.id +
          '"><span class="alias">' +
          COUNTRIES[r.id].iso +
          '</span><span class="name">' +
          esc(COUNTRIES[r.id].name) +
          '<span class="minitrack" style="display:block"><i style="width:' +
          (r.vol / tot) * 100 +
          '%"></i></span></span><span class="val">' +
          num((r.vol / tot) * 100, 1) +
          "%</span></button>",
      )
      .join("") || '<div class="empty">Belum ada mitra dalam sampel.</div>';
  $("chartTitle").textContent = buy
    ? "Tren volume impor"
    : "Tren volume ekspor";
  $("fullCode").textContent =
    "HS " +
    state.hs.slice(0, 2) +
    " " +
    state.hs.slice(2, 4) +
    " " +
    state.hs.slice(4);
  $("fullDesc").textContent = p[1];
  $("infofoot").innerHTML =
    "<span>Bab " + state.hs.slice(0, 2) + " · <b>" + esc(p[2]) + "</b></span>";
  $("productIcon").innerHTML = icon(p[3]);
  positions();
  chart();
}
function modal(title, html) {
  $("dialogTitle").textContent = title;
  $("dialogBody").innerHTML = html;
  if (!$("dialog").open) $("dialog").showModal();
}
function close() {
  if ($("dialog").open) $("dialog").close();
}
function picker(mode) {
  const catalog = mode === "hs";
  modal(
    catalog ? "Pilih komoditas" : "Pilih negara",
    '<label class="search">' +
      icon("search") +
      '<input id="query" autocomplete="off" placeholder="' +
      (catalog
        ? "Cari nama produk atau kode HS enam digit"
        : "Cari negara atau kode negara") +
      '"></label><div class="scope"><span>' +
      (catalog ? "Katalog HS 2022" : "Daftar negara dan wilayah") +
      '</span><span id="matches"></span></div><div class="list" id="results"></div>',
  );
  function list() {
    const q = $("query").value.toLocaleLowerCase().trim();
    let rows;
    if (catalog) {
      let full = q
        ? HS.filter(([id, desc]) =>
            (id + " " + (products[id] || []).join(" ") + " " + desc)
              .toLowerCase()
              .includes(q),
          )
        : Object.keys(products)
            .map((id) => [id, hsMap.get(id)])
            .concat(HS.filter((a) => !products[a[0]]));
      rows = full.map(([id, desc]) => [
        id,
        products[id]?.[1] || desc,
        "HS " + id,
      ]);
    } else
      rows = Object.entries(COUNTRIES)
        .filter(([id, c]) => (c.name + " " + c.iso).toLowerCase().includes(q))
        .map(([id, c]) => [id, c.name, c.iso])
        .sort((a, b) => a[1].localeCompare(b[1], "id"));
    $("matches").textContent =
      num(rows.length) + (catalog ? " produk" : " wilayah");
    $("results").innerHTML =
      rows
        .slice(0, 100)
        .map(
          ([id, name, code]) =>
            '<button class="result" data-choice="' +
            id +
            '"><span class="code">' +
            code +
            '</span><span class="desc">' +
            esc(name) +
            "</span>" +
            ((catalog ? state.hs === id : state.c === +id)
              ? icon("check")
              : "") +
            "</button>",
        )
        .join("") || '<p class="empty">Tidak ditemukan.</p>';
    if (rows.length > 100)
      $("results").insertAdjacentHTML(
        "beforeend",
        '<p class="tiny">Persempit pencarian untuk melihat hasil lainnya.</p>',
      );
  }
  $("query").oninput = list;
  list();
  $("query").focus();
  $("results").onclick = (e) => {
    const b = e.target.closest("[data-choice]");
    if (!b) return;
    if (catalog) state.hs = b.dataset.choice;
    else state.c = +b.dataset.choice;
    state.zoom = 1;
    state.showAll = false;
    close();
    render();
  };
}
function partners() {
  const rs = data();
  modal(
    state.flow === "buy" ? "Semua negara pemasok" : "Semua negara tujuan",
    '<div class="tiny">' +
      esc(COUNTRIES[state.c].name) +
      " · " +
      esc(product()[0]) +
      " · " +
      period() +
      '</div><div class="list">' +
      (rs
        .map(
          (r) =>
            '<button class="result" data-partner="' +
            r.id +
            '"><span class="code">' +
            COUNTRIES[r.id].iso +
            '</span><span class="desc">' +
            esc(COUNTRIES[r.id].name) +
            "</span><b>" +
            num(r.vol) +
            " ton</b></button>",
        )
        .join("") || '<p class="empty">Data ilustrasi belum tersedia.</p>') +
      "</div>" +
      (rs.length
        ? '<button class="soft" id="showAll">Tampilkan semua di peta</button>'
        : ""),
  );
  if ($("showAll"))
    $("showAll").onclick = () => {
      state.showAll = true;
      close();
      render();
    };
}
function partner(id) {
  const rs = data(),
    r = rs.find((x) => x.id === id);
  if (!r) return;
  const c = COUNTRIES[state.c].name,
    n = COUNTRIES[id].name;
  modal(
    state.flow === "buy" ? "Pembelian dari " + n : "Penjualan ke " + n,
    "<p>" +
      esc(c) +
      " · " +
      esc(product()[0]) +
      " · " +
      period() +
      '</p><div class="detail"><div class="tiny">Volume<b>' +
      num(r.vol) +
      ' ton</b></div><div class="tiny">Nilai (USD)<b>' +
      num(r.usd) +
      '</b></div><div class="tiny">Pangsa<b>' +
      num((100 * r.vol) / sum(rs, "vol"), 1) +
      '%</b></div></div><span class="tiny">Data ilustrasi · HS ' +
      state.hs +
      "</span>",
  );
}
document
  .querySelectorAll("[data-i]")
  .forEach((n) => (n.innerHTML = icon(n.dataset.i)));
$("home").onclick = () => {
  close();
  window.scrollTo(0, 0);
};
$("catalog").onclick = $("product").onclick = () => picker("hs");
$("country").onclick = () => picker("country");
$("close").onclick = close;
$("dialog").onclick = (e) => {
  if (e.target === $("dialog")) close();
};
$("partnersNav").onclick = $("allpartners").onclick = partners;
$("month").onclick = () => {
  modal(
    "Pilih periode",
    '<div class="eyebrow">Tahun 2025 · data ilustrasi</div><div class="list">' +
      months
        .map(
          (m, i) =>
            '<button class="result" data-month="' +
            i +
            '"><span class="desc">' +
            m +
            " 2025</span>" +
            (i === state.m ? icon("check") : "") +
            "</button>",
        )
        .join("") +
      "</div>",
  );
};
document.addEventListener("click", (e) => {
  const part = e.target.closest("[data-partner]"),
    land = e.target.closest("[data-country]"),
    m = e.target.closest("[data-month]");
  if (part) partner(+part.dataset.partner);
  else if (land && COUNTRIES[+land.dataset.country]) {
    state.c = +land.dataset.country;
    state.zoom = 1;
    state.showAll = false;
    render();
  } else if (m) {
    state.m = +m.dataset.month;
    close();
    render();
  }
});
$("buy").onclick = () => {
  state.flow = "buy";
  state.showAll = false;
  render();
};
$("sell").onclick = () => {
  state.flow = "sell";
  state.showAll = false;
  render();
};
$("plus").onclick = () => {
  state.zoom = Math.min(2.5, state.zoom + 0.25);
  zoom();
};
$("minus").onclick = () => {
  state.zoom = Math.max(0.75, state.zoom - 0.25);
  zoom();
};
$("reset").onclick = () => {
  state.zoom = 1;
  zoom();
};
$("export").onclick = () => {
  const head = "periode;pelapor;mitra;arus;kode_hs;volume_ton;nilai_usd;status";
  const rows = data().map((r) =>
    [
      "2025-" + String(state.m + 1).padStart(2, "0"),
      COUNTRIES[state.c].iso,
      COUNTRIES[r.id].iso,
      state.flow === "buy" ? "impor" : "ekspor",
      state.hs,
      r.vol,
      r.usd,
      "ilustrasi",
    ].join(";"),
  );
  const url = URL.createObjectURL(
    new Blob(["\ufeff" + [head, ...rows].join("\r\n")], {
      type: "text/csv;charset=utf-8",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download =
    "Atlas-" + COUNTRIES[state.c].iso + "-" + state.hs + "-ilustrasi.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
};

// Sampel tambahan untuk membandingkan produk di beberapa negara pada prototipe.
samples["841510"] = [
  [156, 392, 15100, 3250],
  [156, 360, 12600, 3100],
  [764, 156, 9200, 3150],
  [410, 276, 18500, 3500],
  [156, 410, 7600, 3200],
  [392, 842, 26300, 3400],
];
samples["100630"].push(
  [764, 360, 47500, 590],
  [704, 392, 17500, 630],
  [764, 276, 15300, 680],
  [704, 842, 26000, 650],
);
samples["120190"].push(
  [76, 392, 104000, 475],
  [842, 360, 82000, 480],
  [76, 276, 112000, 465],
  [842, 410, 45500, 485],
);
samples["845011"].push(
  [410, 842, 13600, 3540],
  [156, 360, 4700, 3500],
  [156, 410, 4100, 3410],
);
samples["090111"].push(
  [76, 392, 6500, 5210],
  [704, 276, 9850, 4670],
  [170, 842, 16900, 5460],
  [76, 410, 4700, 5120],
);
const heatColors = [
  "#853f43",
  "#6e4145",
  "#544044",
  "#434b48",
  "#304f41",
  "#2f654c",
  "#307c52",
];
const change = (now, previous) =>
  previous > 0 ? (100 * (now - previous)) / previous : null;
const delta = (v) =>
  v === null
    ? "—"
    : (v > 0 ? "+" : v < 0 ? "−" : "") + num(Math.abs(v), 1) + "%";
function tone(v) {
  if (v === null || v === 0) return heatColors[3];
  if (v > 0) return heatColors[v >= 10 ? 6 : v >= 4 ? 5 : 4];
  return heatColors[v <= -10 ? 0 : v <= -4 ? 1 : 2];
}
function direction(v) {
  return v > 0 ? "gain" : v < 0 ? "loss" : "flat";
}
function groupData() {
  const groups = new Map();
  for (const [hs, rows] of Object.entries(samples)) {
    for (const [seller, buyer, base, price] of rows) {
      const id = state.flow === "buy" ? buyer : seller;
      if (!groups.has(id))
        groups.set(id, { id, products: new Map(), value: 0, previous: 0 });
      const group = groups.get(id);
      if (!group.products.has(hs))
        group.products.set(hs, { hs, value: 0, previous: 0, ton: 0 });
      const product = group.products.get(hs),
        vol = sampleVolume(hs, seller, buyer, base, state.m);
      const previous =
        state.m === 0
          ? 0
          : sampleVolume(hs, seller, buyer, base, state.m - 1) * price;
      product.ton += vol;
      product.value += vol * price;
      product.previous += previous;
      group.value += vol * price;
      group.previous += previous;
    }
  }
  return [...groups.values()]
    .map((g) => ({
      ...g,
      products: [...g.products.values()].sort((a, b) => b.value - a.value),
    }))
    .sort((a, b) => b.value - a.value);
}
// Split a rectangle at the cumulative value nearest half, keeping area proportional.
function partition(items, x, y, width, height) {
  if (items.length === 1) return [{ ...items[0], x, y, width, height }];
  const total = sum(items, "value");
  let n = 1,
    first = items[0].value;
  while (
    n < items.length - 1 &&
    Math.abs(total / 2 - first - items[n].value) < Math.abs(total / 2 - first)
  ) {
    first += items[n].value;
    n++;
  }
  const share = first / total,
    left = items.slice(0, n),
    right = items.slice(n);
  if (width > height)
    return [
      ...partition(left, x, y, width * share, height),
      ...partition(right, x + width * share, y, width * (1 - share), height),
    ];
  return [
    ...partition(left, x, y, width, height * share),
    ...partition(right, x, y + height * share, width, height * (1 - share)),
  ];
}
function showHeat() {
  return location.hash === "#peta-panas";
}
function view() {
  const heat = showHeat();
  $("atlasView").hidden = heat;
  $("heatView").hidden = !heat;
  $("home").classList.toggle("active", !heat);
  $("heatNav").classList.toggle("active", heat);
  if (heat) renderHeat();
  else render();
  window.scrollTo(0, 0);
}
function renderHeat() {
  const groups = groupData(),
    select = $("heatCountry"),
    chosen = select.value;
  select.innerHTML =
    '<option value="">Semua negara</option>' +
    groups
      .map(
        (g) =>
          '<option value="' +
          g.id +
          '">' +
          esc(COUNTRIES[g.id].name) +
          "</option>",
      )
      .join("");
  if (groups.some((g) => String(g.id) === chosen)) select.value = chosen;
  const filtered = groups.filter(
    (g) => !select.value || g.id === +select.value,
  );
  $("heatBuy").classList.toggle("on", state.flow === "buy");
  $("heatSell").classList.toggle("on", state.flow === "sell");
  $("heatBuy").setAttribute("aria-pressed", state.flow === "buy");
  $("heatSell").setAttribute("aria-pressed", state.flow === "sell");
  $("heatMonth").value = state.m;
  $("heatHeading").textContent =
    "Nilai " + (state.flow === "buy" ? "impor" : "ekspor") + " per negara";
  $("heatCompared").textContent = state.m
    ? period() + " dibanding " + period(state.m - 1)
    : period() + " · periode pembanding belum tersedia";
  $("heatGrid").innerHTML = filtered
    .map((g) => {
      const c = COUNTRIES[g.id],
        v = change(g.value, g.previous);
      const boxes = partition(g.products, 0, 0, 420, 184)
        .map((r) => {
          const label = products[r.hs][0],
            v = change(r.value, r.previous),
            hint =
              label +
              " · HS " +
              r.hs +
              " · " +
              delta(v) +
              " · US$ " +
              num(r.value);
          const size =
            r.height < 31 || r.width < 50
              ? "mini"
              : r.height < 79 || r.width < 105
                ? "compact"
                : "";
          return (
            '<button class="heat-tile ' +
            size +
            '" data-hs="' +
            r.hs +
            '" aria-label="' +
            esc(hint) +
            '" title="' +
            esc(hint) +
            '" style="left:' +
            r.x / 4.2 +
            "%;top:" +
            r.y / 1.84 +
            "%;width:" +
            r.width / 4.2 +
            "%;height:" +
            r.height / 1.84 +
            "%;background:" +
            tone(v) +
            '"><small>HS ' +
            r.hs +
            "</small><span>" +
            esc(label) +
            "</span><b>" +
            delta(v) +
            "</b></button>"
          );
        })
        .join("");
      return (
        '<section class="heat-country" data-group="' +
        g.id +
        '"><button class="heat-country-head" title="Semua produk ' +
        esc(c.name) +
        '"><span class="row"><span class="code">' +
        c.iso +
        "</span><b>" +
        esc(c.name) +
        '</b></span><span><strong class="' +
        direction(v) +
        '">' +
        delta(v) +
        '</strong></span></button><div class="heat-plot">' +
        boxes +
        "</div></section>"
      );
    })
    .join("");
}
function heatDetails(event) {
  const country = event.target.closest("[data-group]");
  if (!country) return;
  const group = groupData().find((g) => g.id === +country.dataset.group),
    code = event.target.closest("[data-hs]")?.dataset.hs;
  if (!code) {
    modal(
      COUNTRIES[group.id].name,
      '<p class="tiny">' +
        period() +
        " · Nilai " +
        (state.flow === "buy" ? "impor" : "ekspor") +
        ' dan perubahan bulanan</p><div class="list heat-list">' +
        group.products
          .map((item) => {
            const v = change(item.value, item.previous);
            return (
              '<button class="result" data-hs="' +
              item.hs +
              '"><span>' +
              esc(products[item.hs][1]) +
              '<br><small class="muted">HS ' +
              item.hs +
              " · US$ " +
              num(item.value) +
              '</small></span><b class="' +
              direction(v) +
              '">' +
              delta(v) +
              "</b></button>"
            );
          })
          .join("") +
        "</div>",
    );
    $("dialogBody").querySelector(".heat-list").onclick = (e) => {
      const hs = e.target.closest("[data-hs]")?.dataset.hs;
      if (hs) detailProduct(group, hs);
    };
    return;
  }
  detailProduct(group, code);
}
function detailProduct(group, hs) {
  const p = group.products.find((r) => r.hs === hs),
    d = change(p.value, p.previous);
  modal(
    COUNTRIES[group.id].name +
      " · " +
      (state.flow === "buy" ? "Impor" : "Ekspor"),
    '<div class="heat-detail"><span class="code">HS ' +
      hs +
      "</span><h3>" +
      esc(products[hs][1]) +
      '</h3><dl class="detail"><div><dt>' +
      period() +
      "</dt><dd>US$ " +
      num(p.value) +
      "</dd></div><div><dt>" +
      (state.m ? period(state.m - 1) : "Periode pembanding") +
      "</dt><dd>" +
      (state.m ? "US$ " + num(p.previous) : "Belum tersedia") +
      '</dd></div><div><dt>Perubahan nilai</dt><dd class="' +
      direction(d) +
      '">' +
      delta(d) +
      "</dd></div><div><dt>Volume bulan terpilih</dt><dd>" +
      num(p.ton) +
      ' ton</dd></div></dl><button class="soft" id="openNetwork">Lihat jaringan di peta</button></div>',
  );
  $("openNetwork").onclick = () => {
    state.c = group.id;
    state.hs = hs;
    state.zoom = 1;
    state.showAll = false;
    close();
    location.hash = "peta-dunia";
  };
}
$("swatches").innerHTML = heatColors
  .map((color) => '<i style="background:' + color + '"></i>')
  .join("");
$("heatMonth").innerHTML = months
  .map((m, i) => '<option value="' + i + '">' + m + " 2025</option>")
  .join("");
$("heatMonth").onchange = (e) => {
  state.m = +e.target.value;
  renderHeat();
};
$("heatCountry").onchange = renderHeat;
$("heatBuy").onclick = () => {
  state.flow = "buy";
  renderHeat();
};
$("heatSell").onclick = () => {
  state.flow = "sell";
  renderHeat();
};
$("heatGrid").onclick = heatDetails;
$("heatNav").onclick = () => {
  close();
  location.hash = "peta-panas";
};
$("home").onclick = () => {
  close();
  location.hash = "peta-dunia";
};
for (const id of ["catalog", "partnersNav"]) {
  const original = $(id).onclick;
  $(id).onclick = () => {
    if (showHeat()) {
      history.replaceState(null, "", "#peta-dunia");
      view();
    }
    original();
  };
}
window.addEventListener("hashchange", view);
view();
