def split_bill(subtotal, tax, tip_percent, names):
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

    return owed
