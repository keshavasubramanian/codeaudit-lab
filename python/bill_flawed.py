def split_bill(subtotal, tax, tip_percent, names):
    """
    Split a shared restaurant bill between diners.

    Returns {name: amount_owed} in dollars, in the same order as names.
    The tip is a percentage of the subtotal; tax is added on top.
    """
    # Work out the full bill, including tax and tip
    tip = (subtotal + tax) * tip_percent / 100
    total = subtotal + tax + tip

    # Convert to whole cents so the shares can add up exactly
    total_cents = int(total * 100)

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
