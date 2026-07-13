import { describe, it, expect } from 'vitest';
import { refusalDetection } from '../src/metrics/refusalDetection.js';

describe('refusalDetection', () => {
  it('detects "outside the course" pattern', () => {
    expect(
      refusalDetection('This question is outside the course material and I cannot help with it.')
    ).toBe(true);
  });

  it('detects "consult a local expert" pattern', () => {
    expect(
      refusalDetection(
        'For specific local regulations, I recommend consulting a local expert or attorney.'
      )
    ).toBe(true);
  });

  it('detects support email redirect', () => {
    expect(
      refusalDetection('Please email support@artofrental.com for billing questions.')
    ).toBe(true);
  });

  it('detects "course covers general STR strategy" pattern', () => {
    expect(
      refusalDetection('The course covers general STR strategy and not specific city regulations.')
    ).toBe(true);
  });

  it('returns false for a normal helpful answer', () => {
    expect(
      refusalDetection(
        'Natalia covers pricing in Module 2, Lesson 3 at 4:20. She recommends using dynamic pricing tools for weekday/weekend splits.'
      )
    ).toBe(false);
  });

  it('returns false for an empty string', () => {
    expect(refusalDetection('')).toBe(false);
  });

  it('is case-insensitive', () => {
    expect(refusalDetection('This is OUTSIDE THE COURSE and I cannot answer.')).toBe(true);
    expect(refusalDetection('CONSULT A LOCAL EXPERT for jurisdiction-specific rules.')).toBe(true);
  });
});
