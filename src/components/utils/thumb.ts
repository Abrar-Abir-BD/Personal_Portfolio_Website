import type { SyntheticEvent } from "react";
import { thumbOf } from "../../data/portfolioContent";

// Props for an <img> showing a photo's small copy. Should the copy be missing
// (a new photo before scripts/make-thumbs.py has run), it loads the full one
export const thumbProps = (src: string) => ({
  src: thumbOf(src),
  decoding: "async" as const,
  onError: (e: SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (img.getAttribute("src") !== src) img.src = src;
  },
});
