/* Post: novelty-and-relevance-as-criteria-for-evaluating-ideas. Idea: novelty is the part of an idea that existing
   ideas do not cover and relevance is its contact with them, so moving an idea away from what is already held
   raises one and lowers the other. */
DistbitViz.register("novelty-overlap", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var IDEA_RADIUS = 34;
    var CLUSTER_X = 100;
    var CLUSTER_Y = 120;
    var SPACING = 50;
    var ROW_OFFSET = 43;
    var EXISTING_IDEAS = [
        [0, 0], [SPACING, 0], [-SPACING, 0],
        [SPACING / 2, ROW_OFFSET], [-SPACING / 2, ROW_OFFSET], [SPACING / 2, -ROW_OFFSET], [-SPACING / 2, -ROW_OFFSET]
    ].map(function (offset) { return { x: CLUSTER_X + offset[0], y: CLUSTER_Y + offset[1] }; });
    var maskCounter = 0;

    figure.title("Moving away from existing ideas raises novelty and lowers relevance");
    figure.lede("Each circle is an idea, and overlap is content that two ideas share. Slide the new idea away from the existing ones.");

    var distance = figure.slider({
        id: "distance", label: "distance of the new idea from the centre of the existing ideas", min: 0, max: 2.8, step: 0.05, value: 1.1,
        format: function (value) { return value.toFixed(2) + " idea widths"; }
    });

    var plot = figure.plot({ width: 380, height: 240, label: "A new idea placed relative to seven existing ideas" });
    var message = figure.message();
    var stats = figure.stats();

    function distanceBetween(firstX, firstY, secondX, secondY) {
        return Math.sqrt(Math.pow(firstX - secondX, 2) + Math.pow(firstY - secondY, 2));
    }

    /* Share of the new idea's area that no existing idea covers, sampled on a grid of 0.5-unit cells. */
    function uncoveredShare(centreX, centreY) {
        var cell = 0.5;
        var insideNewIdea = 0;
        var uncovered = 0;
        for (var offsetX = -IDEA_RADIUS + cell / 2; offsetX < IDEA_RADIUS; offsetX += cell) {
            for (var offsetY = -IDEA_RADIUS + cell / 2; offsetY < IDEA_RADIUS; offsetY += cell) {
                if (offsetX * offsetX + offsetY * offsetY > IDEA_RADIUS * IDEA_RADIUS) { continue; }
                insideNewIdea += 1;
                var pointX = centreX + offsetX;
                var pointY = centreY + offsetY;
                var covered = EXISTING_IDEAS.some(function (idea) {
                    return distanceBetween(pointX, pointY, idea.x, idea.y) <= IDEA_RADIUS;
                });
                if (!covered) { uncovered += 1; }
            }
        }
        return uncovered / insideNewIdea;
    }

    figure.draw(function () {
        var newIdeaX = CLUSTER_X + distance.value * 2 * IDEA_RADIUS;
        var newIdeaY = CLUSTER_Y;
        var overlapped = EXISTING_IDEAS.filter(function (idea) {
            return distanceBetween(newIdeaX, newIdeaY, idea.x, idea.y) < 2 * IDEA_RADIUS - 1e-9;
        });
        var novelty = overlapped.length === 0 ? 1 : uncoveredShare(newIdeaX, newIdeaY);
        var noveltyText = novelty === 0 ? "0%" : (novelty < 0.01 ? "under 1%" : (novelty === 1 ? "100%" : (novelty > 0.99 ? "over 99%" : format.percent(novelty))));

        plot.clear();
        maskCounter += 1;
        var maskId = "dv-novelty-mask-" + maskCounter;
        var mask = plot.el("mask", { id: maskId, maskUnits: "userSpaceOnUse", x: 0, y: 0, width: plot.width, height: plot.height });
        mask.appendChild(DistbitViz.svg("rect", { x: 0, y: 0, width: plot.width, height: plot.height, fill: "#fff" }));
        EXISTING_IDEAS.forEach(function (idea) {
            mask.appendChild(DistbitViz.svg("circle", { cx: idea.x, cy: idea.y, r: IDEA_RADIUS, fill: "#000" }));
        });

        EXISTING_IDEAS.forEach(function (idea) {
            var isOverlapped = overlapped.indexOf(idea) !== -1;
            plot.el("circle", {
                cx: idea.x, cy: idea.y, r: IDEA_RADIUS, fill: isOverlapped ? colors.cyan : colors.muted, "fill-opacity": isOverlapped ? 0.16 : 0.1,
                stroke: isOverlapped ? colors.cyan : colors.faint, "stroke-width": isOverlapped ? 1.6 : 1.2
            });
        });
        plot.el("circle", { cx: newIdeaX, cy: newIdeaY, r: IDEA_RADIUS, fill: colors.green, "fill-opacity": 0.6, mask: "url(#" + maskId + ")" });
        plot.el("circle", { cx: newIdeaX, cy: newIdeaY, r: IDEA_RADIUS, fill: "none", stroke: colors.green, "stroke-width": 2.2 });

        plot.text(CLUSTER_X, 16, "existing ideas", { anchor: "middle", color: colors.muted, size: 12 });
        plot.text(CLUSTER_X, 31, overlapped.length + " of " + EXISTING_IDEAS.length + " overlap the new idea", { anchor: "middle", color: colors.cyan, size: 11.5 });
        plot.el("line", { x1: newIdeaX, y1: newIdeaY + IDEA_RADIUS, x2: newIdeaX, y2: 214, stroke: colors.green, "stroke-width": 1 });
        var labelX = DistbitViz.clamp(newIdeaX, 100, 280);
        plot.text(labelX, 229, "new idea: " + noveltyText + " not covered", { anchor: "middle", color: colors.green, size: 12, weight: 600 });

        var text;
        if (overlapped.length === 0) {
            text = "The new idea overlaps no existing idea. All of it is novel, but no existing idea gives context for understanding it, and it does not help in understanding any of them.";
        } else if (novelty === 0) {
            text = "Existing ideas already cover all of the new idea. It overlaps " + overlapped.length + " of them, so it is relevant, but it has no novelty: it provides no new knowledge.";
        } else {
            text = noveltyText.charAt(0).toUpperCase() + noveltyText.slice(1) + " of the new idea is not covered by existing ideas: that share is its novelty. It overlaps " + overlapped.length + " of the " + EXISTING_IDEAS.length +
                " existing ideas. " + (overlapped.length === 1 ? "That one gives" : "Those " + overlapped.length + " give") +
                " context for understanding it, and it can improve the understanding of " + (overlapped.length === 1 ? "it" : "them") + ".";
        }
        message.set(text);
        stats.set([
            { label: "novelty: share not covered", value: noveltyText, tone: novelty === 0 ? "bad" : "good" },
            { label: "relevance: existing ideas overlapped", value: overlapped.length + " of " + EXISTING_IDEAS.length, tone: overlapped.length === 0 ? "bad" : "accent" }
        ]);
    });

    figure.note("A geometric sketch of two of the post's three criteria, not a measurement of real ideas. Relevance to goals is not drawn.");
});
