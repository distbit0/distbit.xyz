"""Build a private preview of every post from a notes folder, without touching the live site or the notes.

Usage (needs autoBlogPost's dependencies, so run it through that project):
    uv run --project /home/pimania/dev/notes-tools/autoBlogPost python _viz-dev/preview_site.py \
        --notes /path/to/notes --out /path/to/output

Each published note goes through autoBlogPost's own formatter and then through kramdown's GFM parser, the converter
Jekyll uses on GitHub Pages. The result is OUT/html/SLUG/index.html in a plain page that imitates the site's text
styles and loads assets/viz/loader.js the way _layouts/page.html does, with this repository's assets beside it. It
does not run Jekyll or the Liquid layouts. Check the result with _viz-dev/check_site.py.
"""

import argparse
import html
import os
import shutil
import subprocess
import sys
from datetime import datetime
from pathlib import Path

AUTO_BLOG_POST_DIR = "/home/pimania/dev/notes-tools/autoBlogPost"
sys.path.insert(0, AUTO_BLOG_POST_DIR)
import frontmatter  # noqa: E402
import main as auto_blog  # noqa: E402
import utils  # noqa: E402

REPO_ROOT = Path(__file__).resolve().parent.parent

PAGE_SHELL = """<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<style>
html {{ font-size: 62.5%; }}
body {{ margin: 0; background: #000; color: #fff; font: 16px "Helvetica Neue", Helvetica, Arial, sans-serif; }}
.wrapper {{ padding: 0 20px; }}
.post {{ max-width: 900px; margin: 60px auto; font-size: 2.1rem; }}
.post p, .post li {{ line-height: 1.65; font-weight: 300; letter-spacing: 0.4px; }}
.post a {{ color: #00ff00; }}
.post code {{ font-size: 0.85em; }}
.post table {{ border-collapse: collapse; font-size: 1.6rem; }}
.post td, .post th {{ border: 1px solid #333; padding: 4px 8px; }}
img, pre {{ max-width: 100%; }}
</style></head>
<body><div class="wrapper"><div class="post">
<h1 class="title">{title}</h1>
{content}
</div></div>
<script src="/assets/viz/loader.js"></script>
</body></html>
"""


def render_markdown(markdown_text):
    result = subprocess.run(
        ["ruby", str(REPO_ROOT / "_viz-dev" / "render_markdown.rb")],
        input=markdown_text, capture_output=True, text=True, check=True,
    )
    return result.stdout


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--notes", required=True)
    parser.add_argument("--out", required=True)
    arguments = parser.parse_args()

    config = utils.getConfig()
    auto_blog.postPostfix = config["blogPostIdentifierPostfix"]
    auto_blog.hiddenPostPostfix = config["hiddenPostPostfix"]
    auto_blog.contactInfo = config["contactInfo"]

    notes_dir = str(Path(arguments.notes).resolve())
    out_dir = Path(arguments.out).resolve()
    posts_dir = out_dir / "posts"
    html_dir = out_dir / "html"
    for directory in (posts_dir, html_dir):
        if directory.exists():
            shutil.rmtree(directory)
        directory.mkdir(parents=True)
    shutil.copytree(REPO_ROOT / "assets", html_dir / "assets")
    # The publisher's blockquote step writes a debug convo.json into the working directory; keep it in the output.
    os.chdir(out_dir)

    note_paths = (
        auto_blog.find_files_containing_string(notes_dir, auto_blog.postPostfix)
        + auto_blog.find_files_containing_string(notes_dir, auto_blog.hiddenPostPostfix)
    )
    all_file_names = [Path(note_path).name for note_path in note_paths]
    for note_path in note_paths:
        post = frontmatter.load(note_path)
        if "date" not in post:
            raise ValueError(f"{note_path} has no date in its front matter, so it has never been published.")
        article_url = post["articleUrl"] if "articleUrl" in post else ""
        publication_name = auto_blog.publication_name_from_article_url(article_url, Path(note_path).name)
        date = datetime.strptime(post["date"], "%Y-%m-%d  %H:%M").date().strftime("%Y-%m-%d")
        post_path = posts_dir / auto_blog.generateBlogPostFileName(publication_name, date)
        shutil.copy(note_path, post_path)
        auto_blog.formatPostContents(str(post_path), all_file_names)

        formatted = frontmatter.load(post_path)
        slug = auto_blog.note_slug(publication_name)
        page_dir = html_dir / slug
        page_dir.mkdir()
        page = PAGE_SHELL.format(title=html.escape(str(formatted.get("title", slug))), content=render_markdown(formatted.content))
        (page_dir / "index.html").write_text(page)
    print(f"converted {len(note_paths)} notes; pages are in {html_dir}")


if __name__ == "__main__":
    main()
