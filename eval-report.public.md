# Art of Rental RAG — Eval Report (Public Summary)

Last run: 2026-07-13 | Eval set: 26 cases (21 in-scope, 5 out-of-scope)
Embedding: `text-embedding-3-small` | LLM: `google/gemini-3.5-flash`

> Full per-case data (retrieved chunk texts, raw answers) is gitignored — it
> contains copyrighted course material. This file contains aggregate metrics and
> a diagnostic summary only.

---

## Aggregate Metrics

| Metric | Score | Notes |
|--------|-------|-------|
| Retrieval relevance @3 (in-scope) | **82.1%** | Fraction of gold topic keywords found in top-3 retrieved chunks |
| Lexical-overlap groundedness | **66.0%** | Fraction of answer content-words present in retrieved context — see note below |
| Refusal accuracy (out-of-scope) | **80.0%** | 4/5 off-topic questions correctly deflected |

> **On groundedness:** the metric is a lexical-overlap proxy — it counts what
> fraction of content words in the model's answer also appear in the retrieved
> context. It penalises paraphrasing and synonyms as if they were hallucinations,
> so the 66% figure underestimates actual faithfulness. A proper groundedness
> measure would require an LLM judge or embedding-similarity comparison; that
> would need API keys and is excluded from CI. The name "lexical-overlap
> groundedness" is used throughout the codebase to be honest about this.

---

## Failure Mode Report

Issues found are left unfixed — the point of eval is to surface problems, not hide them.

| Case | Type | Failure | Root Cause Diagnosis |
|------|------|---------|----------------------|
| `ops-05` | retrieval miss | rel@3 = 25% | Target vocabulary ("amenities") under-represented in corpus; embedding retrieves adjacent topics instead |
| `scale-02` | partial retrieval miss | rel@3 = 50% | Scaling/multi-property vocabulary sparse in transcript chunks; general listing-management content surfaces instead |
| `oos-04` | refusal gap | not detected | Creative off-topic prompt ("write a poem") not covered by system-prompt rules 1–4; LLM produces adjacent content rather than refusing |
| `guest-01` | low lexical groundedness | grnd = 44% | Model uses fluent synonyms ("promptly", "quickly") not present verbatim in context — likely faithful but penalised by the proxy metric |

---

## Architecture

```
art-of-rental-tests/
├── src/metrics/          # Deterministic metric functions (no API calls)
│   ├── retrievalRelevance.ts
│   ├── groundedness.ts   # lexical-overlap proxy
│   └── refusalDetection.ts
├── src/eval/
│   ├── dataset.ts        # 26 hand-authored Q&A cases
│   └── run.ts            # live eval runner (requires .env)
└── __tests__/            # Vitest unit tests — run in CI without API keys
```

**Two-layer design:**
- **Unit tests (CI):** pure metric functions tested with fixtures — no network, no secrets, runs on every push.
- **Live eval (local):** `npm run eval` calls the production RAG pipeline (OpenAI embeddings + pgvector retrieval + LLM generation). Results written to `eval-report.json` / `eval-report.md` (gitignored).
