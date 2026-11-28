import type { Challenge } from "../challenge";

export const grades: Challenge = {
  id: "grades",
  title: "Late-penalised grade average",
  scenario: "A course's teaching assistants used an AI coding assistant to draft Python code that averages a student's assignment scores, with late penalties and one dropped score.",
  functionName: "course_average",
  inputsNote:
    "`assignments` is a list of dicts with `name` (string), `score` (number from 0 to 100) and `days_late` (non-negative integer); `drop_lowest` is a bool and `penalty_per_day` is a number of points.",
  checkCount: 8,
  /** Name and order of the harness checks (src/lab/harness.py); a pytest keeps them in sync. */
  checks: [
    { id: "drop", label: "The lowest of three on-time scores is dropped" },
    { id: "no-drop", label: "With drop_lowest=False every score counts" },
    { id: "late", label: "Each late day costs penalty_per_day points" },
    { id: "floor", label: "A heavily late score bottoms out at 0" },
    { id: "rounding", label: "The average is rounded to 2 decimal places" },
    { id: "single", label: "One assignment, dropped, leaves nothing: 0.0" },
    { id: "order", label: "The lowest score is chosen after late penalties" },
    { id: "no-mutation", label: "Doesn't change the caller's assignment data" },
  ],
  codeLines: [
    "def course_average(assignments, drop_lowest=True, penalty_per_day=10):",
    "    \"\"\"",
    "    Average a student's assignment scores (0-100).",
    "",
    "    Each assignment is {\"name\": str, \"score\": number, \"days_late\": int}.",
    "    Late work loses penalty_per_day points for every day late, but a",
    "    score never goes below 0. If drop_lowest is True, the single lowest",
    "    score (after penalties) is not counted. Returns the average rounded",
    "    to 2 decimal places, or 0.0 if there is nothing left to average.",
    "    \"\"\"",
    "    # Put the weakest work first so it is easy to drop",
    "    ranked = sorted(assignments, key=lambda a: a[\"score\"])",
    "    if drop_lowest:",
    "        ranked = ranked[1:]",
    "",
    "    # Apply late penalties to the work that is left",
    "    total = 0",
    "    for assignment in ranked:",
    "        penalty = assignment[\"days_late\"] * penalty_per_day",
    "        assignment[\"score\"] = max(0, assignment[\"score\"] - penalty)",
    "        total += assignment[\"score\"]",
    "",
    "    # Average what is left",
    "    average = total / len(ranked)",
    "    return round(average, 2)"
  ],
  requirements: [
    "Each assignment loses penalty_per_day points for every day late; a penalised score never goes below 0.",
    "If drop_lowest is True, drop the single lowest score after penalties are applied, then average the rest.",
    "Return the average rounded to 2 decimal places. If nothing is left to average (no assignments, or the only one was dropped), return 0.0.",
    "Do not modify the caller's assignment data."
  ],
  hints: [
    {
      question: "What happens when there is only one assignment and drop_lowest is True?"
    },
    {
      question: "Is the lowest score picked before or after the late penalties are applied?"
    },
    {
      question: "After the function returns, what do the caller's assignment dicts look like?"
    }
  ],
  answerKey: [
    {
      id: "issue1",
      title: "Issue 1 — Nothing left to average",
      affectedCode: "ranked = ranked[1:]\n...\naverage = total / len(ranked)",
      explanation: "Dropping the lowest score from a one-item (or empty) list leaves nothing, so total / len(ranked) divides by zero instead of returning 0.0.",
      fix: "Return 0.0 when no scores are left to average.",
      lines: [14, 24],
      fixCode: "if not scores:\n    return 0.0\n\naverage = sum(scores) / len(scores)"
    },
    {
      id: "issue2",
      title: "Issue 2 — Dropping before penalising",
      affectedCode: "ranked = sorted(assignments, key=lambda a: a[\"score\"])\nif drop_lowest:\n    ranked = ranked[1:]\n...\npenalty = assignment[\"days_late\"] * penalty_per_day",
      explanation: "The code ranks and drops the lowest raw score first, then applies penalties. An on-time 70 is dropped while a score of 80 that is 5 days late (30 after the penalty) is kept, so the average comes out 60.0 instead of 80.0.",
      fix: "Apply the late penalty to every assignment first, then sort and drop the lowest penalised score.",
      lines: [12, 13, 14, 19],
      fixCode: "scores = []\nfor assignment in assignments:\n    penalty = assignment[\"days_late\"] * penalty_per_day\n    scores.append(max(0, assignment[\"score\"] - penalty))\nscores.sort()\nif drop_lowest:\n    scores = scores[1:]"
    },
    {
      id: "issue3",
      title: "Issue 3 — Mutating the caller's data",
      affectedCode: "assignment[\"score\"] = max(0, assignment[\"score\"] - penalty)",
      explanation: "The assignment dicts are shared with the caller, so writing to assignment[\"score\"] permanently lowers the stored scores. Calling the function twice would penalise the same late work twice.",
      fix: "Build a new list of penalised scores instead of writing back into the dicts.",
      lines: [20],
      fixCode: "scores.append(max(0, assignment[\"score\"] - penalty))"
    }
  ],
  correctedCode: `def course_average(assignments, drop_lowest=True, penalty_per_day=10):
    """
    Average a student's assignment scores (0-100).

    Each assignment is {"name": str, "score": number, "days_late": int}.
    Late work loses penalty_per_day points for every day late, but a
    score never goes below 0. If drop_lowest is True, the single lowest
    score (after penalties) is not counted. Returns the average rounded
    to 2 decimal places, or 0.0 if there is nothing left to average.
    """
    # Apply late penalties first, into a new list, so the caller's data is untouched
    scores = []
    for assignment in assignments:
        penalty = assignment["days_late"] * penalty_per_day
        scores.append(max(0, assignment["score"] - penalty))

    # Drop the weakest score after penalties, not before
    scores.sort()
    if drop_lowest:
        scores = scores[1:]

    # Nothing left to average (no work, or the only score was dropped)
    if not scores:
        return 0.0

    # Average what is left
    average = sum(scores) / len(scores)
    return round(average, 2)`,
};
