/* Post: teaching-llms-ideas-beyond-their-context-limit. Idea: when more ideas are relevant than one context window
   holds, parallelisation runs instances side by side (one run's time, no instance builds on another), serialisation
   chains them (each builds on the last, time grows with the number of subsets), and abstraction shrinks the set of
   ideas until one instance can hold it. */
DistbitViz.register("context-limit-strategies", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;

    figure.title("Three ways to apply more ideas than one context window holds");
    figure.lede("Set how many ideas are relevant to the problem and how many fit in one context window, then compare the strategies.");

    var strategy = figure.choice({
        id: "strategy", label: "strategy",
        options: [
            { value: "parallel", label: "parallelisation" },
            { value: "serial", label: "serialisation" },
            { value: "abstract", label: "abstraction" }
        ],
        value: "parallel"
    });
    var ideaCount = figure.slider({
        id: "ideas", label: "ideas relevant to the problem", min: 10, max: 60, step: 10, value: 40,
        format: function (value) { return String(value); }
    });
    var windowSize = figure.slider({
        id: "window", label: "ideas that fit in one context window", min: 10, max: 30, step: 10, value: 10,
        format: function (value) { return String(value); }
    });

    var plot = figure.plot({ width: 380, height: 246, label: "How the ideas are divided between LLM instances under the chosen strategy" });
    var message = figure.message();
    var stats = figure.stats();

    function drawSquares(left, top, count, columns, size, color) {
        for (var index = 0; index < count; index += 1) {
            plot.el("rect", {
                x: left + (index % columns) * (size + 2), y: top + Math.floor(index / columns) * (size + 2),
                width: size, height: size, fill: color, rx: 1
            });
        }
    }

    function drawInstanceRow(subsetSizes, isSerial) {
        var instanceCount = subsetSizes.length;
        var gap = isSerial ? 14 : 8;
        var boxWidth = Math.min(84, (364 - (instanceCount - 1) * gap) / instanceCount);
        var rowWidth = instanceCount * boxWidth + (instanceCount - 1) * gap;
        var rowLeft = (380 - rowWidth) / 2;
        var boxTop = 58;
        var boxHeight = 104;
        var columns = Math.max(1, Math.floor((boxWidth - 8) / 8));
        var problemX = isSerial ? rowLeft + boxWidth / 2 : 190;
        plot.box(Math.max(4, problemX - 40), 6, 80, 24, "problem", { color: colors.muted, size: 12 });
        subsetSizes.forEach(function (subsetSize, index) {
            var left = rowLeft + index * (boxWidth + gap);
            var centre = left + boxWidth / 2;
            plot.el("rect", { x: left, y: boxTop, width: boxWidth, height: boxHeight, rx: 4, fill: "#111", stroke: colors.green, "stroke-width": 1.4 });
            plot.text(centre, boxTop + 14, "LLM " + (index + 1), { anchor: "middle", color: colors.strong, size: 11.5 });
            drawSquares(centre - (columns * 8 - 2) / 2, boxTop + 22, subsetSize, columns, 6, colors.cyan);
            plot.text(centre, boxTop + boxHeight - 6, subsetSize + " ideas", { anchor: "middle", color: colors.muted, size: 11 });
            if (isSerial) {
                if (index === 0) { plot.arrow(problemX, 30, centre, boxTop, { color: colors.muted }); }
                if (index < instanceCount - 1) {
                    plot.arrow(left + boxWidth, boxTop + boxHeight / 2, left + boxWidth + gap, boxTop + boxHeight / 2, { color: colors.amber, width: 2 });
                } else {
                    plot.arrow(centre, boxTop + boxHeight, centre, 186, { color: colors.muted });
                    plot.box(left, 186, boxWidth, 22, "output", { color: colors.muted, size: 11 });
                }
            } else {
                plot.arrow(problemX, 30, centre, boxTop, { color: colors.muted });
                plot.arrow(centre, boxTop + boxHeight, centre, 186, { color: colors.muted });
                plot.box(left, 186, boxWidth, 22, "output", { color: colors.muted, size: 11 });
            }
        });
        var caption;
        if (instanceCount === 1) {
            caption = "one instance holds every idea";
        } else if (isSerial) {
            caption = "run one after another: each output is the next input";
        } else {
            caption = "all run at the same time, each on its own subset";
        }
        plot.text(190, 232, caption, { anchor: "middle", color: colors.muted, size: 11.5 });
    }

    function drawAbstraction(relevantIdeas, abstractIdeas) {
        var needsAbstraction = relevantIdeas > abstractIdeas;
        plot.box(254, 6, 80, 24, "problem", { color: colors.muted, size: 12 });
        plot.text(8, 60, relevantIdeas + " ideas", { color: colors.muted, size: 11.5 });
        drawSquares(8, 68, relevantIdeas, 10, 8, colors.cyan);
        if (needsAbstraction) {
            plot.text(126, 142, "abstract", { color: colors.amber, size: 11.5 });
            plot.arrow(60, 134, 60, 160, { color: colors.amber, width: 2 });
            plot.text(8, 176, abstractIdeas + " more abstract ideas", { color: colors.muted, size: 11.5 });
            drawSquares(8, 184, abstractIdeas, 10, 8, colors.violet);
            plot.arrow(116, 198, 250, 120, { color: colors.muted });
        } else {
            plot.arrow(112, 96, 250, 96, { color: colors.muted });
        }
        plot.el("rect", { x: 252, y: 64, width: 84, height: 70, rx: 4, fill: "#111", stroke: colors.green, "stroke-width": 1.4 });
        plot.text(294, 96, "one LLM", { anchor: "middle", color: colors.strong, size: 11.5 });
        plot.text(294, 110, "instance", { anchor: "middle", color: colors.strong, size: 11.5 });
        plot.arrow(294, 30, 294, 64, { color: colors.muted });
        plot.arrow(294, 134, 294, 166, { color: colors.muted });
        plot.box(252, 166, 84, 22, "output", { color: colors.muted, size: 11 });
        plot.text(190, 238, needsAbstraction ? "the smaller set fits in one context window" : "the ideas fit as they are", { anchor: "middle", color: colors.muted, size: 11.5 });
    }

    figure.draw(function () {
        var relevantIdeas = ideaCount.value;
        var ideasPerWindow = windowSize.value;
        var instanceCount = Math.ceil(relevantIdeas / ideasPerWindow);
        var subsetSizes = [];
        for (var index = 0; index < instanceCount; index += 1) {
            subsetSizes.push(Math.min(ideasPerWindow, relevantIdeas - index * ideasPerWindow));
        }
        var chosen = strategy.value;

        plot.clear();
        var text;
        var tiles;
        if (instanceCount === 1) {
            if (chosen === "abstract") { drawAbstraction(relevantIdeas, ideasPerWindow); } else { drawInstanceRow(subsetSizes, chosen === "serial"); }
            text = "All " + relevantIdeas + " ideas fit in one context window of " + ideasPerWindow + ", so a single instance can apply them and none of the three strategies is needed.";
            tiles = [
                { label: "LLM instances", value: "1" },
                { label: "time, in LLM runs", value: "1" }
            ];
        } else if (chosen === "parallel") {
            drawInstanceRow(subsetSizes, false);
            text = relevantIdeas + " ideas do not fit in a window of " + ideasPerWindow + ", so " + instanceCount +
                " instances run at the same time, each applying its own subset to the problem. The whole thing takes the time of one run, but no instance sees what another worked out.";
            tiles = [
                { label: "LLM instances", value: String(instanceCount) },
                { label: "time, in LLM runs", value: "1", tone: "good" },
                { label: "instances that build on another", value: "0", tone: "warn" }
            ];
        } else if (chosen === "serial") {
            drawInstanceRow(subsetSizes, true);
            text = instanceCount + " instances run one after another. Each is given the previous instance's output and the next subset of ideas, so " + (instanceCount - 1) +
                " of them build on earlier progress. The runs cannot overlap, so it takes the time of " + instanceCount + " runs.";
            tiles = [
                { label: "LLM instances", value: String(instanceCount) },
                { label: "time, in LLM runs", value: String(instanceCount), tone: "warn" },
                { label: "instances that build on another", value: String(instanceCount - 1), tone: "good" }
            ];
        } else {
            drawAbstraction(relevantIdeas, ideasPerWindow);
            var ratio = relevantIdeas / ideasPerWindow;
            text = "The " + relevantIdeas + " ideas are converted into " + ideasPerWindow + " more abstract ones, which fit in one context window, so a single instance applies them. Each abstract idea stands in for " +
                (ratio === Math.round(ratio) ? String(ratio) : "about " + format.number(ratio, 1)) + " of the originals, with the details that do not matter for this context left out.";
            tiles = [
                { label: "LLM instances applying ideas", value: "1", tone: "good" },
                { label: "ideas after abstraction", value: ideasPerWindow + " of " + relevantIdeas },
                { label: "originals per abstract idea", value: format.number(ratio, ratio === Math.round(ratio) ? 0 : 1), tone: "warn" }
            ];
        }
        message.set(text);
        stats.set(tiles);
    });

    figure.note("Every idea is treated as the same size, so a window holds a fixed number of them, and the abstracted set is drawn at the largest size that fits. The drawing leaves out how the parallel outputs are combined and the work of abstracting; the post does not specify either.");
});
