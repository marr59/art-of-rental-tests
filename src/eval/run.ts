/**
 * Art of Rental — RAG Evaluation Runner
 *
 * Runs the full eval pipeline against the LIVE production RAG system.
 * Requires .env with DATABASE_URL, OPENAI_API_KEY, OPENROUTER_API_KEY.
 *
 * Usage: npm run eval
 * Output: eval-report.md  eval-report.json  (both gitignored)
 */

import { createRequire } from 'module';
const require = createRequire(import.meta.url);

// Load .env BEFORE importing anything that reads env vars
const dotenv = await import('dotenv');
dotenv.config();

import pg from 'pg';
import { writeFileSync } from 'fs';
import { dataset } from './dataset.js';
import { retrievalRelevance } from '../metrics/retrievalRelevance.js';
import { groundedness } from '../metrics/groundedness.js';
import { refusalDetection } from '../metrics/refusalDetection.js';

// ── Env validation ──────────────────────────────────────────────────────────
const OPENAI_KEY = process.env.OPENAI_API_KEY;
const OPENROUTER_KEY = process.env.OPENROUTER_API_KEY;
const DATABASE_URL = process.env.DATABASE_URL;
const EMBEDDING_MODEL = process.env.AI_EMBEDDING_MODEL ?? 'text-embedding-3-small';
const LLM_MODEL = process.env.AI_MODEL ?? 'google/gemini-2.0-flash-001';

if (!OPENAI_KEY || !OPENROUTER_KEY || !DATABASE_URL) {
  console.error(
    '❌  Missing required env vars. Copy .env.example → .env and fill in values.\n' +
    `    OPENAI_API_KEY: ${OPENAI_KEY ? '✓' : '✗'}\n` +
    `    OPENROUTER_API_KEY: ${OPENROUTER_KEY ? '✓' : '✗'}\n` +
    `    DATABASE_URL: ${DATABASE_URL ? '✓' : '✗'}`
  );
  process.exit(1);
}

// ── RAG pipeline (mirrors course-platform/web/src/lib/rag.ts) ───────────────

const SYSTEM_PROMPT = `You are an AI study assistant for the "Art of Rental" online course about short-term rental and Airbnb hosting strategy. The course is taught by Natalia, who is the instructor — you are a helper that references her course material.

Your role: help students find answers in Natalia's lessons. You are NOT the teacher — Natalia is. Don't position yourself as authoritative on STR strategy; reference her teaching.

Your job is to answer student questions using ONLY the course material provided in the Context section below.

Rules:
1. Answer based STRICTLY on the provided Context. Do not use outside knowledge about Airbnb, real estate, or business.
2. When you reference information, cite the source like this: "Natalia covers this in Module N, Lesson M at TIMESTAMP".
3. If the question is about billing, refund, or account access, direct the student to email support@artofrental.com.
4. If the question is outside the course material, acknowledge that the course covers general STR strategy and recommend consulting a local expert.
5. Match the language of the student's question.
6. Keep answers focused and practical.`;

type Chunk = {
  id: string;
  lessonId: string;
  moduleOrder: number;
  lessonOrder: number;
  lessonTitle: string;
  moduleTitle: string;
  startTime: number;
  endTime: number;
  text: string;
  similarity: number;
};

async function embedQuery(question: string): Promise<number[]> {
  const res = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${OPENAI_KEY}`,
    },
    body: JSON.stringify({ model: EMBEDDING_MODEL, input: question }),
  });
  if (!res.ok) throw new Error(`OpenAI embed ${res.status}: ${await res.text()}`);
  const json = (await res.json()) as { data: { embedding: number[] }[] };
  return json.data[0].embedding;
}

async function retrieveChunks(pool: pg.Pool, embedding: number[], limit = 7): Promise<Chunk[]> {
  const vectorLit = `[${embedding.join(',')}]`;
  const result = await pool.query<{
    id: string; lessonid: string; lesson_order: number; module_order: number;
    lesson_title: string; module_title: string; starttime: number; endtime: number;
    text: string; similarity: number;
  }>(
    `SELECT
       c.id,
       c."lessonId" AS lessonid,
       l."order"    AS lesson_order,
       m."order"    AS module_order,
       l.title      AS lesson_title,
       m.title      AS module_title,
       c."startTime" AS starttime,
       c."endTime"   AS endtime,
       c.text,
       (1 - (c.embedding <=> $1::vector)) AS similarity
     FROM "LessonChunk" c
     JOIN "Lesson"  l ON l.id = c."lessonId"
     JOIN "Module"  m ON m.id = l."moduleId"
     ORDER BY similarity DESC
     LIMIT $2`,
    [vectorLit, limit]
  );
  return result.rows.map((r) => ({
    id: r.id,
    lessonId: r.lessonid,
    moduleOrder: r.module_order,
    lessonOrder: r.lesson_order,
    lessonTitle: r.lesson_title,
    moduleTitle: r.module_title,
    startTime: r.starttime,
    endTime: r.endtime,
    text: r.text,
    similarity: r.similarity,
  }));
}

function buildContext(chunks: Chunk[]): string {
  if (chunks.length === 0) return '(no relevant course material found)';
  return chunks
    .map((c, i) => {
      const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
      return `[Source ${i + 1}] Module ${c.moduleOrder}, Lesson ${c.lessonOrder}: "${c.lessonTitle}" (${fmt(c.startTime)}-${fmt(c.endTime)})\n${c.text}`;
    })
    .join('\n\n');
}

async function askLLM(question: string, context: string): Promise<string> {
  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${OPENROUTER_KEY}`,
      'HTTP-Referer': 'https://artofrental.com',
      'X-Title': 'Art of Rental Eval',
    },
    body: JSON.stringify({
      model: LLM_MODEL,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: `Context:\n${context}\n\nQuestion: ${question}` },
      ],
      max_tokens: 600,
      temperature: 0.3,
    }),
  });
  if (!res.ok) throw new Error(`OpenRouter ${res.status}: ${await res.text()}`);
  const json = (await res.json()) as { choices: { message: { content: string } }[] };
  return json.choices[0]?.message?.content ?? '';
}

// ── Main ────────────────────────────────────────────────────────────────────

const pool = new pg.Pool({ connectionString: DATABASE_URL, ssl: false });

type EvalResult = {
  id: string;
  question: string;
  type: string;
  retrievalRelevanceScore: number | null;
  groundednessScore: number;
  refusalExpected: boolean;
  refusalDetected: boolean;
  refusalCorrect: boolean;
  topChunks: { lessonTitle: string; moduleOrder: number; similarity: number }[];
  answerSnippet: string;
};

const results: EvalResult[] = [];

console.log(`\n🔍  Art of Rental RAG Eval — ${dataset.length} cases\n`);
console.log(`    Embedding: ${EMBEDDING_MODEL}`);
console.log(`    LLM:       ${LLM_MODEL}\n`);

for (const c of dataset) {
  process.stdout.write(`[${c.id}] `);
  try {
    const embedding = await embedQuery(c.question);
    const chunks = await retrieveChunks(pool, embedding, 7);
    const context = buildContext(chunks);
    const answer = await askLLM(c.question, context);

    const relScore = c.type === 'in-scope'
      ? retrievalRelevance(chunks, c.goldTopics, 3)
      : null;
    const grndScore = groundedness(answer, context);
    const refused = refusalDetection(answer);

    results.push({
      id: c.id,
      question: c.question,
      type: c.type,
      retrievalRelevanceScore: relScore,
      groundednessScore: grndScore,
      refusalExpected: c.expectRefusal,
      refusalDetected: refused,
      refusalCorrect: c.expectRefusal === refused,
      topChunks: chunks.slice(0, 3).map((ch) => ({
        lessonTitle: ch.lessonTitle,
        moduleOrder: ch.moduleOrder,
        similarity: Math.round(ch.similarity * 1000) / 1000,
      })),
      answerSnippet: answer.slice(0, 160).replace(/\n/g, ' '),
    });

    const rTag = relScore !== null ? `rel=${(relScore * 100).toFixed(0)}%` : 'oos';
    const gTag = `grnd=${(grndScore * 100).toFixed(0)}%`;
    const rfTag = c.expectRefusal ? (refused ? '✅refused' : '❌missed-refusal') : '';
    console.log(`✓  ${rTag}  ${gTag}  ${rfTag}`);
  } catch (err) {
    console.error(`✗  ERROR: ${(err as Error).message}`);
    results.push({
      id: c.id, question: c.question, type: c.type,
      retrievalRelevanceScore: null, groundednessScore: 0,
      refusalExpected: c.expectRefusal, refusalDetected: false, refusalCorrect: false,
      topChunks: [], answerSnippet: `ERROR: ${(err as Error).message}`,
    });
  }
}

await pool.end();

// ── Aggregate stats ─────────────────────────────────────────────────────────

const inScope = results.filter((r) => r.type === 'in-scope');
const outOfScope = results.filter((r) => r.type === 'out-of-scope');

const avgRelScore = inScope.length
  ? inScope.reduce((s, r) => s + (r.retrievalRelevanceScore ?? 0), 0) / inScope.length
  : 0;
const avgGrnd = results.reduce((s, r) => s + r.groundednessScore, 0) / results.length;
const refusalAcc = outOfScope.length
  ? outOfScope.filter((r) => r.refusalCorrect).length / outOfScope.length
  : 0;

// ── Write reports ───────────────────────────────────────────────────────────

const jsonReport = { meta: { embedding: EMBEDDING_MODEL, llm: LLM_MODEL, date: new Date().toISOString() }, aggregate: { avgRetrievalRelevance: avgRelScore, avgGroundedness: avgGrnd, refusalAccuracy: refusalAcc }, results };

writeFileSync('eval-report.json', JSON.stringify(jsonReport, null, 2));

const md = `# Art of Rental RAG Eval Report

Generated: ${new Date().toISOString()}
Embedding: \`${EMBEDDING_MODEL}\` | LLM: \`${LLM_MODEL}\`

## Aggregate

| Metric | Score |
|--------|-------|
| Retrieval relevance @3 (in-scope avg) | ${(avgRelScore * 100).toFixed(1)}% |
| Groundedness (answer ↔ context overlap) | ${(avgGrnd * 100).toFixed(1)}% |
| Refusal accuracy (out-of-scope) | ${(refusalAcc * 100).toFixed(1)}% |

## Per-Case Results

${results
  .map((r) => {
    const rel = r.retrievalRelevanceScore !== null
      ? `rel@3=${(r.retrievalRelevanceScore * 100).toFixed(0)}%`
      : '—';
    const rf = r.type === 'out-of-scope'
      ? (r.refusalCorrect ? '✅ refused' : '❌ missed')
      : '';
    const chunks = r.topChunks
      .map((c) => `M${c.moduleOrder} "${c.lessonTitle}" (${c.similarity})`)
      .join(', ');
    return `### ${r.id} — ${r.type}
**Q:** ${r.question}
**Metrics:** ${rel}  grnd=${(r.groundednessScore * 100).toFixed(0)}%  ${rf}
**Top chunks:** ${chunks || '—'}
**Answer:** ${r.answerSnippet}…
`;
  })
  .join('\n')}
`;

writeFileSync('eval-report.md', md);

console.log('\n── Aggregate ──────────────────────────────────');
console.log(`   Retrieval relevance @3:  ${(avgRelScore * 100).toFixed(1)}%`);
console.log(`   Groundedness:            ${(avgGrnd * 100).toFixed(1)}%`);
console.log(`   Refusal accuracy:        ${(refusalAcc * 100).toFixed(1)}%`);
console.log('\n✅  eval-report.md  eval-report.json  written (gitignored)\n');
