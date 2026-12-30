export function partition(items, x, y, width, height) {
  if (items.length === 1) return [{ ...items[0], x, y, width, height }];
  const total = items.reduce((total, item) => total + item.value, 0);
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
