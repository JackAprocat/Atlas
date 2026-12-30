export function bindComparisons({
  state,
  market,
  ui,
  format,
  display,
  openMarket,
  exportFile,
}) {
  const { month, usd, tonnes, delta, escape, name, label, change, shift } =
    format;
  ui("compare").onclick = () => {
    const rankings = market.reporters
      .map((c) => {
        const world = market.get(state.period, c, state.flow, state.hs)?.world;
        const prev = market.get(
          shift(state.period, -1),
          c,
          state.flow,
          state.hs,
        )?.world;
        return { c, world, difference: change(world?.usd, prev?.usd) };
      })
      .filter((r) => r.world?.usd != null)
      .sort((a, b) => b.world.usd - a.world.usd);
    const title =
      (state.flow === "M" ? "Pasar impor" : "Pasar ekspor") +
      " · " +
      label(state.hs);
    display(
      title,
      "<p>" +
        month(state.period) +
        " · HS " +
        state.hs +
        '</p><p class="quality">Pelapor dalam snapshot diurutkan menurut total nilai perdagangan. Persentase menunjukkan perubahan nilai terhadap bulan sebelumnya.</p><div class="list">' +
        (rankings
          .map(
            (r) =>
              '<button class="result" data-market="' +
              r.c +
              '"><span class="desc">' +
              escape(name(r.c)) +
              "</span><b>" +
              usd(r.world.usd) +
              "</b><span>" +
              delta(r.difference) +
              "</span></button>",
          )
          .join("") || "<p>Belum ada laporan yang sesuai.</p>") +
        "</div>",
    );
    ui("dialogBody")
      .querySelectorAll("[data-market]")
      .forEach((b) => (b.onclick = () => openMarket(+b.dataset.market)));
  };
  ui("history").onclick = () => {
    const rows = market.periods
      .map((p) => market.get(p, state.c, state.flow, state.hs))
      .filter((s) => s?.world)
      .sort((a, b) => b.period.localeCompare(a.period));
    display(
      "Riwayat bulanan",
      "<p>" +
        escape(name(state.c)) +
        " · " +
        escape(label(state.hs)) +
        " · " +
        (state.flow === "M" ? "Impor" : "Ekspor") +
        '</p><div class="list">' +
        (rows
          .map(
            (s) =>
              '<button class="result" data-period="' +
              s.period +
              '"><span class="desc">' +
              month(s.period) +
              "</span><strong>" +
              usd(s.world.usd) +
              "</strong><span>" +
              tonnes(s.world.kg) +
              "</span></button>",
          )
          .join("") || "<p>Seri belum tersedia.</p>") +
        "</div>" +
        (rows.length
          ? '<button class="soft" id="exportSeries">Ekspor riwayat CSV</button>'
          : ""),
    );
    ui("dialogBody")
      .querySelectorAll("[data-period]")
      .forEach(
        (b) =>
          (b.onclick = () => {
            state.period = b.dataset.period;
            openMarket(state.c);
          }),
      );
    if (ui("exportSeries"))
      ui("exportSeries").onclick = () =>
        exportFile(
          [
            [
              "period",
              "reporter",
              "flow",
              "hs2022",
              "world_usd",
              "world_net_kg",
              "net_weight_estimated",
              "retrieved_utc",
              "source",
            ],
            ...rows.map((s) => [
              s.period,
              s.reporter,
              s.flow,
              s.hs,
              s.world.usd,
              s.world.kg,
              s.world.estimated,
              s.retrievedAt,
              s.source,
            ]),
          ],
          "atlas-riwayat-" +
            state.c +
            "-" +
            state.flow +
            "-" +
            state.hs +
            ".csv",
        );
  };
}
