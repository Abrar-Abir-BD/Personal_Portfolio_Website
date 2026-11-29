import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollSmoother } from "gsap/ScrollSmoother";
import { SplitText } from "gsap/SplitText";

interface ParaElement extends HTMLElement {
  anim?: gsap.core.Animation;
  split?: SplitText;
}

gsap.registerPlugin(ScrollTrigger, ScrollSmoother, SplitText);

let listening = false;

// Lines are measured once, so they must be re-split whenever their column
// changes width. Not every change fires a resize event: the scrollbar
// appearing when the loader unlocks scrolling narrows the page by ~15px, and
// the last word of a full line then dropped onto a line of its own
const widths = new WeakMap<Element, number>();
let resplit = 0;
const widthWatcher =
  typeof ResizeObserver !== "undefined"
    ? new ResizeObserver((entries) => {
        const changed = entries.some((entry) => {
          const width = Math.round(entry.contentRect.width);
          const before = widths.get(entry.target);
          widths.set(entry.target, width);
          return before !== undefined && before !== width;
        });
        if (changed && !resplit) {
          resplit = requestAnimationFrame(() => {
            resplit = 0;
            setSplitText();
          });
        }
      })
    : null;

// The widths the text was last split at ("narrow" below 900px, where it isn't
// split). A ScrollTrigger refresh only needs a new split when one of these
// changed: most refreshes come from a "View all" or "Read more" making the
// page taller, which moves the text but never re-wraps it, and re-splitting
// for those froze the page for most of a second on slower machines
let splitAt = "";
const layoutKey = () =>
  window.innerWidth < 900
    ? "narrow"
    : [...document.querySelectorAll<HTMLElement>(".para, .title")]
        .map((el) => el.offsetWidth)
        .join(",");

// A rebuilt reveal starts hidden and only plays on the next scroll. When the
// page is re-measured while already past its start (e.g. sitting on About
// after the nav jump, as lazy images load), show it right away instead of
// leaving the text invisible until the reader scrolls again
const showIfPassed = (anim: gsap.core.Animation) => {
  const st = anim.scrollTrigger;
  if (st && st.scroll() >= st.start) anim.progress(1);
};

export default function setSplitText() {
  ScrollTrigger.config({ ignoreMobileResize: true });
  // Once only: adding it on every call doubled the listeners (and the
  // re-splitting work) on each refresh.
  // Registered before the width check so a window widened past 900px
  // still gets split
  if (!listening) {
    listening = true;
    ScrollTrigger.addEventListener("refresh", () => {
      if (layoutKey() !== splitAt) setSplitText();
    });
    // Lines split before the web font arrives were measured in the narrower
    // fallback font; with the real one a line no longer fits and its last
    // word drops onto a line of its own. Split again once fonts are in
    document.fonts?.ready.then(() => setSplitText());
    document.fonts?.addEventListener("loadingdone", () => setSplitText());
  }
  splitAt = layoutKey();
  if (window.innerWidth < 900) return;
  const paras: NodeListOf<ParaElement> = document.querySelectorAll(".para");
  const titles: NodeListOf<ParaElement> = document.querySelectorAll(".title");

  [...paras, ...titles].forEach((el) => widthWatcher?.observe(el));

  const TriggerStart = window.innerWidth <= 1024 ? "top 60%" : "20% 60%";
  // Scrolled past before it finished (a quick flick, or a nav link to a
  // section further down): finish it rather than freeze it. Frozen, each
  // word and letter kept a layer of its own, half faded, until the reader
  // came back, and the page's every scroll frame paid for all of them
  const ToggleAction = "play complete none reverse";
  // Finished, the words and letters let go of their transforms (each one was
  // more work on every scroll frame); a replay sets them again
  const clearProps = "transform";

  paras.forEach((para: ParaElement) => {
    para.classList.add("visible");
    if (para.anim) {
      para.anim.progress(1).kill();
      para.split?.revert();
    }

    para.split = new SplitText(para, {
      type: "lines,words",
      linesClass: "split-line",
    });

    para.anim = gsap.fromTo(
      para.split.words,
      { autoAlpha: 0, y: 80 },
      {
        autoAlpha: 1,
        scrollTrigger: {
          trigger: para.parentElement?.parentElement,
          toggleActions: ToggleAction,
          start: TriggerStart,
        },
        duration: 1,
        ease: "power3.out",
        y: 0,
        stagger: 0.02,
        clearProps,
      }
    );
    showIfPassed(para.anim);
  });
  titles.forEach((title: ParaElement) => {
    if (title.anim) {
      title.anim.progress(1).kill();
      title.split?.revert();
    }
    title.split = new SplitText(title, {
      type: "chars,lines",
      linesClass: "split-line",
    });
    title.anim = gsap.fromTo(
      title.split.chars,
      { autoAlpha: 0, y: 80, rotate: 10 },
      {
        autoAlpha: 1,
        scrollTrigger: {
          trigger: title.parentElement?.parentElement,
          toggleActions: ToggleAction,
          start: TriggerStart,
        },
        duration: 0.8,
        ease: "power2.inOut",
        y: 0,
        rotate: 0,
        stagger: 0.03,
        clearProps,
      }
    );
    showIfPassed(title.anim);
  });
}
