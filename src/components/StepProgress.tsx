import type { StepId } from "../types";

const STEPS: { id: StepId; label: string }[] = [
  { id: "welcome", label: "Welcome" },
  { id: "audit", label: "Code Audit" },
  { id: "review", label: "Guided Review" },
  { id: "reflection", label: "Reflection" },
  { id: "completion", label: "Done" },
];

export function StepProgress({ current }: { current: StepId }) {
  const currentIndex = STEPS.findIndex((s) => s.id === current);

  return (
    <nav className="step-progress" aria-label="Lab progress">
      <ol>
        {STEPS.map((step, index) => {
          const state = index < currentIndex ? "done" : index === currentIndex ? "active" : "pending";
          return (
            <li key={step.id} className={`step-progress__item step-progress__item--${state}`}>
              <span className="step-progress__dot" aria-hidden="true">
                {state === "done" ? "✓" : index + 1}
              </span>
              <span className="step-progress__label">{step.label}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
