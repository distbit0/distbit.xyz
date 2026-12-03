/* Post: zcash-grant-forecast-cutoff. Idea: the proposals and outcomes are fixed, so the better score at the later
   timestamp comes only from quotes that moved after the announced cutoff, mostly on grants that were approved. */
DistbitViz.register("zcash-cutoff-scores", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var ROW_PITCH = 7.5;

    /* The post's published 37-market CSV: [ballot, approved, YES quote at the announced cutoff, YES quote in the
       October 14 website snapshot], rounded to six decimals. */
    var MARKETS = [
        [1, 0, 0.554703, 0.593823], [2, 0, 0.767815, 0.712708], [3, 0, 0.528924, 0.540441], [4, 1, 0.475645, 0.725653],
        [5, 0, 0.528924, 0.547677], [6, 0, 0.491202, 0.499291], [7, 0, 0.536390, 0.547239], [8, 0, 0.777319, 0.692961],
        [9, 0, 0.527537, 0.555120], [10, 0, 0.723120, 0.708728], [11, 0, 0.195886, 0.248545], [12, 0, 0.200009, 0.250642],
        [13, 0, 0.462432, 0.525414], [14, 1, 0.300022, 0.428160], [15, 0, 0.255062, 0.251747], [16, 0, 0.184975, 0.217507],
        [17, 1, 0.611181, 0.721096], [18, 0, 0.371719, 0.281496], [19, 0, 0.378317, 0.304574], [20, 0, 0.529545, 0.498443],
        [21, 0, 0.420222, 0.383371], [22, 1, 0.867613, 0.864337], [23, 1, 0.815790, 0.833109], [24, 0, 0.327097, 0.248943],
        [25, 0, 0.333832, 0.321730], [26, 1, 0.421741, 0.613193], [27, 1, 0.719934, 0.803973], [28, 1, 0.440115, 0.564073],
        [29, 1, 0.815586, 0.803813], [30, 1, 0.691731, 0.721600], [31, 1, 0.517566, 0.620285], [32, 1, 0.785638, 0.861059],
        [33, 1, 0.887377, 0.887369], [34, 1, 0.908002, 0.907923], [35, 1, 0.850602, 0.856422], [36, 1, 0.854866, 0.854796],
        [37, 1, 0.835341, 0.819640]
    ].map(function (row) {
        return { ballot: row[0], approved: row[1], cutoffQuote: row[2], laterQuote: row[3] };
    });

    function squaredError(quote, outcome) { return (quote - outcome) * (quote - outcome); }
    function logLoss(quote, outcome) { return -Math.log(outcome === 1 ? quote : 1 - quote); }
    function mean(markets, score, quoteKey) {
        var total = 0;
        markets.forEach(function (market) { total += score(market[quoteKey], market.approved); });
        return total / markets.length;
    }

    var approvedMarkets = MARKETS.filter(function (market) { return market.approved === 1; })
        .sort(function (first, second) { return second.cutoffQuote - first.cutoffQuote; });
    var rejectedMarkets = MARKETS.filter(function (market) { return market.approved === 0; })
        .sort(function (first, second) { return second.cutoffQuote - first.cutoffQuote; });

    figure.title("The outcomes stay fixed; only the quotes move after the cutoff");
    figure.lede("Each row is one of the 37 markets. Switch the evaluation timestamp and watch which quotes moved toward their outcome.");

    var timestampChoice = figure.choice({
        id: "timestamp", label: "evaluation timestamp", value: "cutoff",
        options: [
            { value: "cutoff", label: "Announced cutoff, September 16" },
            { value: "later", label: "Website snapshot, October 14" }
        ]
    });

    var approvedTop = 52;
    var rejectedTop = approvedTop + approvedMarkets.length * ROW_PITCH + 34;
    var plotBottom = rejectedTop + rejectedMarkets.length * ROW_PITCH + 6;
    var plot = figure.plot({ width: 380, height: plotBottom + 34, margin: { top: 0, right: 16, bottom: 0, left: 16 }, label: "YES quotes of the 37 markets at the two evaluation timestamps" });
    figure.legend([
        { label: "moved toward the outcome after the cutoff", color: colors.green },
        { label: "moved away from it", color: colors.red, dash: true }
    ]);
    var message = figure.message();
    var stats = figure.stats();

    figure.draw(function () {
        var selectedKey = timestampChoice.value === "later" ? "laterQuote" : "cutoffQuote";
        var otherKey = selectedKey === "laterQuote" ? "cutoffQuote" : "laterQuote";

        plot.clear();
        plot.domain([0, 1], [0, 1]);
        [0, 0.25, 0.5, 0.75, 1].forEach(function (tick) {
            plot.el("line", { x1: plot.px(tick), y1: approvedTop - 6, x2: plot.px(tick), y2: plotBottom, stroke: colors.grid, "stroke-width": 1 });
            plot.text(plot.px(tick), plotBottom + 14, format.number(tick, 2), { anchor: "middle", color: colors.muted, size: 11, mono: true });
        });
        plot.text(plot.px(0.5), plotBottom + 29, "raw YES quote", { anchor: "middle", color: colors.muted, size: 11.5 });

        function drawGroup(markets, top, heading, outcome) {
            plot.text(plot.px(0), top - 12, heading, { color: colors.ink, size: 12, weight: 600 });
            plot.el("line", {
                x1: plot.px(outcome), y1: top - 5, x2: plot.px(outcome), y2: top + markets.length * ROW_PITCH - 2,
                stroke: colors.strong, "stroke-width": 2.5
            });
            markets.forEach(function (market, index) {
                var y = top + index * ROW_PITCH + 2;
                var movedToward = Math.abs(market.laterQuote - outcome) < Math.abs(market.cutoffQuote - outcome);
                plot.el("line", {
                    x1: plot.px(market.cutoffQuote), y1: y, x2: plot.px(market.laterQuote), y2: y,
                    stroke: movedToward ? colors.green : colors.red, "stroke-width": 2, "stroke-dasharray": movedToward ? null : "3 2"
                });
                plot.el("circle", { cx: plot.px(market[otherKey]), cy: y, r: 2, fill: colors.panel, stroke: colors.muted, "stroke-width": 1 });
                plot.el("circle", { cx: plot.px(market[selectedKey]), cy: y, r: 3, fill: colors.strong });
            });
        }
        drawGroup(approvedMarkets, approvedTop, "Approved (17): a perfect quote is 1", 1);
        drawGroup(rejectedMarkets, rejectedTop, "Rejected (20): a perfect quote is 0", 0);
        plot.text(plot.px(0), 13, "● scored quote   ○ quote at the other timestamp", { color: colors.muted, size: 11 });

        var cutoffBrier = mean(MARKETS, squaredError, "cutoffQuote");
        var laterBrier = mean(MARKETS, squaredError, "laterQuote");
        var selectedBrier = mean(MARKETS, squaredError, selectedKey);
        var selectedLogLoss = mean(MARKETS, logLoss, selectedKey);
        var text;
        if (selectedKey === "cutoffQuote") {
            text = "Scored at the announced cutoff, the 37 raw YES quotes have a mean Brier score of " + format.number(cutoffBrier, 5) +
                " and a mean log loss of " + format.number(selectedLogLoss, 5) + ". Switch to the later snapshot: the outcome lines stay where they are and only the quotes move.";
        } else {
            text = "Scored on the October 14 quotes, the same markets and outcomes have a mean Brier score of " + format.number(laterBrier, 5) + ", " +
                format.number((1 - laterBrier / cutoffBrier) * 100, 1) + "% lower. Most of the change is in the 17 approved grants, whose mean squared error fell from " +
                format.number(mean(approvedMarkets, squaredError, "cutoffQuote"), 3) + " to " + format.number(mean(approvedMarkets, squaredError, "laterQuote"), 3) +
                "; for the 20 rejected grants it went from " + format.number(mean(rejectedMarkets, squaredError, "cutoffQuote"), 3) + " to " +
                format.number(mean(rejectedMarkets, squaredError, "laterQuote"), 3) + ". None of that can be credited to forecasting before the deadline.";
        }
        message.set(text);
        stats.set([
            { label: "mean Brier score", value: format.number(selectedBrier, 5), tone: "good" },
            { label: "mean log loss", value: format.number(selectedLogLoss, 5), tone: "good" },
            { label: "Brier score vs cutoff", value: selectedKey === "cutoffQuote" ? "0%" : "-" + format.number((1 - laterBrier / cutoffBrier) * 100, 1) + "%", tone: selectedKey === "cutoffQuote" ? "muted" : "warn" }
        ]);
    });

    figure.note("Data: the post's 37-market CSV, with raw YES quotes treated as probabilities and not normalized. The cutoff quotes are from Optimism block 156,995,011 (September 16, 19:59:59 UTC). Rows are sorted by cutoff quote within each group.");
});
