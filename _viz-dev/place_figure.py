"""Insert a figure marker into a note, after the paragraph (line) that starts with the given text.

Usage:
    python3 _viz-dev/place_figure.py NOTE_PATH --after "First words of the paragraph" --name figure-name \
        --text "what the figure shows, as a sentence fragment ending with a full stop."

The marker is one line of HTML. Its text is what readers see where scripts do not run (RSS readers, the gist copy,
the note itself), so it must describe the figure in plain words. The publisher strips any hash sign that follows a
space and rewrites double square brackets, so the text may contain neither.
"""

import argparse
import re
import sys
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("note_path")
    parser.add_argument("--after", required=True, help="text that the target line starts with; must match exactly one line")
    parser.add_argument("--name", required=True, help="figure name, matching assets/viz/figures/NAME.js")
    parser.add_argument("--text", required=True, help="fallback description shown where scripts do not run")
    arguments = parser.parse_args()

    if not re.fullmatch(r"[a-z0-9-]+", arguments.name):
        sys.exit("Figure names use lowercase letters, digits and hyphens only.")
    if "#" in arguments.text or "[[" in arguments.text or "<" in arguments.text:
        sys.exit("The fallback text may not contain a hash sign, double square brackets or HTML.")

    note_path = Path(arguments.note_path)
    lines = note_path.read_text().split("\n")
    marker_start = f'<div data-viz="{arguments.name}">'
    if any(line.startswith(marker_start) for line in lines):
        sys.exit(f"{note_path.name} already has a marker for {arguments.name}.")

    scratchpad_index = next((index for index, line in enumerate(lines) if line.startswith("# -- SCRATCHPAD")), len(lines))
    matches = [index for index, line in enumerate(lines[:scratchpad_index]) if line.startswith(arguments.after)]
    if len(matches) != 1:
        sys.exit(f"--after matched {len(matches)} lines before the scratchpad; it must match exactly one.")
    target = matches[0]

    marker = f"{marker_start}Interactive figure, viewable on distbit.xyz: {arguments.text}</div>"
    insertion = ["", marker]
    if target + 1 < len(lines) and lines[target + 1] != "":
        insertion.append("")
    lines[target + 1:target + 1] = insertion
    note_path.write_text("\n".join(lines))
    print(f"placed {arguments.name} after line {target + 1} of {note_path.name}")


if __name__ == "__main__":
    main()
