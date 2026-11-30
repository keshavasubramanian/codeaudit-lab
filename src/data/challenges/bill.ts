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
    "def split_bill(",
    "    subtotal: float,",
    "    tax: float,",
    "    tip_percent: float,",
    "    names: list[str],",
    ") -> dict[str, float]:",
    "    \"\"\"Split a restaurant bill evenly between diners, to the cent.",
    "",
    "    The tip is calculated on the post-tax total, so it reflects the full",
    "    amount on the receipt. Any leftover cents go to the first diners in",
    "    order, so the shares always add up to the total.",
    "",
    "    Args:",
    "        subtotal: Food and drinks before tax, in dollars.",
    "        tax: Sales tax, in dollars.",
    "        tip_percent: Tip as a percentage, e.g. 18 for 18%.",
    "        names: Diners, in the order they should be listed.",
    "",
    "    Returns:",
    "        Each diner's name mapped to the amount they owe, in dollars.",
    "    \"\"\"",
    "    tip = (subtotal + tax) * tip_percent / 100",
    "    total_cents = int((subtotal + tax + tip) * 100)",
    "",
    "    base_cents, leftover_cents = divmod(total_cents, len(names))",
    "    if not names:",
    "        return {}",
    "",
    "    return {",
    "        name: (base_cents + (1 if i < leftover_cents else 0)) / 100",
    "        for i, name in enumerate(names)",
    "    }"
  ],
  requirements: [
    "Total = subtotal + tax + tip, where the tip is tip_percent of the subtotal only (not of the tax).",
    "Each share is a whole number of cents. Shares add up to the total exactly; leftover cents go one each to the first names, in order.",
    "Return {name: amount_in_dollars}, in the order of names. A $19.99 bill for one person must come out as exactly $19.99.",
    "With no names, return an empty dict; do not mutate the names list."
  ],
  hints: [
    {
      question: "The draft does check for an empty names list. Does that check run before anything that needs at least one name?"
    },
    {
      question: "Ignore the docstring for a moment: which amount do the requirements say the tip is calculated on? Does the code agree?"
    },
    {
      question: "Test requirement 3 by hand: a $19.99 bill, no tax, no tip, one diner. What does int(19.99 * 100) evaluate to in Python?"
    }
  ],
  answerKey: [
    {
      id: "issue1",
      title: "Issue 1 — The empty-list guard comes too late",
      affectedCode: "base_cents, leftover_cents = divmod(total_cents, len(names))\nif not names:\n    return {}",
      explanation: "The guard looks like it handles no diners, but it runs after divmod(total_cents, len(names)). With an empty list, len(names) is 0, so divmod raises ZeroDivisionError before the guard is ever reached.",
      fix: "Move the empty-list check to the top of the function, before any division.",
      lines: [25, 26, 27],
      fixCode: "if not names:\n    return {}\n\nbase_cents, leftover_cents = divmod(total_cents, len(names))"
    },
    {
      id: "issue2",
      title: "Issue 2 — Tip charged on the tax",
      affectedCode: "tip = (subtotal + tax) * tip_percent / 100",
      explanation: "The code and its docstring agree with each other (tip on the post-tax total), and both disagree with requirement 1: the tip is a percentage of the subtotal only. A confident, consistent comment is not evidence the code is right; check it against the spec. With a $100.00 subtotal, $10.00 tax and a 20% tip, the table is charged $132.00 instead of $130.00.",
      fix: "Calculate the tip from the subtotal only, and correct the docstring.",
      lines: [22],
      fixCode: "tip = subtotal * tip_percent / 100"
    },
    {
      id: "issue3",
      title: "Issue 3 — Truncating floats loses a cent",
      affectedCode: "total_cents = int((subtotal + tax + tip) * 100)",
      explanation: "Floats cannot store most decimals exactly: 19.99 * 100 is 1998.9999999999998, and int() truncates toward zero, so a $19.99 bill becomes 1998 cents and the diner is charged $19.98.",
      fix: "Round to the nearest cent with round() instead of truncating with int().",
      lines: [23],
      fixCode: "total_cents = round((subtotal + tax + tip) * 100)"
    }
  ],
  correctedCode: `def split_bill(
    subtotal: float,
    tax: float,
    tip_percent: float,
    names: list[str],
) -> dict[str, float]:
    """Split a restaurant bill evenly between diners, to the cent.

    The tip is calculated on the subtotal only (the requirements say so,
    whatever the receipt shows). Any leftover cents go to the first diners
    in order, so the shares always add up to the total.

    Args:
        subtotal: Food and drinks before tax, in dollars.
        tax: Sales tax, in dollars.
        tip_percent: Tip as a percentage, e.g. 18 for 18%.
        names: Diners, in the order they should be listed.

    Returns:
        Each diner's name mapped to the amount they owe, in dollars.
    """
    # Guard first: divmod by len([]) would raise ZeroDivisionError.
    if not names:
        return {}

    tip = subtotal * tip_percent / 100
    # round(), not int(): 19.99 * 100 is 1998.9999999999998 in floating point.
    total_cents = round((subtotal + tax + tip) * 100)

    base_cents, leftover_cents = divmod(total_cents, len(names))

    return {
        name: (base_cents + (1 if i < leftover_cents else 0)) / 100
        for i, name in enumerate(names)
    }`,
};
