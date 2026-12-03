"""Serve a built copy of the site locally and check that every figure on every page mounts without errors.

Usage:
    python3 _viz-dev/check_site.py HTML_DIR [--screenshots DIR]

HTML_DIR is the Jekyll output, for example OUT/html from preview_site.py. For each page that contains a figure marker
it loads the page in headless Chrome and compares the number of markers with the number of mounted figures. It also
reports figure files that no page uses and markers that have no figure file.
"""

import argparse
import functools
import http.server
import re
import subprocess
import sys
import tempfile
import threading
from pathlib import Path


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *unused):
        pass


def serve(html_dir):
    handler = functools.partial(QuietHandler, directory=str(html_dir))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


def run_chrome(arguments, profile_dir):
    command = [
        "google-chrome", "--headless=new", "--disable-gpu", "--no-first-run", "--hide-scrollbars",
        f"--user-data-dir={profile_dir}", "--virtual-time-budget=6000",
    ] + arguments
    return subprocess.run(command, capture_output=True, text=True, timeout=180)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("html_dir")
    parser.add_argument("--screenshots", default=None, help="save a phone-width screenshot of each page with figures here")
    arguments = parser.parse_args()
    html_dir = Path(arguments.html_dir)

    pages = {}
    for page_path in sorted(html_dir.glob("*/index.html")):
        names = re.findall(r'data-viz="([a-z0-9-]+)"', page_path.read_text(errors="ignore"))
        if names:
            pages[page_path.parent.name] = names

    figure_dir = html_dir / "assets" / "viz" / "figures"
    available = {path.stem for path in figure_dir.glob("*.js")}
    used = {name for names in pages.values() for name in names}
    problems = []
    for name in sorted(used - available):
        problems.append(f"marker without a figure file: {name}")
    for name in sorted(available - used):
        problems.append(f"figure file that no page uses: {name}")

    server = serve(html_dir)
    port = server.server_address[1]
    figure_total = 0
    with tempfile.TemporaryDirectory(prefix="dv-site-") as profile_dir:
        for slug, names in pages.items():
            url = f"http://127.0.0.1:{port}/{slug}/"
            dom = run_chrome(["--window-size=412,900", "--dump-dom", url], profile_dir).stdout
            mounted = len(re.findall(r'data-viz-mounted="1"', dom))
            failed = len(re.findall(r'class="dv-error"', dom))
            figure_total += len(names)
            status = "ok" if mounted == len(names) and failed == 0 else "PROBLEM"
            print(f"{status:8s} {slug}: {mounted}/{len(names)} figures mounted, {failed} failed")
            if status != "ok":
                problems.append(f"{slug}: {mounted}/{len(names)} mounted, {failed} failed")
            if arguments.screenshots:
                screenshot_dir = Path(arguments.screenshots)
                screenshot_dir.mkdir(parents=True, exist_ok=True)
                run_chrome(["--window-size=412,5000", f"--screenshot={screenshot_dir / (slug + '.png')}", url], profile_dir)
    server.shutdown()

    print(f"{len(pages)} pages with figures, {figure_total} markers, {len(available)} figure files")
    if problems:
        print("FAIL")
        for problem in problems:
            print(" -", problem)
        sys.exit(1)
    print("PASS")


if __name__ == "__main__":
    main()
