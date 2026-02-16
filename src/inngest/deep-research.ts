/**
 * Deep Research Algorithm
 *
 * Implements recursive, parallel research exploration using Inngest's
 * durable step functions. Each search and learning extraction is wrapped
 * in step.run() for automatic retries and memoization.
 */

import { step } from "inngest";
import type {
  Source,
  AccumulatedResearch,
  QueryInput,
  QueryWithReasoning,
} from "./types";
import { emitProgress } from "./event-store";
import { hashQuery, calculateProgress } from "./utils";
import { searchExa } from "./search";
import { extractLearnings } from "./llm";
import { sql } from "@/lib/db";
import { generateEmbeddings } from "@/lib/embeddings";

/**
 * Recursive deep research function with parallel execution
 *
 * At each depth level:
 * 1. Searches all queries in parallel using Promise.all
 * 2. Extracts learnings from results in parallel
 * 3. Collects follow-up queries and recurses to next depth
 *
 * Each step.run() is individually durable - Inngest automatically retries
 * on failure and memoizes results for replay.
 */
export async function deepResearch(
  researchId: string,
  topic: string,
  queries: QueryInput[],
  depth: number,
  maxDepth: number,
  breadth: number,
  accumulated: AccumulatedResearch,
  existingUrls: Set<string>,
): Promise<AccumulatedResearch> {
  console.log(`[DR ${researchId}] deepResearch ENTER depth=${depth} maxDepth=${maxDepth} queries=${queries.length} breadth=${breadth}`);

  // Base case: no more depth or queries
  if (depth === 0 || queries.length === 0) {
    console.log(`[DR ${researchId}] deepResearch BASE CASE depth=${depth} queries=${queries.length}`);
    return accumulated;
  }

  const baseProgress = calculateProgress(depth, maxDepth, 0, queries.length);
  console.log(`[DR ${researchId}] baseProgress=${baseProgress} for depth=${depth}`);

  // Emit search start for all queries with reasoning
  for (const queryInput of queries) {
    const query =
      typeof queryInput === "string" ? queryInput : queryInput.query;
    const queryReasoning =
      typeof queryInput === "string" ? undefined : queryInput.reasoning;
    const queryAngle =
      typeof queryInput === "string" ? undefined : queryInput.angle;

    await emitProgress(researchId, {
      type: "search-start",
      depth,
      query,
      progress: baseProgress,
      reasoning: queryReasoning
        ? `Exploring "${queryAngle}": ${query}`
        : `Searching: "${query}" (Depth ${maxDepth - depth + 1}/${maxDepth})`,
      queryReasoning,
      queryAngle,
    });
  }

  // ─────────────────────────────────────────────────────────────
  // Step 1: Search all queries in parallel
  // Each step.run() returns data; processing happens outside for
  // proper memoization (side effects don't replay)
  // ─────────────────────────────────────────────────────────────
  console.log(`[DR ${researchId}] >> search steps (depth=${depth}, ${queries.length} queries)`);
  const searchResults = await Promise.all(
    queries.map((queryInput) => {
      const query =
        typeof queryInput === "string" ? queryInput : queryInput.query;
      const stepHash = hashQuery(query);

      return step.run(`search-d${depth}-${stepHash}`, async () => {
        console.log(`[DR ${researchId}]    search-d${depth}-${stepHash} EXECUTING (not memoized)`);
        const results = await searchExa(query);
        return { query, results };
      });
    }),
  );
  console.log(`[DR ${researchId}] << search steps done (depth=${depth})`);

  console.log(`[DR ${researchId}] existingUrls size=${existingUrls.size}`);

  // Process search results outside steps (runs on every replay)
  const queryResults: Array<{ query: string; newResults: Source[] }> = [];

  console.log(`[DR ${researchId}] processing search results between steps (depth=${depth})...`);
  for (const { query, results } of searchResults) {
    // Filter out duplicate URLs
    const newResults = results.filter((r) => !existingUrls.has(r.url));
    newResults.forEach((r) => existingUrls.add(r.url));

    // Emit sources found
    for (const source of newResults) {
      await emitProgress(researchId, {
        type: "source-found",
        depth,
        source: {
          title: source.title,
          url: source.url,
          favicon: source.favicon,
        },
        progress: baseProgress,
        reasoning: `Found: ${source.title}`,
      });
      accumulated.sources.push(source);
    }

    await emitProgress(researchId, {
      type: "search-complete",
      depth,
      query,
      progress: baseProgress,
      reasoning: `Found ${newResults.length} new sources for "${query}"`,
    });

    accumulated.queries.push(query);
    queryResults.push({ query, newResults });
  }
  console.log(`[DR ${researchId}] done processing search results. ${queryResults.length} query results, ${accumulated.sources.length} total sources`);

  // Persist sources with embeddings
  const allNewSources = queryResults.flatMap((qr) => qr.newResults);
  console.log(`[DR ${researchId}] >> persist-sources (depth=${depth}, ${allNewSources.length} sources)`);
  if (allNewSources.length > 0) {
    const stepHash = hashQuery(
      queries.map((q) => (typeof q === "string" ? q : q.query)).join(","),
    );
    await step.run(`persist-sources-d${depth}-${stepHash}`, async () => {
      console.log(`[DR ${researchId}]    persist-sources-d${depth}-${stepHash} EXECUTING (not memoized)`);
      const texts = allNewSources.map(
        (s) => `${s.title}\n${s.content.substring(0, 500)}`,
      );
      const embeddings = await generateEmbeddings(texts);

      for (let i = 0; i < allNewSources.length; i++) {
        const source = allNewSources[i];
        // ON CONFLICT for idempotency: if the step retries after a partial failure,
        // already-inserted sources are skipped instead of duplicated
        await sql`
          INSERT INTO sources (session_id, title, url, content, published_date, favicon, embedding)
          VALUES (
            ${researchId},
            ${source.title},
            ${source.url},
            ${source.content},
            ${source.publishedDate || null},
            ${source.favicon || null},
            ${JSON.stringify(embeddings[i])}::vector
          )
          ON CONFLICT (session_id, url) DO NOTHING
        `;
      }
      console.log(`[DR ${researchId}]    persist-sources-d${depth} done, ${allNewSources.length} sources persisted`);
    });
  }
  console.log(`[DR ${researchId}] << persist-sources done (depth=${depth})`);

  // ─────────────────────────────────────────────────────────────
  // Step 2: Extract learnings from all results in parallel
  // ─────────────────────────────────────────────────────────────
  console.log(`[DR ${researchId}] >> learn steps (depth=${depth}, ${queryResults.length} queries)`);
  const learningsResults = await Promise.all(
    queryResults.map(({ query, newResults }) => {
      const stepHash = hashQuery(query);

      return step.run(`learn-d${depth}-${stepHash}`, async () => {
        console.log(`[DR ${researchId}]    learn-d${depth}-${stepHash} EXECUTING (not memoized), ${newResults.length} sources`);
        const learnings = await extractLearnings(
          topic,
          query,
          newResults,
          accumulated.learnings,
        );
        console.log(`[DR ${researchId}]    learn-d${depth}-${stepHash} done, ${learnings.learnings.length} learnings, ${learnings.followUps.length} follow-ups`);
        return { query, learnings };
      });
    }),
  );
  console.log(`[DR ${researchId}] << learn steps done (depth=${depth})`);

  // Process learnings outside steps (runs on every replay)
  const allFollowUps: QueryInput[] = [];
  const allLearnings: Array<{
    insight: string;
    sourceRationale: string;
    connection?: string;
  }> = [];

  for (const { learnings } of learningsResults) {
    // Emit learnings with rich reasoning
    for (const learning of learnings.learnings) {
      await emitProgress(researchId, {
        type: "learning-extracted",
        depth,
        learning: learning.insight,
        progress: baseProgress,
        reasoning: `Insight: ${learning.insight.substring(0, 100)}...`,
        sourceRationale: learning.sourceRationale,
        learningConnection: learning.connection,
      });
      accumulated.learnings.push(learning.insight);
      allLearnings.push(learning);
    }

    // Emit synthesis note if present
    if (learnings.synthesisNote) {
      await emitProgress(researchId, {
        type: "synthesis",
        depth,
        progress: baseProgress,
        synthesisNote: learnings.synthesisNote,
        reasoning: `Synthesis: ${learnings.synthesisNote}`,
      });
    }

    // Collect follow-up queries with reasoning
    for (const followUp of learnings.followUps) {
      await emitProgress(researchId, {
        type: "follow-up-reasoning",
        depth,
        query: followUp.query,
        progress: baseProgress,
        followUpReasoning: followUp.reasoning,
        reasoning: `Next: ${followUp.query} — ${followUp.reasoning}`,
      });
      allFollowUps.push({
        query: followUp.query,
        reasoning: followUp.reasoning,
        angle: "Follow-up exploration",
      } as QueryWithReasoning);
    }
  }

  // Persist learnings with embeddings
  console.log(`[DR ${researchId}] >> persist-learnings (depth=${depth}, ${allLearnings.length} learnings)`);
  if (allLearnings.length > 0) {
    const stepHash = hashQuery(
      queries.map((q) => (typeof q === "string" ? q : q.query)).join(","),
    );
    await step.run(`persist-learnings-d${depth}-${stepHash}`, async () => {
      console.log(`[DR ${researchId}]    persist-learnings-d${depth}-${stepHash} EXECUTING (not memoized)`);
      const texts = allLearnings.map((l) => l.insight);
      const embeddings = await generateEmbeddings(texts);

      for (let i = 0; i < allLearnings.length; i++) {
        const learning = allLearnings[i];
        // ON CONFLICT for idempotency: if the step retries after a partial failure,
        // already-inserted learnings are skipped instead of duplicated
        await sql`
          INSERT INTO learnings (session_id, insight, source_rationale, connection, embedding)
          VALUES (
            ${researchId},
            ${learning.insight},
            ${learning.sourceRationale},
            ${learning.connection || null},
            ${JSON.stringify(embeddings[i])}::vector
          )
          ON CONFLICT (session_id, insight) DO NOTHING
        `;
      }
      console.log(`[DR ${researchId}]    persist-learnings-d${depth} done`);
    });
  }
  console.log(`[DR ${researchId}] << persist-learnings done (depth=${depth})`);

  await emitProgress(researchId, {
    type: "depth-complete",
    depth,
    progress: calculateProgress(depth - 1, maxDepth, 0, 1),
    reasoning: `Completed depth ${maxDepth - depth + 1}/${maxDepth}`,
  });

  // ─────────────────────────────────────────────────────────────
  // Step 3: Recurse with follow-up queries
  // ─────────────────────────────────────────────────────────────
  if (allFollowUps.length > 0 && depth > 1) {
    const nextBreadth = Math.ceil(breadth / 2);
    // Limit follow-ups to prevent explosion
    const limitedFollowUps = allFollowUps.slice(
      0,
      nextBreadth * queries.length,
    );

    console.log(`[DR ${researchId}] >> RECURSE depth=${depth - 1}, ${limitedFollowUps.length} follow-ups, nextBreadth=${nextBreadth}`);
    await deepResearch(
      researchId,
      topic,
      limitedFollowUps,
      depth - 1,
      maxDepth,
      nextBreadth,
      accumulated,
      existingUrls,
    );
  } else {
    console.log(`[DR ${researchId}] NO RECURSE: followUps=${allFollowUps.length} depth=${depth}`);
  }

  console.log(`[DR ${researchId}] deepResearch EXIT depth=${depth}, accumulated: ${accumulated.sources.length} sources, ${accumulated.learnings.length} learnings`);
  return accumulated;
}
