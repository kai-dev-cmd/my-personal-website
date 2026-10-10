"""Check the generated gallery, derivatives, and optional running preview server."""

import argparse
from collections import Counter
from html.parser import HTMLParser
import json
from pathlib import Path
import subprocess
import urllib.request

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.assets = []
        self.images = []
        self.cards = []

    def handle_starttag(self, tag, pairs):
        attrs = dict(pairs)
        if "id" in attrs:
            self.ids.append(attrs["id"])
        if tag == "article" and attrs.get("class") == "work-card":
            self.cards.append(attrs)
        if tag == "img":
            self.images.append(attrs)
        for key in ("src", "href", "data-poster"):
            path = attrs.get(key, "")
            if path and not path.startswith(("#", "http:", "https:", "mailto:")):
                self.assets.append(path)
        if "srcset" in attrs:
            self.assets.extend(item.strip().split()[0] for item in attrs["srcset"].split(","))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", help="Also check HTTP responses and video byte ranges")
    args = parser.parse_args()
    works = json.loads((ROOT / "assets/portfolio.json").read_text())
    source = json.loads((ROOT / "content/works.json").read_text())
    page = Page()
    page.feed((ROOT / "index.html").read_text())
    assert len(page.ids) == len(set(page.ids)), "Duplicate HTML ids"
    assert [w["id"] for w in works] == [w["id"] for w in sorted(source, key=lambda w: w["order"])]
    assert len(page.cards) == len(works) == len(page.images), "Gallery count differs from manifest"
    assert Counter(c["data-category"] for c in page.cards) == Counter(w["category"] for w in works)
    assert Counter(c["data-collection"] for c in page.cards) == Counter(w["collection"] for w in works)
    assert len({w["source"] for w in source}) == len(source), "Source appears more than once"
    included = {w["source"] for w in source}
    excluded = json.loads((ROOT / "content/excluded.json").read_text())
    inventory = {p.relative_to(ROOT).as_posix() for folder in ("Artworks", "Photography:Films")
                 for p in (ROOT / "assets/images" / folder).rglob("*")
                 if p.suffix.lower() in (".jpg", ".jpeg", ".png", ".heic", ".mp4")}
    assert included.isdisjoint(e["source"] for e in excluded), "Excluded file is also included"
    assert inventory == included | {e["source"] for e in excluded}, "Folder inventory differs; add or document new files"
    for entry in excluded:
        assert entry["reason"] and entry["representedBy"] in {w["id"] for w in source}
    for card, work in zip(page.cards, works):
        assert all(card[f"data-{key}"] == work.get(key, "") for key in ("category", "collection", "tool", "format"))
        assert work["category"] in ("artworks", "photography", "film")
        assert (work["type"] == "video") == (work["category"] == "film")
    for index, image in enumerate(page.images):
        assert image.get("alt") and image.get("srcset") and image.get("sizes")
        assert image["loading"] == ("eager" if index < 3 else "lazy")
        assert int(image["width"]) > 0 and int(image["height"]) > 0
    for work in works:
        assert (ROOT / work["source"]).is_file(), "Original is missing"
        images = work["thumbnails"] + ([work["poster"]] if work["type"] == "video" else [work["viewer"]])
        for asset in images:
            with Image.open(ROOT / asset["path"]) as image:
                assert image.size == (asset["width"], asset["height"]), "Derivative dimensions differ"
        if work["type"] == "video":
            path = ROOT / work["viewer"]["path"]
            info = json.loads(subprocess.check_output([
                "ffprobe", "-v", "quiet", "-show_streams", "-show_format", "-of", "json", str(path)
            ]))
            video = next(s for s in info["streams"] if s["codec_type"] == "video")
            assert video["codec_name"] == "h264" and video["pix_fmt"] == "yuv420p"
            assert abs(float(info["format"]["duration"]) - work["duration"]) < .2
            assert (video["width"], video["height"]) == (work["viewer"]["width"], work["viewer"]["height"])
            if args.url:
                request = urllib.request.Request(args.url.rstrip("/") + "/" + work["viewer"]["path"], headers={"Range": "bytes=0-1023"})
                with urllib.request.urlopen(request) as response:
                    assert response.status == 206 and len(response.read()) == 1024, "Video ranges failed"
    for path in set(page.assets):
        assert (ROOT / path).is_file(), f"Missing linked asset: {path}"
        if args.url:
            request = urllib.request.Request(args.url.rstrip("/") + "/" + path, method="HEAD")
            with urllib.request.urlopen(request) as response:
                assert response.status == 200
    print(f"PASS: {len(works)} works, category membership, image dimensions, direct-media fallbacks, and film formats.")
    if args.url:
        print(f"PASS: {len(set(page.assets))} linked assets served successfully; all films support byte ranges.")


if __name__ == "__main__":
    main()
