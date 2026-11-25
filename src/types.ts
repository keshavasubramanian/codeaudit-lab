export type StepId = "welcome" | "audit" | "review" | "reflection" | "completion";

export interface IssueEntry {
  problem: string;
  explanation: string;
  fix: string;
}

export interface ReflectionAnswers {
  surprise: string;
  nextQuestion: string;
  confusing: string;
  usefulness: number | null;
  wouldUseAgain: string;
}

export interface SessionState {
  step: StepId;
  suspiciousLines: number[];
  issueEntries: [IssueEntry, IssueEntry, IssueEntry];
  revealedHints: boolean[];
  reflection: ReflectionAnswers;
  /** The student's edited code in the fix-and-test panel; null means untouched. */
  fixCode: string | null;
  /** Outcome of their latest test run, for the final summary. */
  fixResult: { passed: number; total: number } | null;
  startedAt: string | null;
  completedAt: string | null;
}

export const emptyIssueEntry: IssueEntry = { problem: "", explanation: "", fix: "" };

export const initialSessionState: SessionState = {
  step: "welcome",
  suspiciousLines: [],
  issueEntries: [emptyIssueEntry, emptyIssueEntry, emptyIssueEntry],
  revealedHints: [false, false, false],
  reflection: {
    surprise: "",
    nextQuestion: "",
    confusing: "",
    usefulness: null,
    wouldUseAgain: "",
  },
  fixCode: null,
  fixResult: null,
  startedAt: null,
  completedAt: null,
};
