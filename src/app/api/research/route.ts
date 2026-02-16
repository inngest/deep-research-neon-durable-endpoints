/**
 * GET /api/research?researchId=...&topic=...&clarifications=...&depth=...&breadth=...
 *
 * The main durable endpoint that executes the deep research workflow.
 *
 * Query Parameters:
 * - researchId: Unique ID for this research session (required)
 * - topic: The research topic (required)
 * - clarifications: JSON-encoded object of user answers (optional)
 * - depth: Number of recursive depth levels (default: 3)
 * - breadth: Number of queries per level (default: 3)
 */

import { step } from "inngest";
import { inngest } from "@/inngest/client";
import { NextRequest } from "next/server";
import type { AccumulatedResearch } from "@/inngest/types";
import { createSession, emitProgress } from "@/inngest/event-store";
import { generateSearchQueries, generateReport } from "@/inngest/llm";
import { deepResearch } from "@/inngest/deep-research";
import { sql } from "@/lib/db";
import { generateEmbedding } from "@/lib/embeddings";

export const GET = inngest.endpoint(async (req: NextRequest) => {
  const url = new URL(req.url);
  const researchId = url.searchParams.get("researchId");
  const topic = url.searchParams.get("topic");
  const clarificationsParam = url.searchParams.get("clarifications");
  const depth = parseInt(url.searchParams.get("depth") || "3", 10);
  const breadth = parseInt(url.searchParams.get("breadth") || "3", 10);

  // Parse clarifications from JSON string
  let clarifications: Record<string, string> = {};
  if (clarificationsParam) {
    try {
      clarifications = JSON.parse(clarificationsParam);
    } catch {
      console.error("!!!!!!!!!! MISSING CLARIFICATION PARAMS");
      // Ignore parse errors, use empty object
    }
  }

  if (!topic || !researchId) {
    console.error("!!!!!!!!!! MISSING TOPIC AND RESEARCH PARAMS");
    return new Response(
      JSON.stringify({ error: "topic and researchId are required" }),
      {
        status: 400,
        headers: { "Content-Type": "application/json" },
      },
    );
  }

  console.log(
    `[Research ${researchId}] === HANDLER INVOKED === topic="${topic}"`,
  );

  // ─────────────────────────────────────────────────────────
  // Step 0: Create session in Neon
  // ─────────────────────────────────────────────────────────
  console.log(`[Research ${researchId}] >> step: create-session`);
  await step.run("create-session", async () => {
    console.log(
      `[Research ${researchId}]    create-session EXECUTING (not memoized)`,
    );
    await createSession(researchId, topic, clarifications);
  });
  console.log(`[Research ${researchId}] << step: create-session done`);

  // Initialize accumulated research state
  const accumulated: AccumulatedResearch = {
    topic,
    sources: [],
    learnings: [],
    queries: [],
  };
  const existingUrls = new Set<string>();

  // ─────────────────────────────────────────────────────────
  // Step 1: Recall prior research (semantic memory)
  // ─────────────────────────────────────────────────────────
  console.log(`[Research ${researchId}] >> step: recall-prior-research`);
  const priorKnowledge = await step.run("recall-prior-research", async () => {
    console.log(
      `[Research ${researchId}]    recall-prior-research EXECUTING (not memoized)`,
    );
    const topicEmbedding = await generateEmbedding(topic);

    const relatedLearnings = await sql`
      SELECT l.insight, s.topic as from_topic
      FROM learnings l
      JOIN research_sessions s ON l.session_id = s.id
      WHERE s.id != ${researchId}
      ORDER BY l.embedding <=> ${JSON.stringify(topicEmbedding)}::vector
      LIMIT 10
    `;

    const relatedSources = await sql`
      SELECT src.title, src.url, sess.topic as from_topic
      FROM sources src
      JOIN research_sessions sess ON src.session_id = sess.id
      WHERE sess.id != ${researchId}
      ORDER BY src.embedding <=> ${JSON.stringify(topicEmbedding)}::vector
      LIMIT 5
    `;

    return {
      relatedLearnings: relatedLearnings as unknown as Array<{
        insight: string;
        from_topic: string;
      }>,
      relatedSources: relatedSources as unknown as Array<{
        title: string;
        url: string;
        from_topic: string;
      }>,
    };
  });

  // Emit prior knowledge event if any was found
  if (
    priorKnowledge.relatedLearnings.length > 0 ||
    priorKnowledge.relatedSources.length > 0
  ) {
    await emitProgress(researchId, {
      type: "prior-knowledge",
      progress: 3,
      reasoning: `Found ${priorKnowledge.relatedLearnings.length} relevant insights and ${priorKnowledge.relatedSources.length} related sources from previous research`,
      result: {
        learningsCount: priorKnowledge.relatedLearnings.length,
        sourcesCount: priorKnowledge.relatedSources.length,
        topics: [
          ...new Set([
            ...priorKnowledge.relatedLearnings.map((l) => l.from_topic),
            ...priorKnowledge.relatedSources.map((s) => s.from_topic),
          ]),
        ],
      },
    });
  }

  // ─────────────────────────────────────────────────────────
  // Step 2: Generate initial search queries
  // ─────────────────────────────────────────────────────────
  await emitProgress(researchId, {
    type: "clarify-complete",
    progress: 5,
    reasoning:
      "Generating search queries based on your topic and clarifications...",
  });

  console.log(`[Research ${researchId}] >> step: generate-queries`);
  const initialQueries = await step.run("generate-queries", async () => {
    console.log(
      `[Research ${researchId}]    generate-queries EXECUTING (not memoized)`,
    );
    return await generateSearchQueries(
      topic,
      clarifications,
      breadth,
      priorKnowledge,
    );
  });
  console.log(
    `[Research ${researchId}] << step: generate-queries done, ${initialQueries.length} queries`,
  );

  console.log(
    `[Research ${researchId}] Generated ${initialQueries.length} initial queries`,
  );

  // Emit queries with their reasoning
  await emitProgress(researchId, {
    type: "queries-generated",
    progress: 8,
    reasoning: `Generated ${initialQueries.length} research angles to explore`,
  });

  for (const q of initialQueries) {
    await emitProgress(researchId, {
      type: "search-start",
      query: q.query,
      queryReasoning: q.reasoning,
      queryAngle: q.angle,
      progress: 10,
      reasoning: `Planning: "${q.angle}" — ${q.reasoning}`,
    });
  }

  // ─────────────────────────────────────────────────────────
  // Step 3: Execute recursive deep research
  // ─────────────────────────────────────────────────────────
  console.log(`[Research ${researchId}] >> entering deepResearch`);
  await deepResearch(
    researchId,
    topic,
    initialQueries,
    depth,
    depth,
    breadth,
    accumulated,
    existingUrls,
  );

  // ─────────────────────────────────────────────────────────
  // Step 4: Generate final report
  // ─────────────────────────────────────────────────────────
  await emitProgress(researchId, {
    type: "report-generating",
    progress: 95,
    reasoning: "Synthesizing findings into a comprehensive report...",
  });

  const report = await step.run("generate-report", async () => {
    return await generateReport(topic, accumulated);
  });

  console.log(
    `[Research ${researchId}] Research complete. ${accumulated.sources.length} sources, ${accumulated.learnings.length} learnings`,
  );

  // Update session with report and completion (outside step.run, so wrap in try-catch)
  try {
    await sql`UPDATE research_sessions
              SET status = 'complete', report = ${report},
                  sources_count = ${accumulated.sources.length},
                  learnings_count = ${accumulated.learnings.length},
                  completed_at = now()
              WHERE id = ${researchId}`;
  } catch (err) {
    console.error(`[Research ${researchId}] Failed to update session:`, err);
  }

  // Emit completion
  await emitProgress(researchId, {
    type: "complete",
    progress: 100,
    reasoning: "Research complete!",
    result: {
      report,
      sourcesCount: accumulated.sources.length,
      learningsCount: accumulated.learnings.length,
    },
  });

  return new Response(
    JSON.stringify({
      success: true,
      researchId,
      topic,
      report,
      sources: accumulated.sources,
      learnings: accumulated.learnings,
      queries: accumulated.queries,
    }),
    {
      status: 200,
      headers: { "Content-Type": "application/json" },
    },
  );
});
