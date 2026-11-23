import type { StepId } from "../types";

const STEPS: { id: StepId; label: string }[] = [
  { id: "welcome", label: "Welcome" },
  { id: "audit", label: "Audit" },
  { id: "review", label: "Review" },
  { id: "reflection", label: "Reflect" },
  { id: "completion", label: "Done" },
];

export function StepProgress({ current }: { current: StepId }) {
  const currentIndex = STEPS.findIndex((s) => s.id === current);

  return (
    <nav className="steps" aria-label="Lab progress">
      <ol>
        {STEPS.map((step, index) => {
          const state = index < currentIndex ? "done" : index === currentIndex ? "active" : "todo";
          return (
            <li key={step.id} className={`step step--${state}`} aria-current={state === "active" ? "step" : undefined}>
              <span className="step-num">{state === "done" ? "✓" : String(index + 1).padStart(2, "0")}</span>
              <span className="step-label">{step.label}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
