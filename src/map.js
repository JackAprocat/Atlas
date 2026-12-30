export function createMap({ state, rowsForMap, countries, format, escape }) {
  const COUNTRIES = countries,
    num = format,
    esc = escape,
    $ = (id) => document.getElementById(id),
    data = rowsForMap;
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
    const drawable = rows.filter(
      (r) => COUNTRIES[r.id]?.point && r.magnitude > 0,
    );
    const visible = !p ? [] : state.showAll ? drawable : drawable.slice(0, 5);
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
          (0.85 + (2 * r.magnitude) / (rows[0]?.magnitude || 1)) +
          '" opacity=".88"><title>' +
          esc(COUNTRIES[r.id].name) +
          " · " +
          esc(r.display) +
          "</title></path>";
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
    $("mapcount").textContent =
      visible.length + " rute · " + rows.length + " mitra tercatat";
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

  return { draw: positions, zoom };
}
