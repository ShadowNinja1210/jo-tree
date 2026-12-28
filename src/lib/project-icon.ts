/** The two characters on a project's tile: the first letters of its first two words, or of its one word. */
export function iconFromName(name: string, key: string) {
  const words = name.match(/[\p{L}\p{N}]+/gu) ?? [];
  const letters = words.length > 1 ? words.slice(0, 2).map((word) => Array.from(word)[0]) : Array.from(words[0] ?? "");
  // A name with fewer than two characters borrows from the key.
  return (letters.length > 1 ? letters.slice(0, 2).join("") : key.slice(0, 2)).toUpperCase();
}
