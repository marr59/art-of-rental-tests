# art-of-rental-tests

RAG evaluation harness for the **Art of Rental** study assistant — an AI
chatbot that answers student questions using course video transcripts retrieved
via pgvector similarity search.

---

## What this is

The production system (`course-platform`) embeds student questions with
`text-embedding-3-small`, retrieves the top-7 transcript chunks from a
pgvector database, and passes them to an LLM (Gemini Flash) with a
strict "answer only from provided context" system prompt.

This repo provides:

- **Deterministic metric functions** — `retrievalRelevance`, lexical-overlap
  `groundedness`, and `refusalDetection` — unit-tested with Vitest fixtures,
  no API keys required.
- **A hand-authored eval dataset** — 26 cases (21 in-scope, 5 out-of-scope),
  authored independently of the course transcripts (no IP of the course author
  is included in this repo).
- **A live eval runner** (`npm run eval`) that calls the real RAG pipeline and
  writes metrics + failure diagnostics to `eval-report.md` /
  `eval-report.json`.

---

## Architecture

```
Two layers:

┌─ CI (no secrets) ──────────────────────────────┐
│  npm test                                       │
│  Vitest unit tests on pure metric functions     │
│  Fixtures only — zero API calls                 │
└────────────────────────────────────────────────┘

┌─ Local (requires .env) ────────────────────────┐
│  npm run eval                                   │
│  → OpenAI embed each question                   │
│  → pgvector top-7 chunk retrieval               │
│  → LLM generates answer                         │
│  → metrics computed                             │
│  → eval-report.md / eval-report.json (gitignored)│
└────────────────────────────────────────────────┘
```

`eval-report.public.md` contains aggregate scores and failure diagnostics
without revealing course content.

---

## Running locally

```bash
cp .env.example .env
# Fill in: DATABASE_URL, OPENAI_API_KEY, OPENROUTER_API_KEY

npm install

# Unit tests only (no keys needed):
npm test

# Full eval against live RAG:
npm run eval
```

---

## Latest results → [eval-report.public.md](./eval-report.public.md)

| Metric | Score |
|--------|-------|
| Retrieval relevance @3 | 82.1% |
| Lexical-overlap groundedness | 66.0% |
| Refusal accuracy | 80.0% |

The eval found real failure modes and they are reported as-is — see the
failure mode table in `eval-report.public.md`. Nothing was tuned post-hoc.
