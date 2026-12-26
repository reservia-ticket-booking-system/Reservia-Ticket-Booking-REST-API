export function niceSteps(highest: number, wanted = 4) {
  const rough = Math.max(1, highest) / wanted;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(
    1,
    [1, 2, 2.5, 5, 10]
      .map((size) => size * power)
      .find((size) => size >= rough && Number.isInteger(size)) ?? 1,
  );
  const count = Math.max(1, Math.ceil(highest / step));
  return Array.from({ length: count + 1 }, (_, index) => index * step);
}

export function pickEvenly<T>(items: T[], most: number) {
  if (items.length <= most) return items.map((item, index) => ({ item, index }));
  return Array.from({ length: most }, (_, place) => {
    const index = Math.round((place * (items.length - 1)) / (most - 1));
    return { item: items[index], index };
  });
}
