/**
 * ============================================================================
 *  VISITOR TRACKING (Statcounter) — THIS IS THE FILE YOU EDIT TO TURN IT ON
 * ============================================================================
 *
 *  Right now tracking is OFF and the values say "to be added".
 *
 *  HOW TO TURN IT ON (about one minute, no other file needs changing):
 *   1. Sign in at https://www.statcounter.com and add this website as a project.
 *   2. Statcounter shows you a tracking code containing two values:
 *        - a number  -> put it in `project`  below (their "sc_project")
 *        - a word    -> put it in `security` below (their "sc_security")
 *   3. Replace "to be added" with those two values, keeping the quote marks.
 *   4. Save the file. Tracking starts by itself on the next publish.
 *
 *  Example of what the finished lines should look like:
 *      project: "12345678",
 *      security: "a1b2c3d4",
 *
 *  Until BOTH values are real, nothing is loaded from Statcounter and no
 *  visitor data is collected.
 *
 *  Optional: Statcounter's code also offers a "no JavaScript" fallback image.
 *  It is not needed for normal visitors, so it is left out here.
 * ============================================================================
 */

export type VisitorTrackingConfig = {
  /** Statcounter's "project" number, e.g. "12345678". */
  project: string;
  /** Statcounter's "security" code, e.g. "a1b2c3d4". */
  security: string;
  /** 1 = invisible counter (recommended). 0 = show the small Statcounter badge. */
  invisible: 0 | 1;
};

/** The marker that means "not filled in yet". Tracking stays off while it is there. */
const NOT_FILLED_IN = "to be added";

export const visitorTracking: VisitorTrackingConfig = {
  project: "to be added",
  security: "to be added",
  invisible: 1,
};

/** True only when both Statcounter values have been pasted in. */
export const isTrackingReady = (config: VisitorTrackingConfig = visitorTracking) => {
  const project = config.project.trim().toLowerCase();
  const security = config.security.trim().toLowerCase();

  return (
    project !== "" &&
    project !== NOT_FILLED_IN &&
    security !== "" &&
    security !== NOT_FILLED_IN
  );
};

const SCRIPT_ELEMENT_ID = "statcounter-tracker";

declare global {
  interface Window {
    sc_project?: string;
    sc_invisible?: 0 | 1;
    sc_security?: string;
  }
}

/**
 * Sends one page view to Statcounter.
 * Does nothing at all while the values above still say "to be added".
 */
export const sendPageview = (config: VisitorTrackingConfig = visitorTracking) => {
  if (!isTrackingReady(config)) return false;

  window.sc_project = config.project.trim();
  window.sc_invisible = config.invisible;
  window.sc_security = config.security.trim();

  // Statcounter records a page view when its script runs, so the script is
  // re-added on every page change. Removing the old one first keeps a single
  // copy of the script on the page.
  document.getElementById(SCRIPT_ELEMENT_ID)?.remove();

  const script = document.createElement("script");
  script.id = SCRIPT_ELEMENT_ID;
  script.async = true;
  script.src = "https://www.statcounter.com/counter/counter.js";
  document.head.appendChild(script);

  return true;
};
