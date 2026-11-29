import { expect, test } from "vitest";
import { awards, projects, thumbOf } from "./portfolioContent";

// Cards and photo grids load each photo's small copy (thumbOf). A photo added
// to projects.json or awards.json needs one too: run
//   python scripts/make-thumbs.py
// Only the file names are listed here; nothing is loaded
const thumbs = new Set(
  Object.keys(import.meta.glob("/public/images/**/thumb/*")).map((file) =>
    file.replace(/^\/public/, "")
  )
);

test("thumbOf puts the photo in a thumb folder beside it", () => {
  expect(thumbOf("/images/projects/monando/team.webp")).toBe(
    "/images/projects/monando/thumb/team.webp"
  );
  expect(thumbOf("/images/projects/soil.webp")).toBe("/images/projects/thumb/soil.webp");
});

test("every project and award photo has its small copy", () => {
  const photos = [
    ...projects.map((p) => p.image),
    ...projects.flatMap((p) =>
      (p.sections ?? []).flatMap((s) => (s.images ?? []).map((i) => i.src))
    ),
    ...awards.map((a) => a.image),
  ].filter(Boolean);
  expect(photos.length).toBeGreaterThan(0);
  const missing = photos.filter((src) => !thumbs.has(thumbOf(src)));
  expect(missing, "run: python scripts/make-thumbs.py").toEqual([]);
});
