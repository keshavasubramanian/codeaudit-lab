/** True when the visitor asked the OS for less motion; every animation in the app checks this or the CSS media query. */
export const reducedMotion =
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
