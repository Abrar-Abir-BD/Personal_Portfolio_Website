import { ScrollTrigger } from "gsap/ScrollTrigger";

// The smooth scroller moves the whole portfolio, one tall layer, on every
// scroll frame, and on each of those frames the browser re-checks everything
// drawn in that layer, on screen or not (about half of each frame's work on
// a mid-range laptop, before any of the page's own scripts). Sections far
// from the screen are left undrawn instead (content-visibility: auto), each
// holding its exact measured height, so nothing below it moves and every
// scroll position stays where it was. A section near the screen is drawn as
// usual, so this is never seen.
//
// Heights are measured with every section drawn, at each ScrollTrigger
// refresh: before it measures the page (refreshInit) every section is drawn
// at its real size, and after it (refresh) the heights are taken again. The
// page refreshes whenever its height changes (a "View all", photos loading,
// a resize), so the heights never go stale.
const SECTIONS = ".glass-section";
const SKIP = "skip-offscreen";

export function skipOffscreenSections() {
  if (!CSS.supports?.("content-visibility", "auto")) return () => {};
  const sections = () => [...document.querySelectorAll<HTMLElement>(SECTIONS)];

  const drawAll = () => sections().forEach((s) => s.classList.remove(SKIP));
  const skipFar = () => {
    const list = sections();
    // Measured drawn, at their real size, all read and then all written
    drawAll();
    const heights = list.map((s) => {
      // The height of the contents, exact to the fraction: an undrawn
      // section adds its padding and border to it, and must come out exactly
      // as tall as when drawn, or every section leaving the screen would
      // change the page's height and set off another refresh
      const style = getComputedStyle(s);
      const frame =
        parseFloat(style.paddingTop) +
        parseFloat(style.paddingBottom) +
        parseFloat(style.borderTopWidth) +
        parseFloat(style.borderBottomWidth);
      return s.getBoundingClientRect().height - frame;
    });
    list.forEach((s, i) => {
      // A plain height, not "auto": a size remembered from before the last
      // change would win over it
      s.style.setProperty("contain-intrinsic-height", `${heights[i]}px`);
      s.classList.add(SKIP);
    });
  };

  ScrollTrigger.addEventListener("refreshInit", drawAll);
  ScrollTrigger.addEventListener("refresh", skipFar);
  // Fonts change the text's height; the first refresh may come before them
  document.fonts?.ready.then(() => requestAnimationFrame(skipFar));

  return () => {
    ScrollTrigger.removeEventListener("refreshInit", drawAll);
    ScrollTrigger.removeEventListener("refresh", skipFar);
    drawAll();
  };
}
