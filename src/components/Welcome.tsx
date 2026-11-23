export function Welcome({ onStart }: { onStart: () => void }) {
  return (
    <section className="card welcome">
      <h1>CodeAudit Lab</h1>
      <p className="subtitle">Think critically. Audit confidently. Collaborate with AI.</p>

      <div className="welcome__scenario">
        <h2>The scenario</h2>
        <p>
          A student organization used an AI coding assistant to draft Python code for an event
          RSVP system. Your task is to audit the implementation before it gets deployed — the
          same kind of review you'd do on any AI-assisted code before trusting it in production.
        </p>
      </div>

      <p className="welcome__disclaimer">
        This is a 30-minute educational exercise, not a test or an official ASU assessment.
        There's no grade and no score — the goal is practicing the habit of auditing code
        carefully, not getting a "right answer" on the first try.
      </p>

      <p className="welcome__storage-note">
        Your answers are saved only in this browser (via local storage) as you go, so you can
        refresh without losing progress. On a shared computer, use "Reset session" on the last
        screen when you're done to clear them.
      </p>

      <button className="btn btn--primary" onClick={onStart}>
        Start Code Audit
      </button>
    </section>
  );
}
