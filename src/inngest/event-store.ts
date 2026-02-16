/**
 * Event Store for polling-based progress updates
 *
 * Persists events to Neon (PostgreSQL) instead of in-memory storage.
 * Clients poll for new events using a cursor-based approach.
 *
 * IMPORTANT: emitProgress is called outside step.run() in Inngest durable endpoints,
 * meaning it re-executes on every replay. All operations must be idempotent.
 */

import { createHash } from "crypto";
import { sql } from "@/lib/db";
import type { ResearchEvent } from "./types";

/**
 * Generate a deterministic key for an event to deduplicate across Inngest replays.
 * Uses a hash of the event's identifying fields (not timestamp, which changes).
 */
function makeEventKey(researchId: string, event: Omit<ResearchEvent, "timestamp">): string {
  const keyParts = [
    researchId,
    event.type,
    event.depth ?? "",
    event.query ?? "",
    event.source?.url ?? "",
    event.learning ?? "",
    event.progress ?? "",
  ].join("|");
  return createHash("md5").update(keyParts).digest("hex").substring(0, 16);
}

/**
 * Create a research session in the database (idempotent)
 */
export async function createSession(
  researchId: string,
  topic: string,
  clarifications: Record<string, string> = {}
) {
  await sql`
    INSERT INTO research_sessions (id, topic, clarifications, status)
    VALUES (${researchId}, ${topic}, ${JSON.stringify(clarifications)}, 'running')
    ON CONFLICT (id) DO NOTHING
  `;
}

/**
 * Emit a progress event for a research session
 * Events are stored in Neon for polling by the client.
 *
 * IMPORTANT: This function is called outside of step.run() in durable endpoints,
 * meaning it re-executes on every replay. It must be error-safe (never throw)
 * to avoid crashing the handler and causing infinite retry loops.
 * We also use a single INSERT with a subquery for the seq to reduce HTTP roundtrips.
 */
export async function emitProgress(
  researchId: string,
  event: Omit<ResearchEvent, "timestamp">
) {
  try {
    const fullEvent = {
      ...event,
      timestamp: new Date().toISOString(),
    };

    const eventKey = makeEventKey(researchId, event);

    // Single atomic INSERT with seq computed inline and idempotency via event_key.
    // ON CONFLICT DO NOTHING prevents duplicate events across Inngest replays.
    await sql`
      INSERT INTO research_events (session_id, seq, event_type, data, event_key)
      VALUES (
        ${researchId},
        (SELECT COALESCE(MAX(seq), -1) + 1 FROM research_events WHERE session_id = ${researchId}),
        ${event.type},
        ${JSON.stringify(fullEvent)},
        ${eventKey}
      )
      ON CONFLICT (session_id, event_key) DO NOTHING
    `;

    // Update session status on completion or error
    if (event.type === "complete") {
      await sql`
        UPDATE research_sessions SET status = 'complete' WHERE id = ${researchId}
      `;
    } else if (event.type === "error") {
      await sql`
        UPDATE research_sessions SET status = 'error' WHERE id = ${researchId}
      `;
    }
  } catch (err) {
    // Never throw from emitProgress -- it runs outside step.run() and
    // an error here would crash the durable endpoint handler on every replay
    console.error(`[emitProgress] Failed to emit ${event.type} for ${researchId}:`, err);
  }
}

/**
 * Get events since a cursor for a research session
 * Returns null if the session doesn't exist
 */
export async function getEventsSinceCursor(researchId: string, cursor: number) {
  // Check if the session exists
  const session = await sql`
    SELECT status FROM research_sessions WHERE id = ${researchId}
  `;

  if (session.length === 0) {
    return null;
  }

  // Get events since cursor
  const events = await sql`
    SELECT data, seq FROM research_events
    WHERE session_id = ${researchId} AND seq >= ${cursor}
    ORDER BY seq ASC
  `;

  // Get the next cursor (max seq + 1)
  const maxSeqResult = await sql`
    SELECT COALESCE(MAX(seq), -1) + 1 as next_cursor
    FROM research_events
    WHERE session_id = ${researchId}
  `;

  return {
    events: events.map((e) => ({ ...e.data, seq: e.seq })),
    cursor: maxSeqResult[0].next_cursor,
    status: session[0].status as "running" | "complete" | "error",
  };
}
