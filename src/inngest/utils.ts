/**
 * Utility functions for the Deep Research API
 */

import { createHash } from "crypto";

/**
 * Generate a short hash for step IDs
 * Used to create unique, deterministic step names for Inngest
 */
export function hashQuery(query: string): string {
  return createHash("md5").update(query).digest("hex").substring(0, 8);
}

/**
 * Calculate progress percentage based on depth and breadth
 */
export function calculateProgress(
  currentDepth: number,
  maxDepth: number,
  currentQuery: number,
  totalQueries: number,
): number {
  const depthProgress = ((maxDepth - currentDepth) / maxDepth) * 100;
  const queryProgress = (currentQuery / totalQueries) * (100 / maxDepth);
  return Math.min(Math.round(depthProgress + queryProgress), 95);
}
