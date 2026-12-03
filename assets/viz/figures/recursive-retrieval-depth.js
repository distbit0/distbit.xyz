/* Post: importance-of-recursive-memory-retrieval-for-ai-agents. Idea: a static depth limit either stops above the
   deeper parts of a complex idea or makes every search read everything down to that depth; a search that extends
   wherever it reads a relevant idea retrieves the whole idea after a brief start. */
DistbitViz.register("recursive-retrieval-depth", function (figure) {
    "use strict";
    var colors = DistbitViz.colors;

    /* The memory drawn as a tree below the task, parents listed before children. part: true marks the parts of
       the one complex idea. x is the drawing position; depth is the number of links from the task. */
    var IDEAS = [
        { id: "a", parent: "task", depth: 1, x: 103, part: false },
        { id: "b", parent: "task", depth: 1, x: 223, part: true },
        { id: "c", parent: "task", depth: 1, x: 328, part: false },
        { id: "a1", parent: "a", depth: 2, x: 84, part: false },
        { id: "a2", parent: "a", depth: 2, x: 122, part: false },
        { id: "b1", parent: "b", depth: 2, x: 194, part: true },
        { id: "b2", parent: "b", depth: 2, x: 252, part: true },
        { id: "c1", parent: "c", depth: 2, x: 308, part: false },
        { id: "c2", parent: "c", depth: 2, x: 348, part: false },
        { id: "a1x", parent: "a1", depth: 3, x: 84, part: false },
        { id: "a2x", parent: "a2", depth: 3, x: 122, part: false },
        { id: "b1x", parent: "b1", depth: 3, x: 176, part: true },
        { id: "b1y", parent: "b1", depth: 3, x: 212, part: false },
        { id: "b2x", parent: "b2", depth: 3, x: 252, part: true },
        { id: "c1x", parent: "c1", depth: 3, x: 308, part: false },
        { id: "c2x", parent: "c2", depth: 3, x: 348, part: false },
        { id: "a1xx", parent: "a1x", depth: 4, x: 84, part: false },
        { id: "a2xx", parent: "a2x", depth: 4, x: 122, part: false },
        { id: "b1xx", parent: "b1x", depth: 4, x: 176, part: true },
        { id: "b2xx", parent: "b2x", depth: 4, x: 252, part: false },
        { id: "c1xx", parent: "c1x", depth: 4, x: 308, part: false },
        { id: "c2xx", parent: "c2x", depth: 4, x: 348, part: false },
        { id: "a1xxx", parent: "a1xx", depth: 5, x: 84, part: false },
        { id: "a2xxx", parent: "a2xx", depth: 5, x: 122, part: false },
        { id: "b1xxx", parent: "b1xx", depth: 5, x: 176, part: true },
        { id: "c1xxx", parent: "c1xx", depth: 5, x: 308, part: false },
        { id: "c2xxx", parent: "c2xx", depth: 5, x: 348, part: false }
    ];
    var TASK = { id: "task", depth: 0, x: 216, part: false };
    var MAX_DEPTH = 5;
    var ROW_TOP = 26;
    var ROW_GAP = 46;
    var ideasById = { task: TASK };
    IDEAS.forEach(function (idea) { ideasById[idea.id] = idea; });
    var totalParts = IDEAS.filter(function (idea) { return idea.part; }).length;

    function rowY(depth) { return ROW_TOP + depth * ROW_GAP; }

    /* Which ideas a search reads. An idea is read when its parent was read and the search went on below the parent:
       always while the parent is above the planned depth, and in the extending search also when the parent is a
       part of the complex idea. */
    function runSearch(extendOnParts, plannedDepth) {
        var read = { task: true };
        var beyondPlan = {};
        IDEAS.forEach(function (idea) {
            var parent = ideasById[idea.parent];
            if (!read[parent.id]) { return; }
            var withinPlan = parent.depth < plannedDepth;
            if (withinPlan || (extendOnParts && parent.part)) {
                read[idea.id] = true;
                if (!withinPlan) { beyondPlan[idea.id] = true; }
            }
        });
        var readIdeas = IDEAS.filter(function (idea) { return read[idea.id]; });
        return {
            read: read,
            beyondPlan: beyondPlan,
            readCount: readIdeas.length,
            beyondPlanCount: Object.keys(beyondPlan).length,
            partsRetrieved: readIdeas.filter(function (idea) { return idea.part; }).length
        };
    }

    figure.title("A static depth limit cuts a complex idea short");
    figure.lede("The squares are the parts of one complex idea in memory. Raise the depth until every part is retrieved, then let the search extend itself.");

    var mode = figure.choice({
        id: "mode", label: "how the search decides where to stop",
        options: [{ value: "static", label: "static limit" }, { value: "extend", label: "extend on relevant ideas" }],
        value: "static"
    });
    var depth = figure.slider({
        id: "depth", label: "search depth planned in advance", min: 1, max: MAX_DEPTH, step: 1, value: 2,
        format: function (value) { return "depth " + value; }
    });

    var plot = figure.plot({ width: 380, height: 352, label: "Ideas in memory, by depth below the task, and which ones the search reads" });
    var message = figure.message();
    var stats = figure.stats();

    function drawIdea(x, y, isPart, isRead) {
        if (isPart) {
            plot.el("rect", {
                x: x - 6.5, y: y - 6.5, width: 13, height: 13, rx: 2,
                fill: isRead ? colors.green : colors.panel,
                stroke: isRead ? colors.green : colors.amber, "stroke-width": 2
            });
        } else {
            plot.el("circle", {
                cx: x, cy: y, r: 6,
                fill: isRead ? colors.muted : colors.panel,
                stroke: isRead ? colors.muted : colors.line, "stroke-width": 1.5
            });
        }
    }

    figure.draw(function () {
        var extendOnParts = mode.value === "extend";
        var plannedDepth = depth.value;
        var result = runSearch(extendOnParts, plannedDepth);
        var staticFull = runSearch(false, MAX_DEPTH);

        plot.clear();
        for (var level = 1; level <= MAX_DEPTH; level += 1) {
            plot.text(4, rowY(level) + 4, "depth " + level, { color: colors.muted, size: 11 });
        }
        var limitY = rowY(plannedDepth) + ROW_GAP / 2;
        plot.el("line", { x1: 78, y1: limitY, x2: 376, y2: limitY, stroke: colors.strong, "stroke-width": 1, "stroke-dasharray": "5 4" });
        plot.text(4, limitY + 4, extendOnParts ? "planned depth" : "static limit", { color: colors.strong, size: 11 });

        IDEAS.forEach(function (idea) {
            var parent = ideasById[idea.parent];
            var travelled = Boolean(result.read[idea.id]);
            var edgeColor = colors.line;
            if (travelled) { edgeColor = result.beyondPlan[idea.id] ? colors.cyan : colors.muted; }
            plot.el("line", {
                x1: parent.x, y1: rowY(parent.depth) + (parent.id === "task" ? 12 : 7), x2: idea.x, y2: rowY(idea.depth) - 7,
                stroke: edgeColor, "stroke-width": travelled ? 1.8 : 1.2
            });
        });
        plot.box(TASK.x - 24, rowY(0) - 12, 48, 24, "task", { color: colors.muted, size: 12 });
        IDEAS.forEach(function (idea) {
            drawIdea(idea.x, rowY(idea.depth), idea.part, Boolean(result.read[idea.id]));
        });

        /* Key to the marks, inside the drawing so shape and fill are explained together. */
        drawIdea(12, 306, true, true);
        plot.text(24, 310, "part of the complex idea, read", { color: colors.muted, size: 11 });
        drawIdea(214, 306, true, false);
        plot.text(226, 310, "part not reached", { color: colors.muted, size: 11 });
        drawIdea(12, 325, false, true);
        plot.text(24, 329, "other idea, read", { color: colors.muted, size: 11 });
        drawIdea(214, 325, false, false);
        plot.text(226, 329, "other idea, not read", { color: colors.muted, size: 11 });
        plot.el("line", { x1: 5, y1: 344, x2: 19, y2: 344, stroke: colors.cyan, "stroke-width": 1.8 });
        plot.text(24, 348, "link followed beyond the planned depth", { color: colors.muted, size: 11 });

        var notNeeded = result.readCount - result.partsRetrieved;
        var text;
        if (!extendOnParts && result.partsRetrieved < totalParts) {
            text = "With a static limit of " + plannedDepth + ", the search reads " + result.readCount + " ideas and stops. It retrieves " +
                result.partsRetrieved + " of the complex idea's " + totalParts + " parts. The other " + (totalParts - result.partsRetrieved) +
                " lie below the limit, so the idea comes back incomplete.";
        } else if (!extendOnParts) {
            text = "A static limit of " + plannedDepth + " retrieves all " + totalParts + " parts, but only because every search now goes this deep whatever it finds. It reads all " +
                result.readCount + " ideas, " + notNeeded + " of them not part of the complex idea.";
        } else if (result.beyondPlanCount > 0) {
            text = "The search plans to go to depth " + plannedDepth + " and reads " + (result.readCount - result.beyondPlanCount) +
                " ideas that way. Wherever it reads a part of the complex idea it follows that part's links too, which adds " + result.beyondPlanCount +
                (result.beyondPlanCount === 1 ? " idea" : " ideas") + " and retrieves all " + totalParts + " parts. It reads " + result.readCount +
                " ideas in total. A static limit needs depth " + MAX_DEPTH + " and " + staticFull.readCount + " ideas for the same result.";
        } else {
            text = "A planned depth of " + plannedDepth + " already covers all " + result.readCount + " ideas drawn here, so the search has nothing left to extend into.";
        }
        message.set(text);
        stats.set([
            { label: "parts retrieved", value: result.partsRetrieved + " of " + totalParts, tone: result.partsRetrieved === totalParts ? "good" : "warn" },
            { label: "ideas read", value: String(result.readCount) },
            { label: "read, not part of it", value: String(notNeeded), tone: "muted" }
        ]);
    });

    figure.note("The drawing marks in advance which ideas are parts of the complex idea. A real agent would judge complexity or relevance as it reads each idea, and could misjudge. Each idea read stands for one unit of search time.");
});
