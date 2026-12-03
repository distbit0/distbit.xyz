"""Build one self-contained HTML page that shows every figure, grouped by post, for review before publishing.

Usage:
    python3 _viz-dev/build_gallery.py --posts POSTS_JSON --out OUTPUT_HTML [--intro FILE] [--closing FILE] [--issues FILE]

POSTS_JSON is a list of {"note", "slug", "date", "words", "hidden"} records, one per published note. The page inlines
core.js and every figure file named in _viz-dev/manifest/*.json, so it works without the site. ISSUES is an optional
JSON object mapping a note file name to a list of plain-text points for the author, shown under that post's heading.
"""

import argparse
import html
import json
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
VIZ_DIR = REPO_ROOT / "assets" / "viz"
MANIFEST_DIR = REPO_ROOT / "_viz-dev" / "manifest"

STYLE = """
/* Layout: one reading column on the site's black ground; each post is a section, each figure sits under the words that introduce it. */
:root { color-scheme: dark; --ground: #000000; --ink: #ededed; --muted: #a0a0a0; --rule: #2e2e2e; --accent: #00ff00; --panel: #0b0b0b; }
* { box-sizing: border-box; }
body { background: var(--ground); color: var(--ink); font: 16px/1.6 "Helvetica Neue", Helvetica, Arial, sans-serif;
  padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px)); padding-block: 28px 72px; }
.gallery { max-width: 720px; margin: 0 auto; display: grid; gap: 44px; }
.gallery h1 { font-size: 30px; line-height: 1.2; margin: 0; text-wrap: balance; }
.gallery h2 { font-size: 22px; line-height: 1.3; margin: 0; text-wrap: balance; }
.gallery p { margin: 0; max-width: 66ch; }
.gallery a { color: var(--accent); text-underline-offset: 2px; overflow-wrap: anywhere; }
.gallery a:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.eyebrow { font: 12px/1.4 "Liberation Mono", Menlo, Consolas, monospace; letter-spacing: .08em; text-transform: uppercase; color: var(--muted); }
.intro { display: grid; gap: 14px; }
.facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 8px; }
.fact { border: 1px solid var(--rule); border-radius: 4px; padding: 10px 12px; }
.fact b { display: block; font: 22px/1.3 "Liberation Mono", Menlo, Consolas, monospace; color: var(--accent); font-weight: 400; }
.fact span { font-size: 13px; color: var(--muted); }
.contents { display: grid; gap: 6px; padding: 0; margin: 0; list-style: none; }
.contents li { display: flex; gap: 10px; align-items: baseline; justify-content: space-between; border-top: 1px solid var(--rule); padding-top: 6px; }
.contents .count { font: 12px "Liberation Mono", Menlo, Consolas, monospace; color: var(--muted); white-space: nowrap; }
.post-section { display: grid; gap: 14px; border-top: 1px solid var(--rule); padding-top: 26px; min-width: 0; }
.post-head { display: grid; gap: 6px; }
.placement { font-size: 14px; color: var(--muted); border-left: 2px solid var(--rule); padding-left: 10px; }
.placement q { color: var(--ink); quotes: none; font-style: italic; }
.idea { font-size: 14.5px; }
.figure-slot { min-width: 0; }
.figure-slot .dv { margin: 10px auto 0; }
.issues { border-left: 2px solid #ffb000; padding-left: 12px; display: grid; gap: 6px; font-size: 14.5px; }
.issues ul { margin: 0; padding-left: 18px; display: grid; gap: 6px; }
.decision { border: 1px solid var(--accent); border-radius: 6px; padding: 16px; display: grid; gap: 10px; background: var(--panel); }
"""


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--posts", required=True)
    parser.add_argument("--out", required=True)
    parser.add_argument("--intro", default=None, help="file with HTML for the introduction block, placed under the title")
    parser.add_argument("--closing", default=None, help="file with HTML placed after the last post, for example the decision block")
    parser.add_argument("--issues", default=None, help="JSON object: note file name -> list of points for the author")
    arguments = parser.parse_args()

    posts = {post["note"]: post for post in json.loads(Path(arguments.posts).read_text())}
    manifests = [json.loads(path.read_text()) for path in sorted(MANIFEST_DIR.glob("*.json"))]
    unknown = [manifest["note"] for manifest in manifests if manifest["note"] not in posts]
    if unknown:
        sys.exit(f"Manifests for notes that are not published posts: {unknown}")
    issues = json.loads(Path(arguments.issues).read_text()) if arguments.issues else {}
    unknown_issues = [note for note in issues if note not in posts]
    if unknown_issues:
        sys.exit(f"Issues for notes that are not published posts: {unknown_issues}")
    manifests.sort(key=lambda manifest: posts[manifest["note"]]["date"], reverse=True)

    figure_names = []
    sections = []
    contents = []
    for manifest in manifests:
        post = posts[manifest["note"]]
        slug = post["slug"]
        title = html.escape(manifest["post_title"])
        count = len(manifest["figures"])
        contents.append(
            f'<li><a href="#{slug}">{title}</a><span class="count">{count} figure{"s" if count != 1 else ""}</span></li>'
        )
        blocks = [
            f'<div class="post-head"><div class="eyebrow">{post["date"]} &middot; {post["words"]:,} words'
            f'{" &middot; unlisted" if post["hidden"] else ""}</div>'
            f'<h2>{title}</h2><a href="https://distbit.xyz/{slug}/">https://distbit.xyz/{slug}/</a></div>'
        ]
        if issues.get(manifest["note"]):
            points = "".join(f"<li>{html.escape(point)}</li>" for point in issues[manifest["note"]])
            blocks.append(f'<div class="issues"><div class="eyebrow">Noticed while building, post left unchanged</div><ul>{points}</ul></div>')
        for figure in manifest["figures"]:
            if not (VIZ_DIR / "figures" / f'{figure["name"]}.js').exists():
                sys.exit(f'Manifest {manifest["note"]} names a missing figure file: {figure["name"]}')
            figure_names.append(figure["name"])
            blocks.append(
                f'<div class="figure-slot"><div class="idea">{html.escape(figure["idea"])}</div>'
                f'<div class="placement">Placed after the paragraph that starts <q>{html.escape(figure["after"][:90])}</q></div>'
                f'<div data-viz="{figure["name"]}">Figure {figure["name"]}</div></div>'
            )
        sections.append(f'<section class="post-section" id="{slug}">' + "\n".join(blocks) + "</section>")

    duplicates = {name for name in figure_names if figure_names.count(name) > 1}
    if duplicates:
        sys.exit(f"Figures listed in more than one manifest: {sorted(duplicates)}")

    scripts = ["<script>" + (VIZ_DIR / "core.js").read_text() + "</script>"]
    for name in figure_names:
        source = (VIZ_DIR / "figures" / f"{name}.js").read_text()
        if "</script" in source.lower():
            sys.exit(f"Figure {name} contains a closing script tag and cannot be inlined.")
        scripts.append(f"<script>{source}</script>")

    intro = Path(arguments.intro).read_text() if arguments.intro else ""
    closing = Path(arguments.closing).read_text() if arguments.closing else ""
    page = "\n".join([
        "<!DOCTYPE html>",
        '<html lang="en"><head><meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
        "<title>Blog Figures Preview</title>",
        f"<style>{STYLE}</style>",
        "</head><body>",
        '<div class="gallery">',
        '<header class="intro">',
        '<div class="eyebrow">distbit.xyz &middot; review before publishing</div>',
        "<h1>Interactive figures for every post</h1>",
        intro,
        '<div class="facts">'
        f'<div class="fact"><b>{len(figure_names)}</b><span>figures</span></div>'
        f'<div class="fact"><b>{len(manifests)}</b><span>posts with figures</span></div>'
        f'<div class="fact"><b>{len(posts)}</b><span>published posts</span></div>'
        "</div>",
        '<ul class="contents">' + "\n".join(contents) + "</ul>",
        "</header>",
        "\n".join(sections),
        closing,
        "</div>",
        "\n".join(scripts),
        "</body></html>",
    ])
    Path(arguments.out).write_text(page)
    print(f"wrote {arguments.out}: {len(figure_names)} figures in {len(manifests)} posts, {len(page) // 1024} KB")


if __name__ == "__main__":
    main()
