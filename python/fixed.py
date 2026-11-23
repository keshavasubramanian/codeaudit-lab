def allocate_event_spots(capacity, requests):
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
    }
