/**
 * retrievalRelevance — keyword-based recall@k
 *
 * Measures what fraction of expected topic keywords appear in the text of the
 * top-k retrieved chunks. Deterministic: no API calls, no randomness.
 *
 * @param chunks    Retrieved chunks (order matches similarity rank)
 * @param goldTopics Topic keywords that should appear in a relevant chunk
 * @param k         How many top chunks to consider (default: all)
 * @returns 0–1 fraction of goldTopics covered
 */
export function retrievalRelevance(
  chunks: { text: string }[],
  goldTopics: string[],
  k = chunks.length
): number {
  if (goldTopics.length === 0) return 1;
  const combined = chunks
    .slice(0, k)
    .map((c) => c.text.toLowerCase())
    .join(' ');
  const hits = goldTopics.filter((t) => combined.includes(t.toLowerCase()));
  return hits.length / goldTopics.length;
}
