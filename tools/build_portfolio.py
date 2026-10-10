"""Prepare portfolio media and regenerate the static gallery from content/works.json.

Requires Pillow and ffmpeg/ffprobe. Originals are never modified.
Run with --markup-only after editing titles/order; --force rebuilds all derivatives.
"""

import argparse
import html
import io
import json
from pathlib import Path
import re
import subprocess

from PIL import Image, ImageCms, ImageOps

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "assets/images/portfolio"
SIZES = "(max-width: 639px) calc(100vw - 32px), (max-width: 999px) calc((100vw - 64px) / 2), (max-width: 1440px) calc((100vw - 128px) / 3), 438px"
COLLECTION_LABELS = {
    "ink-october-2026": "Ink October 2026", "posters": "Posters", "merch": "Merch",
    "live-gigs": "Live gigs", "stills": "Stills", "short-films": "Short films"
}
TOOL_LABELS = {"procreate-pocket": "Procreate Pocket", "affinity-by-canva": "Affinity by Canva"}


def relative(path):
    return path.relative_to(ROOT).as_posix()


def fresh(path, source, force):
    return not force and path.exists() and path.stat().st_mtime >= source.stat().st_mtime


def command(args):
    subprocess.run(args, check=True)


def web_image(path):
    with Image.open(path) as source:
        image = ImageOps.exif_transpose(source)
        profile = source.info.get("icc_profile")
        if profile:
            image = ImageCms.profileToProfile(
                image, ImageCms.ImageCmsProfile(io.BytesIO(profile)),
                ImageCms.createProfile("sRGB"), outputMode="RGBA" if image.mode == "RGBA" else "RGB"
            )
        else:
            image = image.convert("RGBA" if image.mode == "RGBA" else "RGB")
        if image.mode == "RGBA" and image.getextrema()[3] == (255, 255):
            image = image.convert("RGB")
        return image.copy()


def export_image(image, path, box):
    derivative = image.copy()
    derivative.thumbnail(box, Image.Resampling.LANCZOS)
    # Keep fine lettering and the grain in the artwork; do not upscale originals.
    derivative.save(path, "WEBP", quality=88, method=6)
    return {"path": relative(path), "width": derivative.width, "height": derivative.height}


def prepare(work, force):
    source = ROOT / work["source"]
    assert source.is_file(), f"Missing original: {source}"
    slug = work["id"]
    result = dict(work)
    if work["type"] == "video":
        video_path = OUTPUT / f"{slug}.mp4"
        if not fresh(video_path, source, force):
            # Remove only the confirmed black export padding; the film frame is intact.
            command(["ffmpeg", "-v", "error", "-y", "-i", str(source),
                     "-map", "0:v:0", "-map", "0:a?", "-vf", f"crop={work['crop']}",
                     "-c:v", "libx264", "-preset", "medium", "-crf", "21",
                     "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", str(video_path)])
        poster = OUTPUT / f"{slug}-poster.png"
        if not fresh(poster, video_path, force):
            command(["ffmpeg", "-v", "error", "-y", "-ss", str(work["posterTime"]),
                     "-i", str(video_path), "-frames:v", "1", "-update", "1", str(poster)])
        image = web_image(poster)
        info = json.loads(subprocess.check_output([
            "ffprobe", "-v", "quiet", "-show_format", "-show_streams", "-of", "json", str(source)
        ]))
        stream = next(s for s in info["streams"] if s["codec_type"] == "video")
        result["sourceDimensions"] = {"width": stream["width"], "height": stream["height"]}
        result["duration"] = round(float(info["format"]["duration"]), 2)
        result["viewer"] = {"path": relative(video_path), "width": image.width, "height": image.height}
        image_source = poster
    else:
        image = web_image(source)
        result["sourceDimensions"] = {"width": image.width, "height": image.height}
        image_source = source

    result["thumbnails"] = []
    for width in (480, 960):
        path = OUTPUT / f"{slug}-{width}.webp"
        if not fresh(path, image_source, force):
            item = export_image(image, path, (width, round(width * image.height / image.width)))
        else:
            with Image.open(path) as existing:
                item = {"path": relative(path), "width": existing.width, "height": existing.height}
        result["thumbnails"].append(item)

    path = OUTPUT / f"{slug}-full.webp"
    if not fresh(path, image_source, force):
        full = export_image(image, path, (1600, 2000))
    else:
        with Image.open(path) as existing:
            full = {"path": relative(path), "width": existing.width, "height": existing.height}
    if work["type"] == "video":
        result["poster"] = full
    else:
        result["viewer"] = full
    return result


def card_markup(work, index):
    escape = html.escape
    small, large = work["thumbnails"]
    srcset = ", ".join(f"{t['path']} {t['width']}w" for t in work["thumbnails"])
    loading = "eager" if index < 3 else "lazy"
    priority = ' fetchpriority="high"' if index == 0 else ""
    poster = f' data-poster="{escape(work["poster"]["path"])}"' if work["type"] == "video" else ""
    medium = COLLECTION_LABELS[work["collection"]]
    detail = TOOL_LABELS.get(work.get("tool"), "")
    if work.get("format"):
        detail = "CD" if work["format"] == "cd" else "Stickers"
    label = " · ".join(item for item in (medium, detail) if item)
    if work["type"] == "video":
        seconds = round(work["duration"])
        medium = f'<span class="film-marker" aria-hidden="true">▷</span> Film / {seconds // 60:02d}:{seconds % 60:02d}'
    return f'''                <article class="work-card" data-category="{escape(work['category'])}" data-collection="{escape(work['collection'])}" data-tool="{escape(work.get('tool', ''))}" data-format="{escape(work.get('format', ''))}" data-label="{escape(label)}" id="work-{escape(work['id'])}">
                    <a class="work-link" href="{escape(work['viewer']['path'])}" data-type="{escape(work['type'])}"{poster} aria-label="View {escape(work['title'])}">
                        <figure>
                            <div class="work-image">
                                <img src="{escape(small['path'])}" srcset="{escape(srcset)}"
                                     sizes="{SIZES}" width="{large['width']}" height="{large['height']}"
                                     alt="{escape(work['alt'])}" loading="{loading}" decoding="async"{priority}>
                            </div>
                            <figcaption class="work-caption">
                                <h3>{escape(work['title'])}</h3>
                                <span class="work-medium">{medium}</span>
                            </figcaption>
                        </figure>
                    </a>
                </article>'''


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--markup-only", action="store_true")
    args = parser.parse_args()
    works = sorted(json.loads((ROOT / "content/works.json").read_text()), key=lambda w: w["order"])
    assert len({w["id"] for w in works}) == len(works), "Work ids must be unique"
    assert all(re.fullmatch(r"[a-z0-9-]+", w["id"]) for w in works), "Use safe work ids"
    OUTPUT.mkdir(parents=True, exist_ok=True)
    manifest_path = ROOT / "assets/portfolio.json"
    if args.markup_only:
        prepared = {w["id"]: w for w in json.loads(manifest_path.read_text())}
        for work in works:
            assert work["source"] == prepared[work["id"]]["source"], "Source changed; rebuild media"
        output = [dict(prepared[w["id"]], **w) for w in works]
    else:
        output = []
        for work in works:
            output.append(prepare(work, args.force))
            print(f"Prepared {work['id']}", flush=True)
    manifest_path.write_text(json.dumps(output, indent=2, ensure_ascii=False) + "\n")
    path = ROOT / "index.html"
    page = path.read_text()
    start, end = "<!-- portfolio:start -->", "<!-- portfolio:end -->"
    assert page.count(start) == page.count(end) == 1, "Expected one gallery marker pair"
    gallery = "\n" + "\n".join(card_markup(w, i) for i, w in enumerate(output)) + "\n                "
    before, remainder = page.split(start)
    _, after = remainder.split(end)
    page = before + start + gallery + end + after
    page = re.sub(r'(<span class="work-total" aria-hidden="true">)/ \d+(</span>)',
                  lambda m: m[1] + f"/ {len(works):02d}" + m[2], page)
    page = re.sub(r'(<p class="gallery-summary" id="gallery-summary">).*?(</p>)',
                  lambda m: m[1] + f"{len(works)} works" + m[2], page)
    for category in ("all", "artworks", "photography", "film"):
        count = len(works) if category == "all" else sum(w["category"] == category for w in works)
        pattern = rf'(<span data-count="{category}" aria-hidden="true">)\d+(</span>)'
        page = re.sub(pattern, lambda m: m[1] + f"{count:02d}" + m[2], page)
    path.write_text(page)
    print(f"Built static gallery: {len(works)} works; originals preserved.")


if __name__ == "__main__":
    main()
