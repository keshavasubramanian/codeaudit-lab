import { CodeAudit } from "./components/CodeAudit";
import { Completion } from "./components/Completion";
import { FacilitatorPanel } from "./components/FacilitatorPanel";
import { GuidedReview } from "./components/GuidedReview";
import { Reflection } from "./components/Reflection";
import { StepProgress } from "./components/StepProgress";
import { Welcome } from "./components/Welcome";
import { useSessionState } from "./hooks/useSessionState";
import type { IssueEntry, ReflectionAnswers } from "./types";
import "./App.css";

function App() {
  const { session, updateSession, resetSession } = useSessionState();

  function handleStart() {
    updateSession({ step: "audit", startedAt: new Date().toISOString() });
  }

  function handleToggleLine(lineNumber: number) {
    const exists = session.suspiciousLines.includes(lineNumber);
    updateSession({
      suspiciousLines: exists
        ? session.suspiciousLines.filter((n) => n !== lineNumber)
        : [...session.suspiciousLines, lineNumber],
    });
  }

  function handleIssueChange(index: 0 | 1 | 2, field: keyof IssueEntry, value: string) {
    const nextEntries = [...session.issueEntries] as [IssueEntry, IssueEntry, IssueEntry];
    nextEntries[index] = { ...nextEntries[index], [field]: value };
    updateSession({ issueEntries: nextEntries });
  }

  function handleRevealHint(index: number) {
    const next = [...session.revealedHints];
    next[index] = true;
    updateSession({ revealedHints: next });
  }

  function handleAuditSubmit() {
    updateSession({ step: "review" });
  }

  function handleReviewContinue() {
    updateSession({ step: "reflection" });
  }

  function handleBackToAudit() {
    updateSession({ step: "audit" });
  }

  function handleBackToReview() {
    updateSession({ step: "review" });
  }

  function handleReflectionChange(field: keyof ReflectionAnswers, value: string | number) {
    updateSession({ reflection: { ...session.reflection, [field]: value } });
  }

  function handleReflectionSubmit() {
    updateSession({ step: "completion", completedAt: new Date().toISOString() });
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header__brand">CodeAudit Lab</div>
        <FacilitatorPanel answerKeyUnlocked={session.step !== "welcome" && session.step !== "audit"} />
      </header>

      <main className="app-main">
        <StepProgress current={session.step} />

        {session.step === "welcome" && <Welcome onStart={handleStart} />}

        {session.step === "audit" && (
          <CodeAudit
            suspiciousLines={session.suspiciousLines}
            issueEntries={session.issueEntries}
            revealedHints={session.revealedHints}
            onToggleLine={handleToggleLine}
            onIssueChange={handleIssueChange}
            onRevealHint={handleRevealHint}
            onSubmit={handleAuditSubmit}
          />
        )}

        {session.step === "review" && (
          <GuidedReview
            issueEntries={session.issueEntries}
            onBack={handleBackToAudit}
            onContinue={handleReviewContinue}
          />
        )}

        {session.step === "reflection" && (
          <Reflection
            reflection={session.reflection}
            onChange={handleReflectionChange}
            onBack={handleBackToReview}
            onSubmit={handleReflectionSubmit}
          />
        )}

        {session.step === "completion" && <Completion session={session} onReset={resetSession} />}
      </main>
    </div>
  );
}

export default App;
