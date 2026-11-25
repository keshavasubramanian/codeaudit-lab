import * as sfx from "../lib/sfx";

interface StartGateProps {
  onBegin: () => void;
}

// Browsers only allow audio to start after a user gesture, so the intro waits behind this click.
export function StartGate({ onBegin }: StartGateProps) {
  function begin(withSound: boolean) {
    if (withSound) {
      sfx.getContext()?.resume().catch(() => {});
    }
    sfx.setSoundPref(withSound);
    onBegin();
  }

  return (
    <div className="intro start-gate">
      <h1 className="start-gate-title">
        CodeAudit <span>Lab</span>
      </h1>
      <p className="start-gate-note">Sound is optional. Browsers only allow audio after a click.</p>
      <div className="start-gate-actions">
        <button type="button" className="btn btn--ink" autoFocus onClick={() => begin(true)}>
          <span aria-hidden="true">▶</span> Begin (with sound)
        </button>
        <button type="button" className="btn btn--text" onClick={() => begin(false)}>
          Begin without sound
        </button>
      </div>
    </div>
  );
}
