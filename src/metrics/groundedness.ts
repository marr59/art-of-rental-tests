/**
 * lexicalOverlapGroundedness — content-word overlap between answer and retrieved context
 *
 * A LEXICAL PROXY for groundedness: strips stop-words, then measures what
 * fraction of the answer's content tokens appear verbatim in the retrieved context.
 *
 * Limitations (known, intentional):
 *   - Penalises paraphrasing and synonyms as hallucinations (false positives).
 *   - Does NOT detect semantic faithfulness.
 *   - A proper groundedness metric requires an LLM judge or embedding similarity,
 *     both of which need API keys and are excluded from CI.
 *
 * Use this as a cheap signal, not a ground truth. The exported name
 * `groundedness` is kept for API compatibility; the docstring is the contract.
 */

const STOPWORDS = new Set([
  'the','a','an','is','are','was','were','be','been','being',
  'have','has','had','do','does','did','will','would','could',
  'should','may','might','shall','can','to','of','in','on',
  'at','for','with','by','from','and','or','but','not','this',
  'that','it','as','if','than','so','its','their','you','your',
  'we','our','they','he','she','her','his','who','what','how',
  'when','where','which','all','also','just','more','about',
]);

function contentTokens(text: string): string[] {
  return (
    text
      .toLowerCase()
      .match(/\b[a-z]{3,}\b/g)
      ?.filter((w) => !STOPWORDS.has(w)) ?? []
  );
}

/**
 * @param answer   LLM-generated answer text
 * @param context  Concatenated retrieved chunk texts (buildContext output)
 * @returns 0–1 fraction of answer content-tokens found in context
 */
export function groundedness(answer: string, context: string): number {
  const answerTokens = contentTokens(answer);
  if (answerTokens.length === 0) return 0;
  const contextSet = new Set(contentTokens(context));
  const grounded = answerTokens.filter((t) => contextSet.has(t));
  return grounded.length / answerTokens.length;
}
