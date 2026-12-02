"""Build a private copy of the whole site from a notes folder, without touching the live site or the notes.

Usage (needs autoBlogPost's dependencies, so run it through that project):
    uv run --project /home/pimania/dev/notes-tools/autoBlogPost python _viz-dev/preview_site.py \
        --notes /path/to/notes --out /path/to/output

It copies this repository to OUT/site, regenerates OUT/site/_posts from the notes with autoBlogPost's own formatter,
and runs Jekyll into OUT/html. Then check the result with _viz-dev/check_site.py.
"""

import argparse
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


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--notes", required=True)
    parser.add_argument("--out", required=True)
    arguments = parser.parse_args()

    config = utils.getConfig()
    auto_blog.postPostfix = config["blogPostIdentifierPostfix"]
    auto_blog.hiddenPostPostfix = config["hiddenPostPostfix"]
    auto_blog.contactInfo = config["contactInfo"]

    out_dir = Path(arguments.out)
    site_dir = out_dir / "site"
    html_dir = out_dir / "html"
    if site_dir.exists():
        shutil.rmtree(site_dir)
    shutil.copytree(REPO_ROOT, site_dir, ignore=shutil.ignore_patterns(".git", "_site", "_posts", ".jekyll-cache", "nohup.out"))
    posts_dir = site_dir / "_posts"
    posts_dir.mkdir()

    note_paths = (
        auto_blog.find_files_containing_string(arguments.notes, auto_blog.postPostfix)
        + auto_blog.find_files_containing_string(arguments.notes, auto_blog.hiddenPostPostfix)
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
    print(f"converted {len(note_paths)} notes into {posts_dir}")

    environment = dict(os.environ, BUNDLE_GEMFILE=str(REPO_ROOT / "Gemfile"))
    subprocess.run(
        ["bundle", "exec", "jekyll", "build", "--source", str(site_dir), "--destination", str(html_dir)],
        check=True, env=environment,
    )
    print(f"built {html_dir}")


if __name__ == "__main__":
    main()
