"use client";

import type { Source } from "@/types";
import { LoadingSpinner, ProgressBar } from "./ui";

type ResearchProgressProps = {
  progress: number;
  reasoning: string;
  reasoningHistory: string[];
  isHistoryExpanded: boolean;
  setIsHistoryExpanded: (expanded: boolean) => void;
  sources: Source[];
  hasPriorKnowledge?: boolean;
  priorKnowledgeCount?: number;
};

export function ResearchProgress({
  progress,
  reasoning,
  reasoningHistory,
  isHistoryExpanded,
  setIsHistoryExpanded,
  sources,
  hasPriorKnowledge,
  priorKnowledgeCount,
}: ResearchProgressProps) {
  return (
    <div className="space-y-5">
      {/* Header with sources counter */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-neon-green flex items-center justify-center animate-neon-pulse">
            <span className="text-neon-bg font-bold text-sm">2</span>
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">
              Research in Progress
            </h2>
            <p className="text-xs text-neon-text-muted">
              Searching and analyzing sources
            </p>
          </div>
        </div>
        {/* Sources Counter Badge */}
        <div className="flex items-center gap-2 bg-neon-surface text-neon-green px-3 py-1.5 border border-neon-border">
          <svg
            className="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <span className="font-semibold text-sm">
            {sources.length} Sources
          </span>
        </div>
      </div>

      {/* Prior Knowledge Indicator */}
      {(priorKnowledgeCount || 0) > 0 && (
        <div className="bg-neon-green/5 border border-neon-green/20 p-3 flex items-center gap-2">
          <svg
            className="w-4 h-4 text-neon-green flex-shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
            />
          </svg>
          <span className="text-sm text-neon-green font-medium">
            Building on {priorKnowledgeCount} insights from previous research
          </span>
        </div>
      )}

      {/* Progress Bar */}
      <ProgressBar progress={progress} />

      {/* Current Activity with Expandable History */}
      {reasoning && (
        <div className="bg-neon-surface p-4 border-l-4 border-neon-green">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <LoadingSpinner size="sm" />
              <span className="text-xs font-medium text-neon-text-muted uppercase tracking-wide">
                Current Activity
              </span>
            </div>
            {reasoningHistory.length > 1 && (
              <button
                onClick={() => setIsHistoryExpanded(!isHistoryExpanded)}
                className="text-xs text-neon-text-muted hover:text-white flex items-center gap-1 transition-colors"
              >
                <svg
                  className={`w-3 h-3 transition-transform ${
                    isHistoryExpanded ? "rotate-180" : ""
                  }`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
                {isHistoryExpanded
                  ? "Hide history"
                  : `${reasoningHistory.length - 1} previous`}
              </button>
            )}
          </div>

          {/* Expandable History */}
          {isHistoryExpanded && reasoningHistory.length > 1 && (
            <div className="mb-3 max-h-32 overflow-auto border-b border-neon-border pb-3 space-y-1.5">
              {reasoningHistory.slice(0, -1).map((item, i) => (
                <p
                  key={i}
                  className="text-xs text-neon-text-muted pl-2 border-l border-neon-border"
                >
                  {item}
                </p>
              ))}
            </div>
          )}

          {/* Current reasoning (always visible) */}
          <p className="text-sm text-white font-medium">{reasoning}</p>
        </div>
      )}

      {/* Sources Found */}
      {sources.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-neon-text-secondary mb-3">
            Sources Found
          </h3>
          <div className="space-y-2 max-h-48 overflow-auto">
            {sources.map((source, i) => (
              <div
                key={`${source.url}-${i}`}
                className="p-3 bg-neon-surface border border-neon-border animate-fade-in hover:border-neon-border-hover transition-colors flex items-start gap-3"
                style={{
                  animationDelay: `${Math.min(i * 30, 300)}ms`,
                }}
              >
                {source.favicon ? (
                  <img
                    src={source.favicon}
                    alt=""
                    className="w-5 h-5 rounded flex-shrink-0 mt-0.5"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  <div className="w-5 h-5 rounded bg-neon-border flex-shrink-0 mt-0.5" />
                )}
                <div className="min-w-0 flex-1">
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white hover:text-neon-green font-medium text-sm block truncate transition-colors"
                  >
                    {source.title}
                  </a>
                  <p className="text-xs text-neon-text-muted truncate mt-0.5">
                    {new URL(source.url).hostname}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Upcoming step preview */}
      <div className="pt-4 border-t border-neon-border">
        <div className="flex items-center gap-3 opacity-50">
          <div className="w-8 h-8 bg-neon-border flex items-center justify-center">
            <span className="text-neon-text-muted font-bold text-sm">3</span>
          </div>
          <span className="text-sm text-neon-text-muted">Generate Report</span>
        </div>
      </div>
    </div>
  );
}
