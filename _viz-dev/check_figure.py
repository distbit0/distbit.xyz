"""Render one or more figures in a page that imitates a distbit.xyz post, then report errors and save screenshots.

Usage:
    python3 _viz-dev/check_figure.py FIGURE_NAME [FIGURE_NAME ...] [--set control=value ...] [--out DIR]

For each figure it loads assets/viz/core.js and assets/viz/figures/FIGURE_NAME.js, mounts the figure, and checks that
it mounted, raised no script errors and does not make the page scroll sideways. It saves a phone-width and a
desktop-width screenshot. --set changes a control before the screenshot: a slider or checkbox by its control id, a
choice or stepper by its control id and the button's value (stepper values are "next" and "back").
"""

import argparse
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
VIZ_DIR = REPO_ROOT / "assets" / "viz"

PAGE_TEMPLATE = """<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
html {{ font-size: 62.5%; }}
body {{ margin: 0; background: #000; color: #fff; font: 16px "Helvetica Neue", Helvetica, Arial, sans-serif; }}
.wrapper {{ padding: 0 20px; }}
.post {{ max-width: 900px; margin: 30px auto; font-size: 2.1rem; }}
.post > p {{ line-height: 1.65; font-weight: 300; margin-bottom: 20px; letter-spacing: 0.4px; }}
</style></head>
<body><div class="wrapper"><div class="post">
<p>Paragraph before the figure, set in the post's own text style so the figure can be judged in context.</p>
{hosts}
<p>Paragraph after the figure.</p>
</div></div>
<script>
window.dvErrors = [];
window.addEventListener("error", function (event) {{ window.dvErrors.push(String(event.message)); }});
</script>
<script>{core}</script>
{figure_scripts}
<script>
(function () {{
    var settings = {settings};
    settings.forEach(function (setting) {{
        var input = document.querySelector('input[id$="-' + setting.control + '"]');
        if (input) {{
            if (input.type === "checkbox") {{
                input.checked = setting.value === "true";
                input.dispatchEvent(new Event("change"));
            }} else {{
                input.value = setting.value;
                input.dispatchEvent(new Event("input"));
            }}
            return;
        }}
        var button = document.querySelector('[data-control="' + setting.control + '"] button[data-value="' + setting.value + '"]');
        if (button) {{ button.click(); return; }}
        window.dvErrors.push("No control matches --set " + setting.control + "=" + setting.value);
    }});
    var report = {{
        errors: window.dvErrors,
        failed: document.querySelectorAll(".dv-error").length,
        mounted: document.querySelectorAll("[data-viz-mounted]").length,
        expected: document.querySelectorAll("[data-viz]").length,
        overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        pageHeight: document.documentElement.scrollHeight
    }};
    var holder = document.createElement("pre");
    holder.id = "dv-report";
    holder.hidden = true;
    holder.textContent = JSON.stringify(report);
    document.body.appendChild(holder);
}})();
</script>
</body></html>
"""


def run_chrome(arguments, profile_dir):
    command = [
        "google-chrome", "--headless=new", "--disable-gpu", "--no-first-run", "--hide-scrollbars",
        f"--user-data-dir={profile_dir}", "--virtual-time-budget=3000",
    ] + arguments
    return subprocess.run(command, capture_output=True, text=True, timeout=120)


def read_report(page_path, width, profile_dir):
    result = run_chrome([f"--window-size={width},900", "--dump-dom", page_path.as_uri()], profile_dir)
    match = re.search(r'<pre id="dv-report"[^>]*>(.*?)</pre>', result.stdout, re.S)
    if not match:
        raise RuntimeError(f"No report found in the rendered page at width {width}. Chrome said: {result.stderr[-400:]}")
    text = match.group(1).replace("&quot;", '"').replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">")
    return json.loads(text)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("figures", nargs="+", help="figure names, matching assets/viz/figures/NAME.js")
    parser.add_argument("--set", action="append", default=[], metavar="CONTROL=VALUE", dest="settings")
    parser.add_argument("--out", default=None, help="directory for the test page and screenshots")
    arguments = parser.parse_args()

    out_dir = Path(arguments.out) if arguments.out else Path(tempfile.mkdtemp(prefix="dv-check-"))
    out_dir.mkdir(parents=True, exist_ok=True)

    figure_scripts = []
    hosts = []
    for name in arguments.figures:
        figure_path = VIZ_DIR / "figures" / f"{name}.js"
        if not figure_path.exists():
            sys.exit(f"Missing figure file: {figure_path}")
        figure_scripts.append(f"<script>{figure_path.read_text()}</script>")
        hosts.append(f'<div data-viz="{name}">Fallback text for {name}.</div>')

    settings = []
    for setting in arguments.settings:
        control, _, value = setting.partition("=")
        settings.append({"control": control, "value": value})

    page = PAGE_TEMPLATE.format(
        hosts="\n".join(hosts),
        core=(VIZ_DIR / "core.js").read_text(),
        figure_scripts="\n".join(figure_scripts),
        settings=json.dumps(settings),
    )
    tag = "-".join(arguments.figures)[:80]
    page_path = out_dir / f"{tag}.html"
    page_path.write_text(page)

    problems = []
    with tempfile.TemporaryDirectory(prefix="dv-chrome-") as profile_dir:
        for label, width in (("phone", 412), ("desktop", 1100)):
            report = read_report(page_path, width, profile_dir)
            if report["errors"]:
                problems.append(f"{label}: script errors: {report['errors']}")
            if report["failed"]:
                problems.append(f"{label}: {report['failed']} figure(s) showed the failure message")
            if report["mounted"] != report["expected"]:
                problems.append(f"{label}: mounted {report['mounted']} of {report['expected']} figures")
            if report["overflow"]:
                problems.append(f"{label}: page scrolls sideways ({report['scrollWidth']}px content in {report['innerWidth']}px)")
            height = min(int(report["pageHeight"]) + 20, 6000)
            screenshot_path = out_dir / f"{tag}-{label}.png"
            run_chrome([f"--window-size={width},{height}", f"--screenshot={screenshot_path}", page_path.as_uri()], profile_dir)
            print(f"screenshot {label}: {screenshot_path}")

    if problems:
        print("FAIL")
        for problem in problems:
            print(" -", problem)
        sys.exit(1)
    print("PASS")


if __name__ == "__main__":
    main()
