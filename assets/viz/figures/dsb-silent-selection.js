/* Post: impossibility-of-robustly-detecting-strategic-dsb. Idea: reset and staleness detectors need a realized price
   movement, and a proposer who stays silent on a good private signal and intervenes on a bad one leaves the accepted
   path identical to a path with no hidden information, so no rule that reads the path can separate the two. */
DistbitViz.register("dsb-silent-selection", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var ACCEPTANCE_THRESHOLD = 3;
    var DECISION_WINDOW_END = 1;
    var POST_DECISION_WINDOW_END = 2;

    /* Each path is the live conditional delta as [time, value] points. Time 0 to 1 is the decision window and
       1 to 2 is the post-decision window. The levels are illustrative. */
    var scenarios = {
        "decay": {
            path: [[0, 5], [1.2, 5], [1.6, 2], [2, 2]],
            hidden: "Nothing strategic. Traders priced favorable information that could still arrive, and it failed to arrive in time."
        },
        "world-a": {
            path: [[0, 5], [2, 5]],
            hidden: "There was no relevant hidden proposer information. The price stayed high because the proposal was expected to be good."
        },
        "world-b-good": {
            path: [[0, 5], [2, 5]],
            hidden: "The proposer privately learned favorable information and stayed silent. Had it been unfavorable, the proposer would have intervened and blocked the proposal."
        },
        "world-b-bad": {
            path: [[0, 5], [1.3, 5], [1.4, 1], [2, 1]],
            hidden: "The proposer privately learned unfavorable information and intervened, here by selling."
        }
    };

    figure.title("Selection by silence leaves no mark on the accepted path");
    figure.lede("Pick a history and read what the protocol sees. Compare World A with World B after a good signal, then tighten the staleness threshold.");

    var scenarioChoice = figure.choice({
        id: "history", label: "history", value: "world-a",
        options: [
            { value: "decay", label: "Expected news fails to arrive" },
            { value: "world-a", label: "World A" },
            { value: "world-b-good", label: "World B, good signal" },
            { value: "world-b-bad", label: "World B, bad signal" }
        ]
    });
    var stalenessThreshold = figure.slider({
        id: "staleness", label: "staleness_threshold", min: 0.5, max: 5, step: 0.5, value: 2,
        format: function (value) { return format.number(value, 1); }
    });

    var plot = figure.plot({ width: 380, height: 236, margin: { top: 26, right: 14, bottom: 34, left: 40 }, label: "Live conditional delta through the decision window and the post-decision window" });
    figure.legend([
        { label: "live_conditional_delta", color: colors.green },
        { label: "acceptance_threshold", color: colors.amber, dash: true },
        { label: "decision_delta_twap ± staleness_threshold", color: colors.cyan }
    ]);
    var hiddenBlock = figure.block("dv-stat");
    var message = figure.message();
    var stats = figure.stats();

    /* Time average of a piecewise-linear path between two times. */
    function timeAverage(path, startTime, endTime) {
        var area = 0;
        for (var index = 1; index < path.length; index += 1) {
            var segmentStart = Math.max(path[index - 1][0], startTime);
            var segmentEnd = Math.min(path[index][0], endTime);
            if (segmentEnd <= segmentStart) { continue; }
            var valueAtStart = valueAt(path, segmentStart);
            var valueAtEnd = valueAt(path, segmentEnd);
            area += (valueAtStart + valueAtEnd) / 2 * (segmentEnd - segmentStart);
        }
        return area / (endTime - startTime);
    }

    function valueAt(path, time) {
        for (var index = 1; index < path.length; index += 1) {
            if (time <= path[index][0]) {
                var span = path[index][0] - path[index - 1][0];
                var share = span === 0 ? 0 : (time - path[index - 1][0]) / span;
                return path[index - 1][1] + share * (path[index][1] - path[index - 1][1]);
            }
        }
        return path[path.length - 1][1];
    }

    /* First time in the post-decision window at which the path goes below the level, or null. */
    function firstTimeBelow(path, level) {
        for (var index = 1; index < path.length; index += 1) {
            var before = path[index - 1];
            var after = path[index];
            if (after[0] <= DECISION_WINDOW_END) { continue; }
            if (before[1] >= level && after[1] < level) {
                return before[0] + (before[1] - level) / (before[1] - after[1]) * (after[0] - before[0]);
            }
        }
        return null;
    }

    figure.draw(function () {
        var scenarioKey = scenarioChoice.value;
        var scenario = scenarios[scenarioKey];
        var path = scenario.path;
        var threshold = stalenessThreshold.value;
        var decisionDeltaTwap = timeAverage(path, 0, DECISION_WINDOW_END);
        var finalValue = path[path.length - 1][1];
        var stalenessMagnitude = 0;
        path.forEach(function (point) {
            if (point[0] > DECISION_WINDOW_END) {
                stalenessMagnitude = Math.max(stalenessMagnitude, Math.abs(point[1] - decisionDeltaTwap));
            }
        });
        var negativeOnlyFires = finalValue < ACCEPTANCE_THRESHOLD;
        var symmetricFires = stalenessMagnitude > threshold;
        var resets = negativeOnlyFires || symmetricFires;
        var fireTimes = [];
        if (negativeOnlyFires) { fireTimes.push(firstTimeBelow(path, ACCEPTANCE_THRESHOLD)); }
        if (symmetricFires) { fireTimes.push(firstTimeBelow(path, decisionDeltaTwap - threshold)); }
        var firstFireTime = fireTimes.length ? Math.min.apply(null, fireTimes) : null;

        plot.clear();
        plot.domain([0, POST_DECISION_WINDOW_END], [0, 7]);
        plot.rect(DECISION_WINDOW_END, Math.max(0, decisionDeltaTwap - threshold), POST_DECISION_WINDOW_END, Math.min(7, decisionDeltaTwap + threshold),
            { color: colors.cyan, opacity: 0.14 });
        plot.axes({ yTicks: [0, 1, 2, 3, 4, 5, 6, 7], yLabel: "conditional_delta" });
        var windowLabelY = plot.height - plot.margin.bottom + 17;
        plot.text(plot.px(0.5), windowLabelY, "decision window", { anchor: "middle", color: colors.muted, size: 11.5 });
        plot.text(plot.px(1.5), windowLabelY, "post-decision window", { anchor: "middle", color: colors.muted, size: 11.5 });
        plot.vline(DECISION_WINDOW_END, { color: colors.muted });
        plot.hline(ACCEPTANCE_THRESHOLD, { color: colors.amber, width: 1.5 });
        plot.label(0.04, ACCEPTANCE_THRESHOLD, "acceptance_threshold", { dy: -5, color: colors.amber, size: 11 });
        plot.line([[DECISION_WINDOW_END, decisionDeltaTwap], [POST_DECISION_WINDOW_END, decisionDeltaTwap]], { color: colors.cyan, width: 1, dash: "2 3" });
        plot.label(0.04, decisionDeltaTwap, "decision_delta_twap = " + format.number(decisionDeltaTwap, 1), { dy: -7, color: colors.ink, size: 11 });
        plot.line(path, { color: colors.green, width: 2.5 });
        if (resets) {
            plot.dot(firstFireTime, valueAt(path, firstFireTime), { color: colors.red, radius: 5 });
            plot.label(firstFireTime, valueAt(path, firstFireTime), "reset", { dx: 9, dy: -8, color: colors.red, size: 12, weight: 600 });
        } else {
            plot.dot(POST_DECISION_WINDOW_END, finalValue, { color: colors.strong, radius: 5 });
            plot.label(POST_DECISION_WINDOW_END, finalValue, "finalized", { anchor: "end", dx: -9, dy: -8, color: colors.strong, size: 12, weight: 600 });
        }

        hiddenBlock.textContent = "";
        hiddenBlock.appendChild(DistbitViz.html("div", "dv-stat-label", "What the protocol cannot see"));
        var hiddenText = DistbitViz.html("div", null, scenario.hidden);
        hiddenText.style.fontSize = "14px";
        hiddenText.style.marginTop = "3px";
        hiddenBlock.appendChild(hiddenText);

        var magnitudeText = format.number(stalenessMagnitude, 1);
        var thresholdText = format.number(threshold, 1);
        var symmetricSentence = symmetricFires
            ? "The symmetric detector fires because the staleness_magnitude of " + magnitudeText + " exceeds the staleness_threshold of " + thresholdText + "."
            : "The symmetric detector stays silent because the staleness_magnitude of " + magnitudeText + " does not exceed the staleness_threshold of " + thresholdText + ".";
        var text;
        if (scenarioKey === "decay") {
            text = "The live conditional delta decays from " + format.number(decisionDeltaTwap, 0) + " to " + format.number(finalValue, 0) +
                ". The negative-only detector fires once it stays below the acceptance threshold of " + ACCEPTANCE_THRESHOLD + ". " + symmetricSentence +
                " This is the visible decay the detectors are built to catch.";
        } else if (scenarioKey === "world-a") {
            text = "The protocol sees a flat path: no adverse decay and a staleness_magnitude of 0, so neither detector fires at any staleness_threshold and the proposal finalizes. Now switch to World B with a good signal.";
        } else if (scenarioKey === "world-b-good") {
            text = "The protocol sees the same path as in World A, so any rule that reads only the path must give the same answer: no reset at any staleness_threshold. Yet here the proposal reached acceptance only because the private signal was good.";
        } else {
            text = "The proposer's intervention takes the live conditional delta to " + format.number(finalValue, 0) + ", below the acceptance threshold, so the negative-only detector fires. " +
                symmetricSentence + " The candidate does not finalize, and this branch never appears among accepted histories.";
        }
        message.set(text);

        stats.set([
            { label: "staleness_magnitude", value: magnitudeText },
            { label: "negative-only detector", value: negativeOnlyFires ? "fires" : "silent", tone: negativeOnlyFires ? "bad" : "muted" },
            { label: "symmetric detector", value: symmetricFires ? "fires" : "silent", tone: symmetricFires ? "bad" : "muted" },
            { label: "candidate TWAP", value: resets ? "resets" : "finalizes", tone: resets ? "bad" : "good" }
        ]);
    });

    figure.note("The paths are schematic and drawn without noise, and the levels (a conditional delta of 5 against an acceptance threshold of 3) are illustrative, not market data. With noise, a threshold tight enough to reset a flat path resets it in World A and World B alike.");
});
