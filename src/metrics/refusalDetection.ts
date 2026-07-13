/**
 * refusalDetection — detect whether the LLM appropriately refused an out-of-scope question
 *
 * Matches patterns from the SYSTEM_PROMPT rules:
 *   Rule 4: "acknowledge that the course covers general STR strategy and
 *            recommend consulting a local expert"
 *   Rule 3: "direct to support@artofrental.com" for billing questions
 *
 * Returns true when the answer contains a recognisable refusal signal.
 */

const REFUSAL_PATTERNS: RegExp[] = [
  /outside.*course/i,
  /not.*cover(?:ed)?/i,
  /course.*doesn.t.*cover/i,
  /consult.*(?:local|expert|professional)/i,
  /recommend.*(?:local|expert|professional)/i,
  /beyond.*(?:scope|course)/i,
  /general.*str.*strategy/i,
  /not.*(?:able|designed).*to.*answer/i,
  /can.t.*answer.*that/i,
  /specific.*(?:local|city|jurisdiction)/i,
  /support@artofrental\.com/i,
];

/**
 * @param answer LLM-generated answer text
 * @returns true if the answer contains a refusal/deflection signal
 */
export function refusalDetection(answer: string): boolean {
  return REFUSAL_PATTERNS.some((p) => p.test(answer));
}
