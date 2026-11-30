/** A hand-drawn red-pen loop, drawn on with CSS when it mounts (static under reduced motion). */
export function PenCircle({ className = "", delay = 0 }: { className?: string; delay?: number }) {
  return (
    <svg className={`pen-circle ${className}`} viewBox="0 0 100 44" preserveAspectRatio="none" aria-hidden="true" style={{ animationDelay: `${delay}ms` }}>
      <path
        pathLength={100}
        style={{ animationDelay: `${delay}ms` }}
        d="M 14 12 C 30 2, 78 1, 92 14 C 102 26, 82 41, 48 41 C 18 41, 3 33, 6 21 C 8 12, 24 6, 40 5"
      />
    </svg>
  );
}
