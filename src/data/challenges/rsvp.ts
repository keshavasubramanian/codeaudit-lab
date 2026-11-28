import type { Challenge } from "../challenge";

export const rsvp: Challenge = {
  id: "rsvp",
  title: "Event RSVP allocation",
  scenario: "A student organization used an AI coding assistant to draft Python code for its event RSVP system.",
  functionName: "allocate_event_spots",
  inputsNote:
    "`capacity` is an integer; `requests` is a list of `(student_id, timestamp)` tuples with string IDs and non-negative integer timestamps.",
  checkCount: 8,
  /** Name and order of the harness checks (src/lab/harness.py); a pytest keeps them in sync. */
  checks: [
    { id: "normal", label: "Earliest timestamps get the seats" },
    { id: "negative", label: "Capacity −1 confirms nobody" },
    { id: "duplicate", label: "A student's earliest request wins, even if it arrives later in the list" },
    { id: "zero", label: "Capacity 0 confirms nobody" },
    { id: "empty", label: "No requests gives two empty lists" },
    { id: "ties", label: "Equal timestamps keep their original order" },
    { id: "no-mutation", label: "Doesn't change the caller's request list" },
    { id: "scale", label: "Handles 6,000 unique students quickly" },
  ],
  codeLines: [
    "def allocate_event_spots(capacity, requests):",
    '    """',
    "    Assign club event RSVPs into confirmed seats and a waitlist",
    "    based on submission timestamps and room capacity.",
    '    """',
    "    if not requests:",
    "        return {",
    '            "confirmed": [],',
    '            "waitlist": [],',
    "        }",
    "",
    "    # Filter out duplicate student submissions while preserving entries",
    "    seen_students = []",
    "    unique_requests = []",
    "    for entry in requests:",
    "        student_id = entry[0]",
    "        timestamp = entry[1]",
    "        if student_id not in seen_students:",
    "            seen_students.append(student_id)",
    "            unique_requests.append((student_id, timestamp))",
    "",
    "    # Sort unique requests chronologically by submission timestamp",
    "    ordered_requests = sorted(unique_requests, key=lambda item: item[1])",
    "",
    "    # Extract ordered student IDs for seat assignment",
    "    ordered_ids = []",
    "    for student_id, _ in ordered_requests:",
    "        ordered_ids.append(student_id)",
    "",
    "    # Split students into confirmed seats and waitlist",
    "    confirmed = ordered_ids[:capacity]",
    "    waitlist = ordered_ids[capacity:]",
    "",
    "    return {",
    '        "confirmed": confirmed,',
    '        "waitlist": waitlist,',
    "    }",
  ],
  requirements: [
    "Process requests in ascending timestamp order; ties preserve original input order.",
    "Confirm up to capacity unique students; put all remaining unique students on the waitlist.",
    "Only the earliest timestamp request for each student counts; duplicates are ignored.",
    "For capacity <= 0, confirm nobody; empty requests return empty lists; do not mutate input requests.",
  ],
  hints: [
    { question: "What happens when capacity = -1?" },
    { question: "What happens if a student's later request appears earlier in the input list?" },
    { question: "What is the cost of searching an increasingly large list inside a loop?" },
  ],
  answerKey: [
    {
      id: "issue1",
      title: "Issue 1 — Negative capacity",
      affectedCode: "confirmed = ordered_ids[:capacity]\nwaitlist = ordered_ids[capacity:]",
      explanation:
        "Python negative slice indices count backward from the end of the list, so capacity = -1 can confirm students (with three requests it confirms the first two) instead of confirming nobody.",
      fix: "Clamp capacity to zero before slicing.",
      lines: [31, 32],
      fixCode: "effective_capacity = max(0, capacity)\nconfirmed = ordered_ids[:effective_capacity]\nwaitlist = ordered_ids[effective_capacity:]",
    },
    {
      id: "issue2",
      title: "Issue 2 — Deduplication before sorting",
      affectedCode: "for entry in requests:  # input order, not time order\n    if student_id not in seen_students:\n        unique_requests.append((student_id, timestamp))\nordered_requests = sorted(unique_requests, key=lambda item: item[1])",
      explanation:
        "The original code removes duplicates in list order before sorting requests by timestamp. A later registration can be retained instead of a student's earlier registration.",
      fix: "Sort all requests chronologically first, then deduplicate using student_id so the earliest timestamp always wins.",
      lines: [15, 18, 19, 20, 23],
      fixCode: "ordered_requests = sorted(requests, key=lambda item: item[1])\nfor student_id, _timestamp in ordered_requests:\n    if student_id not in seen_students:\n        ordered_ids.append(student_id)",
    },
    {
      id: "issue3",
      title: "Issue 3 — Quadratic performance",
      affectedCode: "seen_students = []\n...\nif student_id not in seen_students:\n    seen_students.append(student_id)",
      explanation:
        "The list membership check can cost O(N) per iteration, producing O(N^2) time in the case of many unique requests.",
      fix: "Use a set for constant-time membership checks. After chronological sorting, the corrected implementation has O(N log N) expected time complexity.",
      lines: [13, 18, 19],
      fixCode: "seen_students = set()\n...\nif student_id not in seen_students:\n    seen_students.add(student_id)",
    },
  ],
  correctedCode: `def allocate_event_spots(capacity, requests):
    """
    Assign club event RSVPs into confirmed seats and a waitlist
    based on submission timestamps and room capacity.
    """
    if not requests:
        return {
            "confirmed": [],
            "waitlist": [],
        }

    # Sort all requests chronologically first (Python's sort is stable,
    # so ties automatically preserve original input order)
    ordered_requests = sorted(requests, key=lambda item: item[1])

    # Deduplicate after sorting so each student's earliest request wins
    seen_students = set()
    ordered_ids = []
    for student_id, _timestamp in ordered_requests:
        if student_id not in seen_students:
            seen_students.add(student_id)
            ordered_ids.append(student_id)

    # Negative capacity must confirm nobody, not wrap around via slicing
    effective_capacity = max(0, capacity)
    confirmed = ordered_ids[:effective_capacity]
    waitlist = ordered_ids[effective_capacity:]

    return {
        "confirmed": confirmed,
        "waitlist": waitlist,
    }`,
};
