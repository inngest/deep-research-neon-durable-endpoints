"use client";

import { useRef, useEffect } from "react";
import type { LogEntry, DurabilityMetrics, ResearchState } from "@/types";

type ExecutionLogProps = {
  logs: LogEntry[];
  durabilityMetrics: DurabilityMetrics;
  researchState: ResearchState;
};

export function ExecutionLog({
  logs,
  durabilityMetrics,
  researchState,
}: ExecutionLogProps) {
  const logsEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll logs
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  return (
    <div className="flex-1 bg-neon-surface flex flex-col">
      <div className="px-3 py-1.5 border-b border-neon-border flex items-center justify-between">
        <span className="text-sm font-medium text-neon-text-secondary flex items-center gap-2">
          <span
            className={`w-2 h-2 rounded-full ${
              researchState === "researching"
                ? "bg-neon-green animate-pulse"
                : "bg-gray-600"
            }`}
          ></span>
          Execution Log
        </span>
        <div className="flex items-center gap-3">
          {durabilityMetrics.totalRetries > 0 && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-orange-900/30 text-orange-400">
              {durabilityMetrics.totalRetries} retries
            </span>
          )}
          {durabilityMetrics.totalRecoveries > 0 && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-900/30 text-emerald-400">
              {durabilityMetrics.totalRecoveries} recovered
            </span>
          )}
          {logs.length > 0 && (
            <span className="text-xs text-neon-text-muted">{logs.length} events</span>
          )}
        </div>
      </div>
      <div className="flex-1 overflow-auto p-3 font-mono text-xs bg-neon-bg">
        {logs.length === 0 ? (
          <div className="text-neon-text-muted p-2">
            Waiting for research request...
          </div>
        ) : (
          <>
            {logs.map((log, i) => (
              <div
                key={i}
                className={`py-0.5 ${
                  log.type === "error"
                    ? "text-red-400"
                    : log.type === "complete"
                      ? "text-neon-green"
                      : log.type === "source"
                        ? "text-blue-400"
                        : log.type === "learning"
                          ? "text-purple-400"
                          : log.type === "search"
                            ? "text-amber-400"
                            : log.type === "retry"
                              ? "text-orange-400"
                              : log.type === "recovered"
                                ? "text-emerald-400 font-medium"
                                : log.type === "reasoning"
                                  ? "text-cyan-400 italic"
                                  : log.type === "synthesis"
                                    ? "text-indigo-400 font-medium"
                                    : log.type === "follow-up"
                                      ? "text-teal-400"
                                      : log.type === "prior-knowledge"
                                        ? "text-violet-400 font-medium"
                                        : "text-gray-400"
                }`}
              >
                <span className="text-neon-text-muted">[{log.timestamp}]</span>{" "}
                {log.message}
                {log.duration && (
                  <span className="text-neon-text-muted ml-1">
                    ({(log.duration / 1000).toFixed(1)}s)
                  </span>
                )}
              </div>
            ))}
            <div ref={logsEndRef} />
          </>
        )}
      </div>
    </div>
  );
}
