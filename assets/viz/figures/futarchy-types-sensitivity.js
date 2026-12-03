/* Post: the-different-types-of-futarchy. Idea: traders price an impact only when it is a larger percentage change
   than their capital cost, and the same absolute impact is a larger percentage of a KPI focused on the area the
   proposal affects than of the whole organisation's metric. */
DistbitViz.register("futarchy-types-sensitivity", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var IMPACT_ON_WHOLE = 3;
    var GAUGE_MAXIMUM = 60;

    figure.title("A focused KPI lifts a small impact above traders' capital cost");
    figure.lede("A proposal is worth 3% of the whole organisation's metric, and traders' capital cost is 10%, as in the post's example. Narrow the KPI to the area the proposal affects.");

    var kpiScope = figure.slider({
        id: "scope", label: "share of the organisation's metric the KPI covers", min: 5, max: 100, step: 5, value: 100,
        format: function (value) { return value === 100 ? "100% (the whole)" : value + "%"; }
    });
    var capitalCost = figure.slider({
        id: "cost", label: "traders' capital cost over the market's duration", min: 2, max: 20, step: 1, value: 10,
        format: function (value) { return value + "%"; }
    });

    var plot = figure.plot({ width: 380, height: 206, label: "The proposal's impact against the whole metric and against the KPI, compared with traders' capital cost" });
    var message = figure.message();
    var stats = figure.stats();

    figure.draw(function () {
        var scope = kpiScope.value;
        var cost = capitalCost.value;
        var impactOnKpi = IMPACT_ON_WHOLE / (scope / 100);
        var worthPricing = impactOnKpi > cost;
        var breakEvenScope = IMPACT_ON_WHOLE / cost * 100;

        plot.clear();
        var left = 16;
        var right = 364;
        var fullWidth = right - left;
        var impactWidth = fullWidth * IMPACT_ON_WHOLE / 100;

        /* The same absolute impact, drawn against the whole metric and against the KPI's part of it. */
        plot.text(left, 14, "Whole organisation's metric", { color: colors.ink, size: 12 });
        plot.text(right, 14, "impact = " + format.number(IMPACT_ON_WHOLE, 0) + "%", { anchor: "end", color: colors.strong, size: 12, mono: true, weight: 600 });
        plot.el("rect", { x: left, y: 22, width: fullWidth, height: 16, fill: "#3a3a3a" });
        plot.el("rect", { x: left, y: 22, width: impactWidth, height: 16, fill: colors.green });

        plot.text(left, 64, "Part the KPI covers", { color: colors.ink, size: 12 });
        plot.text(right, 64, "impact = " + format.number(impactOnKpi, 1) + "%", { anchor: "end", color: colors.strong, size: 12, mono: true, weight: 600 });
        plot.el("rect", { x: left, y: 72, width: fullWidth * scope / 100, height: 16, fill: "#3a3a3a" });
        plot.el("rect", { x: left, y: 72, width: impactWidth, height: 16, fill: colors.green });
        plot.text(left, 103, "the green slice is the same size in both bars", { color: colors.muted, size: 11.5 });

        /* Gauge: the impact as a percentage of the KPI against the capital-cost threshold. */
        function gaugeX(percent) { return left + Math.min(percent, GAUGE_MAXIMUM) / GAUGE_MAXIMUM * fullWidth; }
        var gaugeTop = 140;
        plot.text(left, 132, "Trader's gain from pricing the impact", { color: colors.ink, size: 12 });
        plot.el("rect", { x: left, y: gaugeTop, width: fullWidth, height: 16, fill: "none", stroke: colors.line, "stroke-width": 1 });
        plot.el("rect", { x: left, y: gaugeTop, width: gaugeX(impactOnKpi) - left, height: 16, fill: worthPricing ? colors.green : colors.amber });
        plot.el("line", { x1: gaugeX(cost), y1: gaugeTop - 5, x2: gaugeX(cost), y2: gaugeTop + 21, stroke: colors.strong, "stroke-width": 2 });
        [0, 20, 40, 60].forEach(function (tick) {
            plot.text(gaugeX(tick), gaugeTop + 34, tick + "%", { anchor: tick === 0 ? "start" : (tick === GAUGE_MAXIMUM ? "end" : "middle"), color: colors.muted, size: 11, mono: true });
        });
        plot.text(gaugeX(cost) + 5, gaugeTop + 50, "capital cost " + cost + "%", { anchor: "start", color: colors.strong, size: 11.5 });
        plot.el("line", { x1: gaugeX(cost), y1: gaugeTop + 21, x2: gaugeX(cost), y2: gaugeTop + 52, stroke: colors.strong, "stroke-width": 1, "stroke-dasharray": "2 3" });

        var text;
        if (scope === 100) {
            text = "Measured against the whole organisation, as an asset price is, the proposal is a " + format.number(impactOnKpi, 1) + "% change. ";
        } else {
            text = "Against a KPI that covers " + scope + "% of the organisation's metric, the same impact is a " + format.number(impactOnKpi, 1) + "% change. ";
        }
        if (worthPricing) {
            text += "That is above traders' " + cost + "% capital cost, so pricing it accurately pays.";
        } else {
            text += "Traders give up " + cost + "% by locking capital for the market's duration, so pricing the impact is not worth their while.";
            if (breakEvenScope < 100) {
                text += " A KPI that covers less than " + format.number(breakEvenScope, Number.isInteger(breakEvenScope) ? 0 : 1) + "% of the organisation's metric would lift the same impact above their cost.";
            }
        }
        message.set(text);
        stats.set([
            { label: "impact as % of the KPI", value: format.number(impactOnKpi, 1) + "%", tone: worthPricing ? "good" : "warn" },
            { label: "traders' capital cost", value: cost + "%" },
            { label: "worth pricing", value: worthPricing ? "yes" : "no", tone: worthPricing ? "good" : "warn" }
        ]);
    });

    figure.note("Assumes the proposal's whole effect falls inside the part the KPI covers, and that a trader's gain from pricing the impact is its percentage change in the KPI, without leverage. The 3% impact and the 10% capital cost are the post's example. Leverage and yield-bearing collateral raise sensitivity in other ways.");
});
