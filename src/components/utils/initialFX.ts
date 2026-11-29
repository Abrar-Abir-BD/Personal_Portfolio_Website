import { SplitText } from "gsap/SplitText";
import gsap from "gsap";
import { scrollToSection, smoother } from "../Navbar";
import { isAway, onAwayChange } from "../../router";
import { prefersReducedMotion } from "./reducedMotion";

export function initialFX() {
  document.body.style.overflowY = "auto";
  smoother?.paused(false);
  // Arriving from a project page (/#projects): jump back to that section
  if (window.location.hash) {
    const target = window.location.hash;
    setTimeout(() => {
      if (document.querySelector(target)) {
        scrollToSection(target, false);
      }
    }, 100);
  }
  document.getElementsByTagName("main")[0].classList.add("main-active");

  // Reduced motion: no intro, and the first role stays put (the roles are
  // stacked, so the rest are hidden rather than rotated in)
  if (prefersReducedMotion()) {
    gsap.set(gsap.utils.toArray(".landing-role").slice(1), {
      visibility: "hidden",
    });
    return;
  }

  const landingText = new SplitText(
    [".landing-info h3", ".landing-intro h2", ".landing-intro h1"],
    {
      type: "chars,lines",
      linesClass: "split-line",
    }
  );
  gsap.fromTo(
    landingText.chars,
    { opacity: 0, y: 40 },
    {
      opacity: 1,
      duration: 1,
      ease: "power3.out",
      y: 0,
      stagger: 0.02,
      delay: 0.2,
      // Played once: done, the letters drop what it left on them. Each
      // letter's leftover transform was more work on every scroll frame
      clearProps: "transform,opacity",
    }
  );

  const TextProps = { type: "chars,lines", linesClass: "split-h2" };

  const split = (selector: string) =>
    gsap.utils
      .toArray<HTMLElement>(selector)
      .map((el) => new SplitText(el, TextProps));
  const roles = split(".landing-role");
  // Every role but the first waits below the line, hidden, until its turn
  roles.slice(1).forEach((word) => {
    gsap.set(word.chars, { yPercent: 110 });
    gsap.set(word.elements, { visibility: "hidden" });
  });

  gsap.fromTo(
    roles[0].chars,
    { opacity: 0, y: 40 },
    {
      opacity: 1,
      duration: 1,
      ease: "power3.out",
      y: 0,
      stagger: 0.02,
      delay: 0.2,
      clearProps: "transform,opacity",
    }
  );

  gsap.fromTo(
    [".header", ".icons-section"],
    { opacity: 0 },
    {
      opacity: 1,
      duration: 1.2,
      ease: "power1.inOut",
      delay: 0.1,
    }
  );

  rotateRoles(roles);
}

// Cycles through every role: each one holds, then slides up and out while
// the next slides up into place. Loops back to the first after the last.
function rotateRoles(words: SplitText[]) {
  if (words.length < 2) return;
  const hold = 4;
  const swap = 1.2;
  const stagger = 0.1;
  const tween = {
    duration: swap,
    ease: "power3.inOut",
    stagger,
    immediateRender: false,
  };
  const tl = gsap.timeline({ repeat: -1 });
  words.forEach((word, k) => {
    const next = words[(k + 1) % words.length];
    const at = hold + k * (hold + swap + 1);
    // Out of sight once its last letter has gone: hidden, so the waiting
    // roles cost nothing to draw
    const gone = at + swap + stagger * (word.chars.length - 1);
    tl.set(next.elements, { visibility: "visible" }, at)
      .fromTo(word.chars, { yPercent: 0 }, { yPercent: -110, ...tween }, at)
      .fromTo(next.chars, { yPercent: 110 }, { yPercent: 0, ...tween }, at)
      .set(word.elements, { visibility: "hidden" }, gone);
  });

  // Only runs while it can be seen. It used to run forever, scrolled away or
  // under a project page, and each swap moved dozens of letters inside the
  // page the smooth scroller carries, so every scroll frame had extra work
  const box = words[0].elements[0]?.parentElement;
  let onScreen = true;
  const update = () => {
    if (onScreen && !isAway()) tl.resume();
    else tl.pause();
  };
  if (box && "IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      update();
    }).observe(box);
  }
  onAwayChange(update);
}
