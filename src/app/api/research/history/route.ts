/**
 * GET /api/research/history
 *
 * Returns past research sessions from the database, including their sources.
 */

import { sql } from "@/lib/db";

export async function GET() {
  const sessions = await sql`
    SELECT id, topic, status, sources_count, learnings_count, report, created_at, completed_at
    FROM research_sessions
    ORDER BY created_at DESC
    LIMIT 50
  `;

  const sessionIds = sessions.map((s) => s.id as string);

  const sources = await sql`
    SELECT session_id, title, url, favicon
    FROM sources
    WHERE session_id = ANY(${sessionIds})
    ORDER BY id ASC
  `;

  // Group sources by session_id
  const sourcesBySession: Record<string, { title: string; url: string; favicon?: string }[]> = {};
  for (const source of sources) {
    const sid = source.session_id as string;
    if (!sourcesBySession[sid]) sourcesBySession[sid] = [];
    sourcesBySession[sid].push({
      title: source.title as string,
      url: source.url as string,
      favicon: (source.favicon as string) || undefined,
    });
  }

  // Attach sources to each session
  const sessionsWithSources = sessions.map((s) => ({
    ...s,
    sources: sourcesBySession[s.id as string] || [],
  }));

  return new Response(JSON.stringify({ sessions: sessionsWithSources }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}
