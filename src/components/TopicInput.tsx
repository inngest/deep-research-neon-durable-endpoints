"use client";

import type { PastSession } from "@/types";

type TopicInputProps = {
  topic: string;
  setTopic: (topic: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  pastSessions?: PastSession[];
  onLoadSession?: (session: PastSession) => void;
};

export function TopicInput({
  topic,
  setTopic,
  onSubmit,
  pastSessions,
  onLoadSession,
}: TopicInputProps) {
  return (
    <div className="space-y-6">
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="block text-lg font-bold text-white mb-2">
            What would you like to research?
          </label>
          <textarea
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g., What are the latest advancements in Deep Research algorithms?"
            className="w-full p-4 bg-neon-surface border border-neon-border text-white placeholder-neon-text-muted focus:ring-2 focus:ring-neon-green focus:border-neon-green resize-none h-32"
            required
          />
        </div>
        <button
          type="submit"
          className="w-full bg-neon-green hover:bg-neon-green-hover text-neon-bg py-3 font-medium transition-colors shadow-neon-glow"
        >
          Start Research
        </button>
      </form>

      {pastSessions && pastSessions.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-neon-text-muted uppercase tracking-wide mb-3">
            Past Research Sessions
          </h3>
          <div className="space-y-2 max-h-64 overflow-auto">
            {pastSessions.map((session) => (
              <button
                key={session.id}
                onClick={() => onLoadSession?.(session)}
                disabled={session.status !== "complete"}
                className={`w-full text-left p-3 border transition-colors ${
                  session.status === "complete"
                    ? "bg-neon-surface border-neon-border hover:border-neon-border-hover cursor-pointer"
                    : "bg-neon-surface border-neon-border opacity-60 cursor-default"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium text-white truncate flex-1 mr-2">
                    {session.topic}
                  </span>
                  <span
                    className={`text-xs px-2 py-0.5 flex-shrink-0 ${
                      session.status === "complete"
                        ? "bg-green-900/30 text-neon-green"
                        : session.status === "running"
                          ? "bg-yellow-900/30 text-yellow-400"
                          : "bg-red-900/30 text-red-400"
                    }`}
                  >
                    {session.status}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs text-neon-text-muted">
                  <span>
                    {new Date(session.created_at).toLocaleDateString()}
                  </span>
                  <span>{session.sources_count} sources</span>
                  <span>{session.learnings_count} learnings</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
