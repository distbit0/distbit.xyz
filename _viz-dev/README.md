# Interactive figures for distbit.xyz posts

Posts can embed interactive figures that show a mechanism the prose has to work hard to convey. This folder holds the
tools and rules for making them. It starts with an underscore so Jekyll does not publish it.

## How a figure reaches a post

- A figure is one file, `assets/viz/figures/NAME.js`, that calls `DistbitViz.register("NAME", render)`.
- A post shows it with a one-line marker in the note:
  `<div data-viz="NAME">Interactive figure, viewable on distbit.xyz: what it shows.</div>`
- `assets/viz/loader.js`, included by `_layouts/page.html`, finds the markers on a page and loads
  `assets/viz/core.js` (shared helpers and styles) and each named figure file.

Figure code lives here and not in the notes for three reasons. The publisher (autoBlogPost) strips any word that
starts with a hash sign after a space, rewrites double square brackets and appends two spaces to every line, all of
which corrupt inline scripts and styles. The site's layout compresses HTML. And the notes stay readable prose: the
marker's text is what a reader sees wherever scripts do not run (RSS readers, the gist copy, the note itself).

## What a figure must do

1. **One figure, one idea.** Pick something the post's prose struggles to carry: a mechanism, a trade-off, a
   comparison whose result is not obvious. State the idea in the file's header comment. If you cannot say in one
   sentence what the reader should notice, do not build the figure.
2. **Build it from the post.** Use the post's own example, numbers, variable names and terms, so the reader recognises
   the paragraph they just read. Where the post has a worked example, the default control values reproduce it.
3. **Make the interaction reveal the mechanism.** A control is the quantity the argument turns on. Use one to three
   controls and no control that is there only to be moved.
4. **Explain the current state in a sentence.** `figure.message()` holds a sentence that updates with the controls and
   says what the numbers mean. This sentence does most of the teaching.
5. **Be exact and say what is assumed.** A figure is an illustrative model. Put its assumptions and what it leaves out
   in `figure.note()`. Never present invented numbers as observed data, and never draw a made-up price history as if
   it were a real market. Check every formula with an independent calculation before trusting the figure.
6. **Leave the post's argument alone.** Adding a figure means adding its marker, nothing else. If building a figure
   exposes an error or an ambiguity in the post, report it to the author; do not fix it or draw around it.
7. **Do not pad.** One figure for a short post, two to four for a long one. Skip ideas that prose already makes easy.
8. **Design for a phone.** Keep the drawing about 380 units wide with text of 11 units or more. The page must never
   scroll sideways. `core.js` supplies touch-sized controls.
9. **Write plainly.** The title states the takeaway, the lede says what to try, and labels use the post's terms.

## Writing a figure

```js
/* Post: note-file-name. Idea: one sentence. */
DistbitViz.register("post-key-idea", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;

    figure.title("The takeaway, as a statement");
    figure.lede("What to try.");
    var probability = figure.slider({ id: "probability", label: "probability_a", min: 0, max: 100, step: 1, value: 40,
        format: function (value) { return value + "%"; } });
    var plot = figure.plot({ width: 380, height: 230, label: "What the drawing shows" });
    var message = figure.message();
    var stats = figure.stats();

    figure.draw(function () {
        plot.clear();
        /* read control values, compute, draw, then set the message and stats */
    });

    figure.note("Assumptions and what the model leaves out.");
});
```

Elements appear in the order they are created. `figure.draw(callback)` registers the redraw function; it runs once
after `render` returns and again whenever a control changes.

### `figure`

- `title(text)`, `lede(text)`, `note(text)`: text blocks.
- `slider({ id, label, min, max, step, value, format })` returns `{ value, set(value) }`.
- `choice({ id, label, options: [{ value, label }], value })`: a row of buttons, one selected. Returns `{ value, set }`.
- `toggle({ id, label, value })`: a checkbox. Returns `{ value }`.
- `stepper({ id, labels: [text per step], value })`: Back and Next buttons through named steps. Returns `{ value, set }`.
- `button(label, handler)`: a plain button; the figure redraws after the handler.
- `controls()`: starts a new block of controls lower down.
- `plot({ width, height, margin, label })`: an SVG drawing surface, described below.
- `stats()` returns `{ set([{ label, value, tone }]) }`: number tiles. Tones: `good`, `bad`, `accent`, `warn`, `muted`.
- `message()` returns `{ set(text) }`: the sentence that explains the current state.
- `legend([{ label, color, dash }])`.
- `block(className)`: an empty container for custom HTML. Use class `dv-table` on a table and wrap a wide one in a
  `dv-scroll` block.

### `plot`

Call `plot.clear()` at the start of each redraw.

- Data coordinates: `domain([xMin, xMax], [yMin, yMax])`, then `axes({ xTicks, yTicks, xFormat, yFormat, xLabel,
  yLabel, grid })`, `line(points, style)`, `area(points, baseline, style)`, `dot(x, y, style)`, `label(x, y, text,
  style)`, `hline(y, style)`, `vline(x, style)`, `rect(x0, y0, x1, y1, style)`. `points` is an array of `[x, y]`.
  `px(x)` and `py(y)` convert to drawing units.
- Drawing units (the viewBox, origin top left), for diagrams: `el(tag, attributes, text)`, `text(x, y, content,
  style)`, `textBlock(x, y, content, { width })`, `box(x, y, width, height, content, style)`, `arrow(x1, y1, x2, y2,
  style)`.
- Styles: `color`, `width`, `dash`, `opacity`, `radius`, `hollow` for marks; `anchor` (`start`, `middle`, `end`),
  `color`, `size`, `weight`, `mono`, and `dx`, `dy` offsets for text.

### `DistbitViz`

- `colors`: `green` (the site accent), `cyan`, `amber`, `pink`, `violet` for series; `red` for losses, attacks and
  errors; `ink`, `strong`, `muted`, `faint`, `grid`, `line` for text and rules. Never rely on colour alone: label
  series directly or vary the dash.
- `format.money(value, digits)`, `format.signedMoney`, `format.percent(fraction, digits)`, `format.number`.
- `clamp(value, minimum, maximum)`, `range(start, stop, count)`, `html(tag, className, text)`, `svg(tag, attributes)`.

The site sets `html { font-size: 62.5% }`, so do not use `rem` in figure styles. Use the helpers above and avoid new
CSS where possible.

## Steps

1. Read the note and decide which ideas deserve a figure.
2. Write each figure file. Name it `POSTKEY-IDEA` in lowercase letters, digits and hyphens, where POSTKEY is a short
   key for the post, so names never collide across posts.
3. Test it: `python3 _viz-dev/check_figure.py NAME --out SOME_DIR`. It must print PASS. Open both screenshots and
   read them: nothing clipped, overlapping or unreadable at phone width. Test other states with
   `--set CONTROL_ID=VALUE` (for a choice or stepper, the button's value; steppers use `next` and `back`).
4. Check the numbers the figure shows against an independent calculation, and against the post.
5. Place the marker: `python3 _viz-dev/place_figure.py NOTE --after "Start of the paragraph" --name NAME --text
   "what it shows."` The marker goes on its own line straight after the paragraph that introduces the idea, never
   inside a list, a blockquote or the scratchpad.
6. Record the post's figures in `_viz-dev/manifest/NOTE-SLUG.json` (see the existing files).
7. Before publishing, build every post privately with `preview_site.py` and run `check_site.py` on the result. The
   preview runs the publisher's formatter and kramdown, not Jekyll's layouts, so also open one live post after
   publishing.

## Publishing

- The hourly autoBlogPost job copies every tagged top-level note into `_posts` and pushes this repository's main
  checkout. A marker added to a live note is public within the hour, and so is any file written into the main
  checkout. Work on figures in a separate worktree and branch of this repository, and on branch copies of the notes,
  until the author approves publication.
- A marker whose figure file is missing shows only its fallback text, so merge the figure files before the markers
  go live.
