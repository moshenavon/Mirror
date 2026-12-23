/** Finger travel (px) that fully opens the logo; letting go past it refreshes. */
export const PULL_DISTANCE = 150;
/** Height (px) of the strip that holds the logo while refreshing. */
export const STRIP_HEIGHT = 92;

/** Finger travel → progress. 1 = ready to refresh; past that it resists, up to 1.35. */
export function pullProgress(distance: number): number {
  const p = Math.max(0, distance) / PULL_DISTANCE;
  return p <= 1 ? p : 1 + 0.35 * (1 - Math.exp(1 - p));
}

/**
 * Whether a touch starting on `target` may pull the page: the page is at its
 * top and not zoomed in, no dialog or presentation is open, and the finger is
 * not on something that scrolls vertically by itself.
 */
export function canStartPull(target: EventTarget | null): boolean {
  if (window.scrollY > 0 || (window.visualViewport?.scale ?? 1) > 1.01) return false;
  if (document.querySelector('dialog[open], [aria-modal="true"]')) return false;
  for (let el = target instanceof Element ? target : null; el && el !== document.body; el = el.parentElement) {
    if (el.scrollHeight > el.clientHeight && /auto|scroll/.test(getComputedStyle(el).overflowY)) return false;
  }
  return true;
}
