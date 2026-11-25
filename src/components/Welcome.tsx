import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { CHALLENGES, type Challenge } from "../data/challenge";
import { ConfidenceScale } from "./ConfidenceScale";

interface WelcomeProps {
  animate: boolean;
  challenge: Challenge;
  onChallengeChange: (id: string) => void;
  onStart: () => void;
  hasProgress: boolean;
  confidenceBefore: number | null;
  onConfidenceChange: (value: number) => void;
  onContinue: () => void;
  onStartOver: () => void;
}

const TAGLINE = ["Think", "critically.", "Audit", "confidently.", "Collaborate", "with", "AI."];

export function Welcome({ animate, challenge, onChallengeChange, onStart, hasProgress, confidenceBefore, onConfidenceChange, onContinue, onStartOver }: WelcomeProps) {
  const rootRef = useRef<HTMLElement>(null);

  // Scene 2 of the intro composition: the title lands, then the page settles in.
  useLayoutEffect(() => {
    if (!animate) return;
    const css = getComputedStyle(document.documentElement);
    const ink = css.getPropertyValue("--ink").trim();
    const faint = css.getPropertyValue("--ink-faint").trim();
    const ctx = gsap.context(() => {
      const tl = gsap.timeline();
      const blurIn = { opacity: 1, filter: "blur(0px)", ease: "power4.out" };
      tl.fromTo(".hero-kicker", { opacity: 0, filter: "blur(6px)" }, { ...blurIn, duration: 0.13 }, 0.15);
      tl.fromTo(".hero-word", { opacity: 0, filter: "blur(8px)" }, { ...blurIn, duration: 0.18, stagger: 0.067 }, 0.3);
      tl.fromTo(".hero-underline path", { strokeDashoffset: 110 }, { strokeDashoffset: 0, duration: 0.45, ease: "power2.inOut" }, 0.7);
      tl.fromTo(".hero-tagline", { opacity: 0 }, { opacity: 1, duration: 0.2, ease: "power2.out" }, 0.75);
      tl.fromTo(".hero-tagline span", { color: faint }, { color: ink, duration: 0.25, stagger: 0.08, ease: "power2.out", clearProps: "color" }, 1.0);
      tl.fromTo(".welcome-body", { opacity: 0, filter: "blur(6px)" }, { ...blurIn, duration: 0.35, ease: "expo.out" }, 1.55);
    }, rootRef);
    return () => ctx.revert();
  }, [animate]);

  return (
    <section ref={rootRef} className="welcome">
      <header className="hero">
        <p className="kicker hero-kicker">✱ A 30-minute code review lab</p>
        <h1 className="hero-title">
          <span className="hero-word">
            Code
            <span className="hero-audit">
              Audit
              <svg className="hero-underline" viewBox="0 0 400 36" preserveAspectRatio="none" aria-hidden="true">
                <path pathLength={100} strokeDasharray="100 120" strokeDashoffset={animate ? 110 : 0} d="M 8 24 C 120 12, 280 10, 392 17" />
              </svg>
            </span>
          </span>{" "}
          <span className="hero-word">Lab</span>
        </h1>
        <p className="hero-tagline">
          {TAGLINE.map((w, i) => (
            <span key={i}>{w} </span>
          ))}
        </p>
      </header>

      <div className="welcome-body">
        <article className="sheet scenario">
          <p className="kicker">✱ The scenario</p>
          <p className="scenario-text">
            {challenge.scenario} Before it goes live, <em>you</em> are the reviewer.
          </p>
          <p>
            Read the requirements, audit the function, and write down what you'd flag — the same
            review you'd give any AI-assisted code before trusting it in production.
          </p>
          <ul className="scenario-facts">
            <li><span className="fact-num">~30</span> minutes</li>
            <li><span className="fact-num">1</span> Python function</li>
            <li><span className="fact-num">0</span> grades</li>
          </ul>
        </article>

        <p className="welcome-note">
          This is a learning exercise, not a test or an official ASU assessment. There's no score —
          the goal is practicing careful review, not getting a "right answer" on the first try.
        </p>
        <p className="welcome-note welcome-note--muted">
          Your answers are saved only in this browser (local storage) as you go, so a refresh won't
          lose them. On a shared computer, use "Reset session" on the last screen to clear them.
        </p>

        {hasProgress ? (
          <p className="welcome-note">
            Current challenge: <strong>{challenge.title}</strong>. To pick a different one, use "Start over".
          </p>
        ) : (
          <fieldset className="question challenge-choice">
            <legend className="question-prompt">Choose a challenge</legend>
            <div className="challenge-options">
              {CHALLENGES.map((c) => (
                <label key={c.id} className="challenge-option">
                  <input
                    type="radio"
                    name="challenge"
                    value={c.id}
                    checked={c.id === challenge.id}
                    onChange={() => onChallengeChange(c.id)}
                  />
                  <span className="challenge-card">
                    <span className="challenge-card__title">{c.title}</span>
                    <span className="challenge-card__text">{c.scenario}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <fieldset className="question welcome-confidence">
          <legend className="question-prompt">
            How confident are you at spotting bugs in AI-written code? <span className="muted">(optional)</span>
          </legend>
          <ConfidenceScale name="confidence-before" value={confidenceBefore} onChange={onConfidenceChange} />
        </fieldset>

        <div className="actions">
          {hasProgress ? (
            <>
              <button className="btn btn--ink" onClick={onContinue}>
                Continue where you left off
              </button>
              <button className="btn btn--text" onClick={onStartOver}>
                Start over
              </button>
            </>
          ) : (
            <button className="btn btn--ink" onClick={onStart}>
              Start Code Audit
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
