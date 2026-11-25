def course_average(assignments, drop_lowest=True, penalty_per_day=10):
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
    return round(average, 2)
