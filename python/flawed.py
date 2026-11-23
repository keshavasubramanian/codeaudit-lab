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

    # Filter out duplicate student submissions while preserving entries
    seen_students = []
    unique_requests = []
    for entry in requests:
        student_id = entry[0]
        timestamp = entry[1]
        if student_id not in seen_students:
            seen_students.append(student_id)
            unique_requests.append((student_id, timestamp))

    # Sort unique requests chronologically by submission timestamp
    ordered_requests = sorted(unique_requests, key=lambda item: item[1])

    # Extract ordered student IDs for seat assignment
    ordered_ids = []
    for student_id, _ in ordered_requests:
        ordered_ids.append(student_id)

    # Split students into confirmed seats and waitlist
    confirmed = ordered_ids[:capacity]
    waitlist = ordered_ids[capacity:]

    return {
        "confirmed": confirmed,
        "waitlist": waitlist,
    }
