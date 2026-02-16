"use client";

import type { Source } from "@/types";

// Loading spinner component
export function LoadingSpinner({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const sizeClasses = {
    sm: "w-4 h-4",
    md: "w-6 h-6",
    lg: "w-8 h-8",
  };
  return (
    <div
      className={`${sizeClasses[size]} border-2 border-neon-border border-t-neon-green rounded-full animate-spin`}
    />
  );
}

// Progress Bar - Full width with vertical columns and pulsing animation
export function ProgressBar({ progress }: { progress: number }) {
  const rows = 3;
  const cols = 32;
  const filledCols = Math.floor((progress / 100) * cols);

  const getSquareState = (col: number) => {
    const isFilled = col < filledCols;
    const isPulsing = col >= filledCols && col < filledCols + 3;
    return { isFilled, isPulsing };
  };

  return (
    <div className="w-full">
      <div className="flex gap-[3px] w-full justify-between">
        {Array.from({ length: cols }).map((_, col) => (
          <div key={col} className="flex flex-col gap-[3px]">
            {Array.from({ length: rows }).map((_, row) => {
              const { isFilled, isPulsing } = getSquareState(col);
              const pulseDelay = isPulsing
                ? `${(col - filledCols) * 150 + row * 100}ms`
                : "0ms";

              return (
                <div
                  key={row}
                  className={`w-2.5 h-2.5 transition-all duration-300 ${
                    isPulsing ? "animate-pulse" : ""
                  }`}
                  style={{
                    backgroundColor: isFilled
                      ? "rgb(0, 229, 153)"
                      : isPulsing
                        ? "rgba(0, 229, 153, 0.4)"
                        : "rgb(46, 49, 51)",
                    animationDelay: pulseDelay,
                    animationDuration: isPulsing ? "1s" : "0s",
                  }}
                />
              );
            })}
          </div>
        ))}
      </div>
      <div className="flex justify-between mt-2">
        <span className="text-xs text-neon-green">{progress}%</span>
        <span className="text-xs text-neon-text-muted">
          {progress < 100 ? "Researching..." : "Complete"}
        </span>
      </div>
    </div>
  );
}

// Citation renderer - makes [1], [2], etc. clickable
export function CitationText({
  text,
  sources,
}: {
  text: string;
  sources: Source[];
}) {
  const parts = text.split(/(\[\d+(?:,\s*\d+)*\]|\[\d+\]\[\d+\])/g);

  return (
    <>
      {parts.map((part, i) => {
        const citationMatch = part.match(/\[(\d+(?:,\s*\d+)*)\]/);
        if (citationMatch) {
          const numbers = part.match(/\d+/g)?.map(Number) || [];
          return (
            <span key={i} className="inline-flex gap-0.5">
              {numbers.map((num, j) => {
                const source = sources[num - 1];
                if (source) {
                  return (
                    <a
                      key={j}
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1 text-xs font-medium bg-neon-green/15 hover:bg-neon-green/25 text-neon-green rounded transition-colors cursor-pointer"
                      title={source.title}
                    >
                      {num}
                    </a>
                  );
                }
                return (
                  <span
                    key={j}
                    className="inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1 text-xs font-medium bg-neon-surface text-neon-text-muted rounded"
                  >
                    {num}
                  </span>
                );
              })}
            </span>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}
