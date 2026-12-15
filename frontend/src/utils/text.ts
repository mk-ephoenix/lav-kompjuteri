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
