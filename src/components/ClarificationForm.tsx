"use client";

import type { ClarificationQuestion } from "@/types";

type ClarificationFormProps = {
  topic: string;
  questions: ClarificationQuestion[];
  answers: Record<string, string>;
  setAnswers: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  onStartResearch: () => void;
  onReset: () => void;
};

export function ClarificationForm({
  topic,
  questions,
  answers,
  setAnswers,
  onStartResearch,
  onReset,
}: ClarificationFormProps) {
  return (
    <div className="space-y-5">
      {/* Research Plan Header */}
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 bg-neon-green flex items-center justify-center">
          <span className="text-neon-bg font-bold text-sm">1</span>
        </div>
        <div>
          <h2 className="text-lg font-bold text-white">Research Plan</h2>
          <p className="text-xs text-neon-text-muted">
            Answer these questions to refine your research
          </p>
        </div>
      </div>

      {/* Topic Card */}
      <div className="bg-neon-surface border border-neon-border p-3">
        <p className="text-sm text-neon-text-secondary">
          <span className="font-semibold text-white">Topic:</span> {topic}
        </p>
      </div>

      {/* Questions as numbered list */}
      <div className="space-y-4 pl-2">
        {questions.map((q, index) => {
          const currentAnswer = answers[q.id] || "";
          const selectedOptions = currentAnswer
            .split(",")
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean);

          const handleOptionClick = (option: string) => {
            const optionLower = option.toLowerCase();
            const isSelected = selectedOptions.includes(optionLower);

            if (isSelected) {
              const newOptions = selectedOptions.filter((s) => s !== optionLower);
              setAnswers((prev) => ({
                ...prev,
                [q.id]: newOptions.join(", "),
              }));
            } else {
              const newAnswer = currentAnswer
                ? `${currentAnswer}, ${option}`
                : option;
              setAnswers((prev) => ({
                ...prev,
                [q.id]: newAnswer,
              }));
            }
          };

          return (
            <div key={q.id} className="flex gap-3">
              <div className="flex-shrink-0 w-6 h-6 bg-neon-border rounded-full flex items-center justify-center mt-1">
                <span className="text-xs font-medium text-neon-text-secondary">
                  {index + 1}
                </span>
              </div>
              <div className="flex-1 space-y-2">
                <label className="block text-sm font-medium text-neon-text-secondary">
                  {q.question}
                </label>
                {/* Clickable options */}
                {q.options && q.options.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {q.options.map((option) => {
                      const isSelected = selectedOptions.includes(
                        option.toLowerCase()
                      );
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => handleOptionClick(option)}
                          className={`px-3 py-1.5 text-xs border transition-all ${
                            isSelected
                              ? "bg-neon-green text-neon-bg border-neon-green"
                              : "bg-neon-surface text-neon-text-secondary border-neon-border hover:border-neon-border-hover hover:bg-neon-surface-hover"
                          }`}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                )}
                <input
                  type="text"
                  value={answers[q.id] || ""}
                  onChange={(e) =>
                    setAnswers((prev) => ({
                      ...prev,
                      [q.id]: e.target.value,
                    }))
                  }
                  className="w-full p-3 bg-neon-surface border border-neon-border text-white placeholder-neon-text-muted focus:ring-2 focus:ring-neon-green focus:border-neon-green text-sm"
                  placeholder="Click options above or type your answer..."
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Upcoming steps preview */}
      <div className="space-y-2 pt-4 border-t border-neon-border">
        <div className="flex items-center gap-3 opacity-50">
          <div className="w-8 h-8 bg-neon-border flex items-center justify-center">
            <span className="text-neon-text-muted font-bold text-sm">2</span>
          </div>
          <span className="text-sm text-neon-text-muted">Deep Research</span>
        </div>
        <div className="flex items-center gap-3 opacity-50">
          <div className="w-8 h-8 bg-neon-border flex items-center justify-center">
            <span className="text-neon-text-muted font-bold text-sm">3</span>
          </div>
          <span className="text-sm text-neon-text-muted">Generate Report</span>
        </div>
      </div>

      {/* Action Button */}
      <div className="flex items-center justify-between pt-4 border-t border-neon-border">
        <button
          onClick={onReset}
          className="text-sm text-neon-text-muted hover:text-white px-3 py-2 hover:bg-neon-surface transition-colors"
        >
          Modify
        </button>
        <button
          onClick={onStartResearch}
          disabled={Object.keys(answers).length < questions.length}
          className="bg-neon-green hover:bg-neon-green-hover disabled:bg-neon-border text-neon-bg px-6 py-2 font-medium transition-colors disabled:cursor-not-allowed disabled:text-neon-text-muted flex items-center gap-2 shadow-neon-glow"
        >
          Start Research
          <span className="text-neon-bg/50">&#x21B5;</span>
        </button>
      </div>
    </div>
  );
}
