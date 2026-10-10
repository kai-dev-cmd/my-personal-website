# KZRSMN — personal portfolio

A static HTML/CSS/JavaScript portfolio with a credits-style introduction, a responsive image gallery, category filters, and an image/film viewer.

## Local preview

```sh
python3 tools/serve.py --port 8000
```

Open http://127.0.0.1:8000. The loopback-only server supports video byte ranges for seeking. Stop it with Ctrl+C.

## Update the gallery

Edit `content/works.json` to change selection, titles, descriptions, categories, or order. Keep ids unique and use lowercase letters, numbers, and hyphens. Use `artworks`, `photography`, or `film` as the category and `image` or `video` as the media type. `collection` controls the second filter row: `ink-october-2026`, `posters`, `merch`, `live-gigs`, `stills`, or `short-films`. Artwork `tool` values are `procreate-pocket`, `affinity-by-canva`, or an empty string when unspecified; merch `format` is `stickers` or `cd`. Collection and tool labels live in the builder and `script.js`.

The source folders are `assets/images/Artworks/` and `assets/images/Photography:Films/`. All current compositions are included, with intentional duplicate exports recorded in `content/excluded.json`. The validation command checks that every image/video in these folders is included or documented. Preserve originals; the browser uses safe filenames in the separate `assets/images/portfolio/` directory.

```sh
# Requires Python with Pillow, plus ffmpeg and ffprobe.
python3 tools/build_portfolio.py

# Titles and order only; existing media is reused.
python3 tools/build_portfolio.py --markup-only

# Re-export media after changing conversion options, video crop, or poster time.
python3 tools/build_portfolio.py --force
```

The builder regenerates the marked gallery block in `index.html`, gallery counts, and `assets/portfolio.json`. Edit the bio, email, social links, and software-project links directly in `index.html`. Typography, color, spacing, and breakpoints live in `style.css`.

The checked-in static page is the delivered site: no build step, package installation, or manifest fetch is needed for visitors. Host `index.html`, `style.css`, `script.js`, and the referenced assets on a static host with MP4 byte-range support.

## Validate

```sh
node --check script.js
python3 tools/check_portfolio.py

# With the preview server running, also check HTTP assets and film seeking support.
python3 tools/check_portfolio.py --url http://127.0.0.1:8000
```

Check category, collection, tool, and merch filters; counts and reset behavior; keyboard viewer navigation, Escape/close focus restoration, and native video playback after interaction changes. Check desktop, tablet, mobile, reduced motion, and JavaScript-disabled layouts after style changes.

Design and selection notes: `plans/0.8A-credits-portfolio-overhaul.md` and `plans/0.8A-curation-and-build-notes.md`. Earlier experiments remain in `experiments/`.
