export const SCHEDULE: { time: string; activity: string }[] = [
  { time: "0:00 – 3:00", activity: "Welcome & framing: explain this is practice, not a test." },
  { time: "3:00 – 15:00", activity: "Code Audit: participants read the flawed function and log issues." },
  { time: "15:00 – 23:00", activity: "Guided Review: reveal the three intentional issues together. Optional: participants edit the draft in \"Fix it, then run the tests\" (time not yet measured with real participants)." },
  { time: "23:00 – 28:00", activity: "Reflection: participants answer the five reflection prompts." },
  { time: "28:00 – 30:00", activity: "Wrap-up: optional group discussion, completion screen." },
];

export const GROUND_RULES: string[] = [
  "This is a practice exercise, not a graded assessment — say so explicitly before starting.",
  "Never rank, score, or compare participants' findings against each other.",
  "Treat a missed issue as a normal, expected part of learning to audit AI-generated code.",
  "Avoid language like 'wrong answer' — reframe as 'here's what this reveals' or 'here's another angle'.",
  "Keep the tone collaborative: you are reviewing code together, not grading a test.",
];

export const SOCRATIC_QUESTIONS: string[] = [
  "What would you test first if you didn't trust this function at all?",
  "If this ran in production and a student's RSVP went missing, where would you look first?",
  "What assumptions is this code making about its inputs that aren't stated anywhere?",
  "How would you convince a teammate this code is correct, beyond 'it looks fine'?",
  "What's the smallest input that could break this function?",
  "Which test would you write to prove your fix works, and which one would you want to see fail first?",
];

export const FEEDBACK_COLLECTION_NOTE =
  "Feedback stays in the participant's browser (localStorage) and is never transmitted anywhere automatically. " +
  "If you want to collect voluntary, anonymous observations for your own project write-up, ask participants to use " +
  "the 'Copy feedback summary' button at the end and paste it into a shared anonymous form (e.g. a Google Form with " +
  "no email collection) only if they choose to. Never require it, and never collect names or identifying details.";

export const FIX_LAB_NOTE =
  "The optional \"Run tests\" panel runs Python in the participant's own browser. On first use it downloads " +
  "Pyodide (about 10 MB) from this same site (no third-party CDN, so no extra domain needs to be allowed). " +
  "If the download fails, for example on a very slow network, the panel shows an error and the rest of the " +
  "exercise still works. Participants' code is never uploaded.";
