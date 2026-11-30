def split_bill(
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
    }
