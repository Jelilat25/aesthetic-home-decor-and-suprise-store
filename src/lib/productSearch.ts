/* PRODUCT SEARCH — finds products as visitors type.
 * Exact name matches come first, then products whose name, collection
 * or description share words with the search (e.g. "chair" shows every chair).
 * Small typos are forgiven (e.g. "chiar" still finds chairs).
 */
import { Product, collections } from "@/data/products";

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9 ]/g, " ");

// How many letter changes turn a into b (used to forgive typos).
const distance = (a: string, b: string) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
};

const wordScore = (q: string, words: string[]) => {
  let best = 0;
  for (const w of words) {
    if (w === q) return 3;
    if (w.startsWith(q)) best = Math.max(best, 2.5);
    else if (w.includes(q)) best = Math.max(best, 1.5);
    else if (q.length >= 4 && distance(q, w.slice(0, q.length + 1)) <= 1) best = Math.max(best, 1);
  }
  return best;
};

export function searchProducts(list: Product[], query: string, limit = 8): Product[] {
  const q = norm(query).trim();
  if (!q) return [];
  const terms = q.split(/\s+/);
  return list
    .map((p) => {
      const name = norm(p.name);
      const col = norm(collections.find((c) => c.id === p.collection)?.name ?? "");
      const nameWords = name.split(/\s+/);
      const otherWords = norm(`${col} ${p.description} ${p.materials}`).split(/\s+/);
      let score = name.includes(q) ? 10 : 0;
      for (const t of terms) score += wordScore(t, nameWords) * 2 + wordScore(t, otherWords);
      return { p, score };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((r) => r.p);
}
