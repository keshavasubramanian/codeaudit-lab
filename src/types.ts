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
  startedAt: null,
  completedAt: null,
};
