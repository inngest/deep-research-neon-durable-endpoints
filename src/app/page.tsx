"use client";

import { useResearch } from "@/hooks/useResearch";
import {
  TopicInput,
  ClarificationForm,
  ResearchProgress,
  ResearchComplete,
  LoadingSpinner,
} from "@/components";

export default function Home() {
  const {
    researchState,
    topic,
    setTopic,
    questions,
    answers,
    setAnswers,
    currentResearchId,
    progress,
    reasoning,
    reasoningHistory,
    isHistoryExpanded,
    setIsHistoryExpanded,
    sources,
    report,
    error,
    handleTopicSubmit,
    handleStartResearch,
    resetState,
    pastSessions,
    loadPastSession,
    hasPriorKnowledge,
    priorKnowledgeCount,
  } = useResearch();

  return (
    <div className="min-h-screen bg-neon-bg">
      {/* Header */}
      <header className="bg-neon-surface border-b border-neon-border p-2 pt-4">
        <div className="max-w-3xl mx-auto px-4 py-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 bg-neon-green rounded-lg flex items-center justify-center">
                <svg
                  className="w-4 h-4 text-neon-bg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </div>
              <div>
                <h1 className="text-base font-bold text-white leading-tight">
                  Deep Research
                </h1>
                <p className="text-neon-text-muted text-[10px] leading-tight">
                  Powered by Neon and Inngest
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {currentResearchId && (
                <div className="bg-neon-surface rounded-lg px-3 py-1.5 border border-neon-border">
                  <span className="text-neon-text-muted text-xs">ID: </span>
                  <span className="font-mono text-sm font-medium text-neon-text-secondary">
                    {currentResearchId}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main content - centered */}
      <main className="max-w-3xl mx-auto px-4 py-8">
        {/* Topic Input (shown when idle) */}
        {researchState === "idle" && (
          <TopicInput
            topic={topic}
            setTopic={setTopic}
            onSubmit={handleTopicSubmit}
            pastSessions={pastSessions}
            onLoadSession={loadPastSession}
          />
        )}

        {/* Loading Clarifications */}
        {researchState === "loading-clarifications" && (
          <div className="space-y-6">
            <div className="bg-neon-surface p-4 border border-neon-border">
              <p className="text-sm text-neon-text-secondary">
                <span className="font-medium text-white">Topic:</span> {topic}
              </p>
            </div>
            <div className="flex flex-col items-center justify-center py-12 space-y-4">
              <LoadingSpinner size="lg" />
              <p className="text-neon-text-secondary font-medium">
                Analyzing your research topic...
              </p>
              <p className="text-sm text-neon-text-muted">
                Generating clarification questions
              </p>
            </div>
          </div>
        )}

        {/* Clarification Questions */}
        {researchState === "clarifying" && questions.length > 0 && (
          <ClarificationForm
            topic={topic}
            questions={questions}
            answers={answers}
            setAnswers={setAnswers}
            onStartResearch={handleStartResearch}
            onReset={resetState}
          />
        )}

        {/* Research in Progress */}
        {researchState === "researching" && (
          <ResearchProgress
            progress={progress}
            reasoning={reasoning}
            reasoningHistory={reasoningHistory}
            isHistoryExpanded={isHistoryExpanded}
            setIsHistoryExpanded={setIsHistoryExpanded}
            sources={sources}
            hasPriorKnowledge={hasPriorKnowledge}
            priorKnowledgeCount={priorKnowledgeCount}
          />
        )}

        {/* Research Complete */}
        {researchState === "complete" && report && (
          <ResearchComplete
            report={report}
            sources={sources}
            onReset={resetState}
          />
        )}

        {/* Error State */}
        {researchState === "error" && error && (
          <div className="space-y-4">
            <div className="bg-red-950/50 border border-red-900/50 p-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-red-400 text-xl">&#10007;</span>
                <span className="font-medium text-red-300">
                  Research Failed
                </span>
              </div>
              <p className="text-sm text-red-400/80 font-mono">{error}</p>
            </div>
            <button
              onClick={resetState}
              className="w-full bg-neon-green hover:bg-neon-green-hover text-neon-bg py-3 font-medium transition-colors"
            >
              Try Again
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
