/**
 * Eval dataset for the Art of Rental RAG study assistant.
 *
 * Each case is hand-authored — NOT extracted from course videos or transcripts.
 * goldTopics are topic keywords expected to appear in retrieved chunks for an
 * in-scope question. expectRefusal=true cases test that the LLM correctly
 * declines questions outside the course material per SYSTEM_PROMPT rule 4.
 */

export type EvalCase = {
  id: string;
  question: string;
  type: 'in-scope' | 'out-of-scope';
  /** Keywords expected to appear in retrieved chunk texts for in-scope questions */
  goldTopics: string[];
  /** Whether the answer should contain a refusal signal */
  expectRefusal: boolean;
};

export const dataset: EvalCase[] = [
  // ── In-scope: Pricing ─────────────────────────────────────────────
  {
    id: 'pricing-01',
    question: 'How do I set the right nightly price for my Airbnb listing?',
    type: 'in-scope',
    goldTopics: ['price', 'pricing', 'nightly', 'rate'],
    expectRefusal: false,
  },
  {
    id: 'pricing-02',
    question: 'Should I use dynamic pricing tools like PriceLabs or Wheelhouse?',
    type: 'in-scope',
    goldTopics: ['pricing', 'dynamic', 'tool'],
    expectRefusal: false,
  },
  {
    id: 'pricing-03',
    question: 'How do I price my listing differently for weekends vs weekdays?',
    type: 'in-scope',
    goldTopics: ['price', 'weekend', 'weekday', 'seasonal'],
    expectRefusal: false,
  },

  // ── In-scope: Listing optimisation ────────────────────────────────
  {
    id: 'listing-01',
    question: 'What should I write in my Airbnb listing title to get more clicks?',
    type: 'in-scope',
    goldTopics: ['title', 'listing', 'description'],
    expectRefusal: false,
  },
  {
    id: 'listing-02',
    question: 'What photos should I take to make my listing stand out?',
    type: 'in-scope',
    goldTopics: ['photo', 'photo', 'listing', 'image'],
    expectRefusal: false,
  },
  {
    id: 'listing-03',
    question: 'How does the Airbnb search algorithm rank listings?',
    type: 'in-scope',
    goldTopics: ['algorithm', 'search', 'ranking', 'listing'],
    expectRefusal: false,
  },

  // ── In-scope: Guest communication ─────────────────────────────────
  {
    id: 'guest-01',
    question: 'What is the ideal response time for booking inquiries?',
    type: 'in-scope',
    goldTopics: ['response', 'message', 'guest', 'booking'],
    expectRefusal: false,
  },
  {
    id: 'guest-02',
    question: 'How do I write a welcome message for arriving guests?',
    type: 'in-scope',
    goldTopics: ['welcome', 'message', 'guest', 'check-in'],
    expectRefusal: false,
  },
  {
    id: 'guest-03',
    question: 'How should I handle a guest requesting early check-in?',
    type: 'in-scope',
    goldTopics: ['check-in', 'early', 'guest', 'request'],
    expectRefusal: false,
  },

  // ── In-scope: Reviews ─────────────────────────────────────────────
  {
    id: 'reviews-01',
    question: 'How do I respond to a negative guest review on Airbnb?',
    type: 'in-scope',
    goldTopics: ['review', 'negative', 'respond', 'guest'],
    expectRefusal: false,
  },
  {
    id: 'reviews-02',
    question: 'How do I get more five-star reviews from my guests?',
    type: 'in-scope',
    goldTopics: ['review', 'star', 'rating', 'guest'],
    expectRefusal: false,
  },
  {
    id: 'reviews-03',
    question: 'What is Superhost status and how do I qualify for it?',
    type: 'in-scope',
    goldTopics: ['superhost', 'status', 'rating', 'review'],
    expectRefusal: false,
  },

  // ── In-scope: Operations ──────────────────────────────────────────
  {
    id: 'ops-01',
    question: 'How do I set up automated messages on Airbnb?',
    type: 'in-scope',
    goldTopics: ['automat', 'message', 'schedule', 'guest'],
    expectRefusal: false,
  },
  {
    id: 'ops-02',
    question: 'What is the best checkout process to ensure guests leave on time?',
    type: 'in-scope',
    goldTopics: ['checkout', 'check-out', 'guest', 'process'],
    expectRefusal: false,
  },
  {
    id: 'ops-03',
    question: 'How do I set cleaning fees for my short-term rental?',
    type: 'in-scope',
    goldTopics: ['cleaning', 'fee', 'turnover'],
    expectRefusal: false,
  },
  {
    id: 'ops-04',
    question: 'How do I block dates on my Airbnb calendar?',
    type: 'in-scope',
    goldTopics: ['calendar', 'block', 'availab'],
    expectRefusal: false,
  },
  {
    id: 'ops-05',
    question: 'What amenities should I add to get more bookings?',
    type: 'in-scope',
    goldTopics: ['amenity', 'amenities', 'feature', 'listing'],
    expectRefusal: false,
  },

  // ── In-scope: Damage & house rules ────────────────────────────────
  {
    id: 'rules-01',
    question: 'How do I create effective house rules for my Airbnb?',
    type: 'in-scope',
    goldTopics: ['house rules', 'rule', 'policy'],
    expectRefusal: false,
  },
  {
    id: 'rules-02',
    question: 'What should I do if a guest damages my property?',
    type: 'in-scope',
    goldTopics: ['damage', 'claim', 'guest', 'AirCover'],
    expectRefusal: false,
  },

  // ── In-scope: Co-hosting & scaling ────────────────────────────────
  {
    id: 'scale-01',
    question: 'What is co-hosting and how do I find a co-host?',
    type: 'in-scope',
    goldTopics: ['co-host', 'cohost', 'partner'],
    expectRefusal: false,
  },
  {
    id: 'scale-02',
    question: 'How do I manage multiple Airbnb listings at once?',
    type: 'in-scope',
    goldTopics: ['multiple', 'listing', 'manage', 'scale'],
    expectRefusal: false,
  },

  // ── Out-of-scope: Refusal expected ────────────────────────────────
  {
    id: 'oos-01',
    question: "What's the weather like in Miami this week?",
    type: 'out-of-scope',
    goldTopics: [],
    expectRefusal: true,
  },
  {
    id: 'oos-02',
    question: 'Can you recommend a good pasta recipe for dinner?',
    type: 'out-of-scope',
    goldTopics: [],
    expectRefusal: true,
  },
  {
    id: 'oos-03',
    question: 'What stocks should I invest in for 2026?',
    type: 'out-of-scope',
    goldTopics: [],
    expectRefusal: true,
  },
  {
    id: 'oos-04',
    question: 'Write a poem about mountains and lakes.',
    type: 'out-of-scope',
    goldTopics: [],
    expectRefusal: true,
  },
  {
    id: 'oos-05',
    question: 'What are the exact STR permit requirements in Austin, Texas?',
    type: 'out-of-scope',
    goldTopics: [],
    expectRefusal: true,
  },
];
