"use client";

import type { ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import type { Source } from "@/types";
import { CitationText } from "./ui";

type ResearchCompleteProps = {
  report: string;
  sources: Source[];
  onReset: () => void;
};

/**
 * Recursively extracts text content from React children.
 * Handles strings, numbers, arrays, and nested elements.
 */
function extractTextFromChildren(children: ReactNode): string {
  if (children === null || children === undefined) {
    return "";
  }
  if (typeof children === "string" || typeof children === "number") {
    return String(children);
  }
  if (Array.isArray(children)) {
    return children.map(extractTextFromChildren).join("");
  }
  if (
    typeof children === "object" &&
    "props" in children &&
    children.props &&
    typeof children.props === "object" &&
    "children" in children.props
  ) {
    return extractTextFromChildren(
      (children.props as { children: ReactNode }).children,
    );
  }
  return "";
}

export function ResearchComplete({
  report,
  sources,
  onReset,
}: ResearchCompleteProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-white">Research Report</h2>
        <button
          onClick={onReset}
          className="text-sm text-neon-text-secondary hover:text-white px-3 py-1 hover:bg-neon-surface transition-colors"
        >
          New Research
        </button>
      </div>

      {/* Report Summary */}
      <div className="bg-neon-green/10 border border-neon-green/30 p-4">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-neon-green text-xl">&#10003;</span>
          <span className="font-medium text-neon-green">Research Complete</span>
        </div>
        <p className="text-sm text-neon-text-secondary">
          Found {sources.length} sources across 3 levels of depth
        </p>
      </div>

      {/* Sources Used - Collapsible */}
      <details className="group">
        <summary className="text-sm font-medium text-neon-text-secondary cursor-pointer hover:text-white flex items-center gap-2 transition-colors">
          <svg
            className="w-4 h-4 transition-transform group-open:rotate-90"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 5l7 7-7 7"
            />
          </svg>
          Sources ({sources.length})
        </summary>
        <div className="space-y-1 mt-3 max-h-48 overflow-auto pl-6">
          {sources.map((source, i) => (
            <div
              key={`${source.url}-${i}`}
              className="flex items-center gap-2 py-1"
            >
              <span className="text-xs font-mono text-neon-text-muted w-6 flex-shrink-0">
                [{i + 1}]
              </span>
              {source.favicon ? (
                <img
                  src={source.favicon}
                  alt=""
                  className="w-4 h-4 rounded flex-shrink-0"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              ) : (
                <div className="w-4 h-4 rounded bg-neon-border flex-shrink-0" />
              )}
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-neon-text-secondary hover:text-neon-green hover:underline text-sm truncate transition-colors"
              >
                {source.title}
              </a>
            </div>
          ))}
        </div>
      </details>

      {/* Report Content with Citation Support */}
      <div className="prose max-w-none">
        <ReactMarkdown
          components={{
            p: ({ children }) => (
              <p>
                <CitationText
                  text={extractTextFromChildren(children)}
                  sources={sources}
                />
              </p>
            ),
            li: ({ children }) => (
              <li>
                <CitationText
                  text={extractTextFromChildren(children)}
                  sources={sources}
                />
              </li>
            ),
          }}
        >
          {report}
        </ReactMarkdown>
      </div>
    </div>
  );
}
