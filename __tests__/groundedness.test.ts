import { describe, it, expect } from 'vitest';
import { groundedness } from '../src/metrics/groundedness.js';

describe('groundedness', () => {
  it('returns ~1.0 when answer content tokens are all in context', () => {
    const context = 'Dynamic pricing tools adjust nightly rates based on seasonal demand and local competition.';
    const answer  = 'Pricing tools adjust nightly rates based on seasonal demand.';
    const score = groundedness(answer, context);
    // All content tokens from the answer appear in context
    expect(score).toBeGreaterThan(0.8);
  });

  it('returns low score when answer contains hallucinated content', () => {
    const context = 'Guest communication should be prompt and friendly.';
    const answer  = 'You should invest in cryptocurrency and buy real estate in Dubai.';
    const score = groundedness(answer, context);
    // Almost no overlap with context
    expect(score).toBeLessThan(0.2);
  });

  it('returns 0 for empty answer', () => {
    expect(groundedness('', 'some context about Airbnb pricing')).toBe(0);
  });

  it('handles answer consisting only of stop-words', () => {
    // Stop-words only → no content tokens → returns 0
    const score = groundedness('the and or but is are', 'pricing tool for Airbnb hosts');
    expect(score).toBe(0);
  });

  it('is symmetric in the sense that longer context increases coverage', () => {
    const answer = 'Listing titles should include property type and key amenity.';
    const shortCtx = 'Listing titles matter.';
    const richCtx  = 'Listing titles should clearly describe the property type and highlight the most attractive amenity to attract clicks.';
    const s1 = groundedness(answer, shortCtx);
    const s2 = groundedness(answer, richCtx);
    expect(s2).toBeGreaterThan(s1);
  });
});
