/* Post: use-of-zettelkasten-for-agent-memory. Idea: when links between ideas carry meaning, the agent can read the
   link meanings and open only the note that fits the task; when links only say that two ideas are connected, it has
   to open the linked notes one by one to learn how each relates. */
DistbitViz.register("zettel-semantic-links", function (figure) {
    "use strict";
    var colors = DistbitViz.colors;

    /* The notes linked from the current idea, in the order the links are listed, with each link's meaning. */
    var LINKS = [
        { note: "note 1", meaning: "supports" },
        { note: "note 2", meaning: "is an example of" },
        { note: "note 3", meaning: "is applied in" },
        { note: "note 4", meaning: "contradicts" },
        { note: "note 5", meaning: "depends on" }
    ];
    var NEEDS = {
        against: { meaning: "contradicts", phrase: "evidence against the current idea" },
        example: { meaning: "is an example of", phrase: "an example of the current idea" },
        depends: { meaning: "depends on", phrase: "what the current idea depends on" }
    };
    var ORDINALS = ["first", "second", "third", "fourth", "fifth"];
    var SHORT_ORDINALS = ["1st", "2nd", "3rd", "4th", "5th"];
    var NOTE_BOX = { x: 268, width: 106, height: 32, top: 14, gap: 44 };

    figure.title("A link's meaning tells the agent which note to open");
    figure.lede("The agent is at one idea and needs a related one. Pick what the task needs, then take the meaning off the links.");

    var need = figure.choice({
        id: "need", label: "what the task needs",
        options: [
            { value: "against", label: "evidence against it" },
            { value: "example", label: "an example" },
            { value: "depends", label: "what it depends on" }
        ],
        value: "against"
    });
    var hasMeaning = figure.toggle({ id: "meaning", label: "links have meaning (semantic linking)", value: true });

    var plot = figure.plot({ width: 380, height: 236, label: "The current idea, its links to five notes, and which notes the agent opens" });
    var message = figure.message();
    var stats = figure.stats();

    figure.draw(function () {
        var wanted = NEEDS[need.value];
        var semantic = hasMeaning.value;
        var targetIndex = 0;
        LINKS.forEach(function (link, index) { if (link.meaning === wanted.meaning) { targetIndex = index; } });
        /* With meaning the agent opens the one fitting note. Without, it opens notes in listed order until it
           reads the one that fits. */
        var openedCount = semantic ? 1 : targetIndex + 1;

        plot.clear();
        var hubCentre = NOTE_BOX.top + 2 * NOTE_BOX.gap + NOTE_BOX.height / 2;
        LINKS.forEach(function (link, index) {
            var centre = NOTE_BOX.top + index * NOTE_BOX.gap + NOTE_BOX.height / 2;
            var isTarget = index === targetIndex;
            var isOpened = semantic ? isTarget : index <= targetIndex;
            var lineColor = isOpened ? (isTarget ? colors.green : colors.muted) : colors.line;
            plot.el("line", { x1: 94, y1: hubCentre, x2: NOTE_BOX.x, y2: centre, stroke: lineColor, "stroke-width": isOpened ? 2 : 1.3 });
            var labelY = centre > hubCentre ? centre + 15 : centre - 6;
            plot.text(NOTE_BOX.x - 8, labelY, semantic ? link.meaning : "linked", {
                anchor: "end", size: 11.5, color: semantic ? (isTarget ? colors.green : colors.ink) : colors.faint
            });
            var status;
            var statusColor;
            var border;
            if (isOpened && isTarget) {
                status = semantic ? "opened: it fits" : "opened " + SHORT_ORDINALS[index] + ": it fits";
                statusColor = colors.green;
                border = colors.green;
            } else if (isOpened) {
                status = "opened " + SHORT_ORDINALS[index] + ": no";
                statusColor = colors.amber;
                border = colors.amber;
            } else {
                status = "not opened";
                statusColor = colors.muted;
                border = colors.line;
            }
            plot.el("rect", {
                x: NOTE_BOX.x, y: centre - NOTE_BOX.height / 2, width: NOTE_BOX.width, height: NOTE_BOX.height, rx: 4,
                fill: "#111", stroke: border, "stroke-width": isOpened ? 2 : 1.2
            });
            plot.text(NOTE_BOX.x + 8, centre - 2, link.note, { color: isOpened ? colors.strong : colors.muted, size: 12, weight: 600 });
            plot.text(NOTE_BOX.x + 8, centre + 11, status, { color: statusColor, size: 11 });
        });
        plot.box(6, hubCentre - 20, 88, 40, "current idea", { color: colors.muted, size: 12 });

        var text;
        if (semantic) {
            text = "The task needs " + wanted.phrase + ". The agent reads the five link meanings, sees that only “" + wanted.meaning +
                "” fits, and opens that one note.";
        } else if (openedCount === 1) {
            text = "The links say only that these notes are connected to the current idea. The agent opens them in turn and reads each to learn how it relates. Here the first one happens to fit.";
        } else {
            text = "The links say only that these notes are connected to the current idea. To find " + wanted.phrase +
                ", the agent opens them in turn and reads each to learn how it relates. The " + ORDINALS[targetIndex] + " is the one it needs, after " +
                (openedCount - 1) + (openedCount === 2 ? " note" : " notes") + " that did not fit.";
        }
        message.set(text);
        stats.set([
            { label: "notes opened", value: openedCount + " of " + LINKS.length, tone: openedCount === 1 ? "good" : "warn" },
            { label: "opened without need", value: String(openedCount - 1), tone: openedCount === 1 ? "muted" : "warn" }
        ]);
    });

    figure.note("Model: without meaning on the links, the agent opens the linked notes in the order listed and cannot tell from outside how a note relates to the current idea. Reading a link's meaning is taken to cost much less than opening a note.");
});
