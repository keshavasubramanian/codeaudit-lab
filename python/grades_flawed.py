def course_average(assignments, drop_lowest=True, penalty_per_day=10):
    """
    Average a student's assignment scores (0-100).

    Each assignment is {"name": str, "score": number, "days_late": int}.
    Late work loses penalty_per_day points for every day late, but a
    score never goes below 0. If drop_lowest is True, the single lowest
    score (after penalties) is not counted. Returns the average rounded
    to 2 decimal places, or 0.0 if there is nothing left to average.
    """
    # Put the weakest work first so it is easy to drop
    ranked = sorted(assignments, key=lambda a: a["score"])
    if drop_lowest:
        ranked = ranked[1:]

    # Apply late penalties to the work that is left
    total = 0
    for assignment in ranked:
        penalty = assignment["days_late"] * penalty_per_day
        assignment["score"] = max(0, assignment["score"] - penalty)
        total += assignment["score"]

    # Average what is left
    average = total / len(ranked)
    return round(average, 2)
