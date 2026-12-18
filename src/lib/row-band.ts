/** Darker band for every other row. Tables with more than one season band by year instead, so odd seasons such as 2025 and 2023 share the darker color and even seasons stay white. */
export function isShadedRow(index: number, season: number | null, seasonCount: number): boolean {
  if (season != null && seasonCount > 1) return season % 2 === 1;
  return index % 2 === 1;
}
