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

/** Guess made before the first run of the AI draft in the fix-and-test panel. */
export interface Prediction {
  skipped: boolean;
  /** Ids of the harness checks the student expected to fail. */
  expectedFail: string[];
  /** Ids that really failed on the first run of the untouched draft; null until that run happens. */
  actualFail: string[] | null;
}

export interface SessionState {
  step: StepId;
  /** Which challenge in CHALLENGES this session is about; fixed once the audit starts. */
  challengeId: string;
  suspiciousLines: number[];
  issueEntries: [IssueEntry, IssueEntry, IssueEntry];
  revealedHints: boolean[];
  reflection: ReflectionAnswers;
  /** The student's edited code in the fix-and-test panel; null means untouched. */
  fixCode: string | null;
  /** Outcome of their latest test run, for the final summary. */
  fixResult: { passed: number; total: number } | null;
  /** "Which checks will fail?" guess made before running the AI draft; null until made or skipped. */
  prediction: Prediction | null;
  /** Optional 1–5 self-rating, asked on Welcome and again in Reflection. */
  confidenceBefore: number | null;
  confidenceAfter: number | null;
  /** Step the student was on when they went back to Welcome, so they can resume there. */
  lastStep: StepId | null;
  startedAt: string | null;
  completedAt: string | null;
}

export const emptyIssueEntry: IssueEntry = { problem: "", explanation: "", fix: "" };

export const initialSessionState: SessionState = {
  step: "welcome",
  challengeId: "rsvp",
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
  prediction: null,
  confidenceBefore: null,
  confidenceAfter: null,
  lastStep: null,
  startedAt: null,
  completedAt: null,
};

/** True when the saved session holds anything beyond the initial state. */
export function hasProgress(s: SessionState): boolean {
  return (
    s.startedAt !== null ||
    s.suspiciousLines.length > 0 ||
    s.issueEntries.some((e) => e.problem || e.explanation || e.fix) ||
    s.fixCode !== null
  );
  // confidenceBefore is answered on Welcome before starting, so it is not "progress".
}
