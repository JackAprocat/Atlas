export function shiftMonth(period, offset) {
  const date = new Date(
    Date.UTC(
      Number(period.slice(0, 4)),
      Number(period.slice(4)) - 1 + offset,
      1,
    ),
  );
  return date.toISOString().slice(0, 7).replace("-", "");
}
export function percent(current, base) {
  return Number.isFinite(current) && Number.isFinite(base) && base > 0
    ? (100 * (current - base)) / base
    : null;
}
export function indexMarket(datasets) {
  const key = (p, c, f, h) => [p, c, f, h].join("/");
  const entries = new Map(),
    periods = new Set(),
    reporters = new Set(),
    products = new Set(),
    byPeriod = new Map();
  for (const d of datasets) {
    const revision = d.revisions.at(-1);
    const series = {
      ...d,
      ...revision,
      world: revision.records.find((r) => r.partner === 0),
      partners: revision.records.filter((r) => r.partner !== 0),
    };
    const id = key(d.period, d.reporter, d.flow, d.hs);
    if (entries.has(id)) throw Error("Duplikat seri " + id);
    entries.set(id, series);
    periods.add(d.period);
    reporters.add(d.reporter);
    products.add(d.hs);
    const group = d.period + "/" + d.flow;
    if (!byPeriod.has(group)) byPeriod.set(group, []);
    byPeriod.get(group).push(series);
  }
  const get = (p, c, f, h) => entries.get(key(p, c, f, h));
  function heat(p, flow) {
    const groups = new Map(),
      prev = shiftMonth(p, -1);
    for (const s of byPeriod.get(p + "/" + flow) || []) {
      if (s.world?.usd == null) continue;
      if (!groups.has(s.reporter))
        groups.set(s.reporter, {
          id: s.reporter,
          products: [],
          value: 0,
          previous: 0,
        });
      const g = groups.get(s.reporter),
        v = s.world.usd,
        b = get(prev, s.reporter, flow, s.hs)?.world?.usd ?? null;
      g.products.push({
        hs: s.hs,
        value: v,
        previous: b,
        ton: s.world.kg == null ? null : s.world.kg / 1000,
      });
      g.value += v;
      g.previous = g.previous === null || b === null ? null : g.previous + b;
    }
    for (const g of groups.values()) {
      const prior = (byPeriod.get(prev + "/" + flow) || []).filter(
        (r) => r.reporter === g.id && r.world?.usd != null,
      );
      if (prior.length !== g.products.length) g.previous = null;
      g.products.sort((a, b) => b.value - a.value);
    }
    return [...groups.values()].sort((a, b) => b.value - a.value);
  }
  return {
    get,
    heat,
    periods: [...periods].sort(),
    reporters: [...reporters],
    products: [...products],
  };
}
