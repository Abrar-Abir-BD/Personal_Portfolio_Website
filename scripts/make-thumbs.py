"""Makes the small copies of project and award photos used by cards and grids.

Each photo in projects.json (its card image and every photo on its page) and
awards.json gets a copy in a "thumb" folder beside it, sized for where it is
shown at twice the screen's resolution:

    /images/projects/monando/team.webp -> /images/projects/monando/thumb/team.webp

The site loads these in cards and photo grids (thumbOf in portfolioContent.ts)
and keeps the full photo for the viewer and page heroes. Run this after adding
or replacing a photo; existing copies newer than their photo are skipped.

    python scripts/make-thumbs.py

Needs Pillow (pip install Pillow).
"""

import json
import os
import shutil
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBLIC = os.path.join(ROOT, "public")
CONTENT = os.path.join(ROOT, "src", "data", "content")

# Largest size (width, height) each kind of photo is shown at, doubled
CARD = (800, 800)  # project cards and related-project tiles
GALLERY = (1000, 600)  # photo rows on a project's page (at most 240px tall)
AWARD = (800, 600)  # award cards (2:1, about 400px wide)


def load(name):
    with open(os.path.join(CONTENT, name), encoding="utf-8") as f:
        return json.load(f)


def wanted():
    """Every photo that needs a small copy, with the box it must fit."""
    boxes = {}

    def add(src, box):
        if not src:
            return
        w, h = boxes.get(src, (0, 0))
        boxes[src] = (max(w, box[0]), max(h, box[1]))

    for project in load("projects.json"):
        add(project.get("image"), CARD)
        for section in project.get("sections") or []:
            for image in section.get("images") or []:
                add(image.get("src"), GALLERY)
    for award in load("awards.json"):
        add(award.get("image"), AWARD)
    return boxes


def thumb_path(src):
    folder, name = os.path.split(src.lstrip("/"))
    return os.path.join(PUBLIC, folder, "thumb", name)


def main():
    made = skipped = 0
    missing = []
    for src, box in sorted(wanted().items()):
        source = os.path.join(PUBLIC, src.lstrip("/"))
        target = thumb_path(src)
        if not os.path.exists(source):
            missing.append(src)
            continue
        if os.path.exists(target) and os.path.getmtime(target) >= os.path.getmtime(source):
            skipped += 1
            continue
        os.makedirs(os.path.dirname(target), exist_ok=True)
        with Image.open(source) as im:
            if im.width <= box[0] and im.height <= box[1]:
                # Already small enough: the same file
                shutil.copyfile(source, target)
            else:
                copy = im.copy()
                copy.thumbnail(box, Image.LANCZOS)
                options = {"quality": 82, "method": 6} if target.endswith(".webp") else {"quality": 85}
                copy.save(target, **options)
        made += 1
        print(f"  {src} -> {os.path.relpath(target, PUBLIC)}")
    print(f"{made} made, {skipped} already up to date")
    if missing:
        print("Photos named in the content files but not in public/:", *missing, sep="\n  ")
        sys.exit(1)


if __name__ == "__main__":
    main()
