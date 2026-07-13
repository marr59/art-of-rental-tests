import { describe, it, expect } from 'vitest';
import { retrievalRelevance } from '../src/metrics/retrievalRelevance.js';

const pricingChunk = { text: 'Dynamic pricing tools like PriceLabs help adjust nightly rates based on demand.' };
const reviewChunk  = { text: 'Responding to negative reviews professionally improves your star rating.' };
const calendarChunk = { text: 'Block your calendar during personal stays to avoid double-bookings.' };

describe('retrievalRelevance', () => {
  it('returns 1.0 when all gold topics appear in top-k', () => {
    const score = retrievalRelevance(
      [pricingChunk, reviewChunk],
      ['pricing', 'nightly'],
      2
    );
    expect(score).toBe(1);
  });

  it('returns 0.5 when half the gold topics are covered', () => {
    const score = retrievalRelevance(
      [reviewChunk],
      ['review', 'pricing'],
      1
    );
    expect(score).toBe(0.5);
  });

  it('returns 0.0 when no gold topics appear in chunks', () => {
    const score = retrievalRelevance(
      [calendarChunk],
      ['visa', 'passport'],
      1
    );
    expect(score).toBe(0);
  });

  it('returns 1.0 for empty goldTopics (vacuously covered)', () => {
    const score = retrievalRelevance([pricingChunk], [], 1);
    expect(score).toBe(1);
  });

  it('respects k — only looks at top-k chunks', () => {
    // pricing chunk is second; k=1 should only see reviewChunk → 0.0
    const score = retrievalRelevance(
      [reviewChunk, pricingChunk],
      ['pricing'],
      1
    );
    expect(score).toBe(0);

    // k=2 includes pricingChunk → 1.0
    const score2 = retrievalRelevance(
      [reviewChunk, pricingChunk],
      ['pricing'],
      2
    );
    expect(score2).toBe(1);
  });

  it('is case-insensitive for gold topics and chunk text', () => {
    const score = retrievalRelevance(
      [{ text: 'DYNAMIC PRICING is recommended for STR hosts.' }],
      ['dynamic', 'pricing'],
      1
    );
    expect(score).toBe(1);
  });
});
