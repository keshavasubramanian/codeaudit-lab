import type { Challenge } from "../challenge";

export const bill: Challenge = {
  id: "bill",
  title: "Splitting a shared bill",
  scenario: "A study group used an AI coding assistant to draft Python code that splits a shared restaurant bill, tax and tip included, between friends.",
  functionName: "split_bill",
  inputsNote:
    "`subtotal` and `tax` are dollar amounts with at most two decimals; `tip_percent` is a number such as 18; `names` is a list of distinct strings.",
  checkCount: 8,
  /** Name and order of the harness checks (src/lab/harness.py); a pytest keeps them in sync. */
  checks: [
    { id: "even", label: "An even bill splits evenly" },
    { id: "remainder", label: "Leftover cents go to the first names in order" },
    { id: "tiny", label: "Ten cents between three people still adds up" },
    { id: "tax-only", label: "Tax is shared and no tip is added at 0%" },
    { id: "no-names", label: "Nobody to split between gives an empty result" },
    { id: "tip-base", label: "The tip is a percentage of the subtotal, not the tax" },
    { id: "cents", label: "A $19.99 bill is charged as exactly $19.99" },
    { id: "no-mutation", label: "Doesn't change the caller's list of names" },
  ],
  codeLines: [
    "def split_bill(subtotal, tax, tip_percent, names):",
    "    \"\"\"",
    "    Split a shared restaurant bill between diners.",
    "",
    "    Returns {name: amount_owed} in dollars, in the same order as names.",
    "    The tip is a percentage of the subtotal; tax is added on top.",
    "    \"\"\"",
    "    # Work out the full bill, including tax and tip",
    "    tip = (subtotal + tax) * tip_percent / 100",
    "    total = subtotal + tax + tip",
    "",
    "    # Convert to whole cents so the shares can add up exactly",
    "    total_cents = int(total * 100)",
    "",
    "    # Everyone pays the same base share",
    "    base_share = total_cents // len(names)",
    "    leftover = total_cents % len(names)",
    "",
    "    # The first few diners each cover one leftover cent",
    "    owed = {}",
    "    for position, name in enumerate(names):",
    "        cents = base_share",
    "        if position < leftover:",
    "            cents += 1",
    "        owed[name] = cents / 100",
    "",
    "    return owed"
  ],
  requirements: [
    "Total = subtotal + tax + tip, where the tip is tip_percent of the subtotal only (not of the tax).",
    "Each share is a whole number of cents. Shares add up to the total exactly; leftover cents go one each to the first names, in order.",
    "Return {name: amount_in_dollars}, in the order of names. A $19.99 bill for one person must come out as exactly $19.99.",
    "With no names, return an empty dict; do not mutate the names list."
  ],
  hints: [
    {
      question: "What happens when names is an empty list?"
    },
    {
      question: "Which amount is the tip calculated on, and does that match what the docstring says?"
    },
    {
      question: "What does int(19.99 * 100) evaluate to in Python?"
    }
  ],
  answerKey: [
    {
      id: "issue1",
      title: "Issue 1 — No diners",
      affectedCode: "base_share = total_cents // len(names)\nleftover = total_cents % len(names)",
      explanation: "With an empty names list, len(names) is 0, so the floor-division and modulo lines raise ZeroDivisionError instead of returning an empty result.",
      fix: "Return an empty dict early when there are no names.",
      lines: [16, 17],
      fixCode: "if not names:\n    return {}\n\nbase_share = total_cents // len(names)\nleftover = total_cents % len(names)"
    },
    {
      id: "issue2",
      title: "Issue 2 — Tip charged on the tax",
      affectedCode: "tip = (subtotal + tax) * tip_percent / 100",
      explanation: "The docstring says the tip is a percentage of the subtotal, but the code multiplies subtotal + tax. With a $100.00 subtotal, $10.00 tax and a 20% tip, the table is charged $132.00 instead of $130.00.",
      fix: "Calculate the tip from the subtotal only.",
      lines: [9],
      fixCode: "tip = subtotal * tip_percent / 100"
    },
    {
      id: "issue3",
      title: "Issue 3 — Truncating floats loses a cent",
      affectedCode: "total_cents = int(total * 100)",
      explanation: "Floats cannot store most decimals exactly: 19.99 * 100 is 1998.9999999999998, and int() truncates toward zero, so a $19.99 bill becomes 1998 cents.",
      fix: "Round to the nearest cent with round() instead of truncating with int().",
      lines: [13],
      fixCode: "total_cents = round(total * 100)"
    }
  ],
  correctedCode: `def split_bill(subtotal, tax, tip_percent, names):
    """
    Split a shared restaurant bill between diners.

    Returns {name: amount_owed} in dollars, in the same order as names.
    The tip is a percentage of the subtotal; tax is added on top.
    """
    # Nobody to split between: nothing is owed
    if not names:
        return {}

    # Work out the full bill, including tax and tip (tip is on the subtotal only)
    tip = subtotal * tip_percent / 100
    total = subtotal + tax + tip

    # Convert to whole cents so the shares can add up exactly.
    # round(), not int(): 19.99 * 100 is 1998.9999999999998 in floating point.
    total_cents = round(total * 100)

    # Everyone pays the same base share
    base_share = total_cents // len(names)
    leftover = total_cents % len(names)

    # The first few diners each cover one leftover cent
    owed = {}
    for position, name in enumerate(names):
        cents = base_share
        if position < leftover:
            cents += 1
        owed[name] = cents / 100

    return owed`,
};
