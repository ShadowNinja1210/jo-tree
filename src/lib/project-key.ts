export type KeyOwner = { key: string; name: string };

/** A key from the name: its initials, or the first letters of one word, that no project has. */
export function suggestKey(name: string, projects: KeyOwner[]) {
  const words = name.toUpperCase().replace(/[^A-Z0-9 ]/g, " ").trim().split(/\s+/).filter(Boolean);
  const letters = words.join("").replace(/^[0-9]+/, "");
  const base = (words.length > 1 ? words.map((word) => word[0]).join("").slice(0, 4) : letters.slice(0, 2))
    .replace(/^[0-9]+/, "");
  const taken = new Set(projects.map((project) => project.key));
  const choices = [base, letters.slice(0, 3), letters.slice(0, 4), `${base}2`, `${base}3`];
  return choices.find((key) => /^[A-Z][A-Z0-9]{1,9}$/.test(key) && !taken.has(key)) ?? "";
}

/** What is wrong with a key, or nothing. */
export function keyProblem(key: string, projects: KeyOwner[]) {
  if (!/^[A-Z][A-Z0-9]{1,9}$/.test(key)) {
    return "Use 2 to 10 letters or numbers, starting with a letter.";
  }
  const owner = projects.find((project) => project.key === key);
  if (owner) return `${key} is already used by ${owner.name}.`;
}
