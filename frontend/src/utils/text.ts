/**
 * Folds text for search: lower case, Serbian diacritics removed
 * (č/ć → c, š → s, ž → z, đ → dj), so "Šabac", "SABAC" and "sabac" all match.
 */
export function foldForSearch(text: string): string {
  return text
    .toLocaleLowerCase('sr-Latn')
    .replace(/đ/g, 'dj')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
}

/**
 * The Serbian form of a word that follows the number `n`:
 * `one` for 1, 21, 31… (not 11), `few` for 2–4, 22–24… (not 12–14), `many` otherwise.
 * E.g. plural(n, 'isplata', 'isplate', 'isplata').
 */
export function plural(n: number, one: string, few: string, many: string): string {
  const last = n % 10
  const lastTwo = n % 100
  if (last === 1 && lastTwo !== 11) return one
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return few
  return many
}
