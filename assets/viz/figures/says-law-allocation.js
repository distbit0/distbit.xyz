/* Post: say-s-law-of-markets. Idea: saving is demand for future goods, so total demand equals total production
   whatever is saved; goods go unsold only where production is aimed differently from demand, and the unsold amount
   is matched by unmet demand for the other good. */
DistbitViz.register("says-law-allocation", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var TOTAL_PRODUCTION = 100;

    figure.title("Goods go unsold because of where production is aimed, not because total demand is short");
    figure.lede("Production of 100 earns an income of 100. Set how much of it consumers save and how much production Alice aims at present goods. Then make production follow demand.");

    var savingSlider = figure.slider({
        id: "saving", label: "income saved (demand for future good y)", min: 0, max: 100, step: 5, value: 40,
        format: function (value) { return value + " of 100"; }
    });
    var presentProductionSlider = figure.slider({
        id: "present-production", label: "production aimed at present good x", min: 0, max: 100, step: 5, value: 80,
        format: function (value) { return value + " of 100"; }
    });
    figure.button("Make production follow demand", function () {
        presentProductionSlider.set(TOTAL_PRODUCTION - savingSlider.value);
    });

    var plot = figure.plot({ width: 380, height: 232, margin: { top: 0, right: 0, bottom: 0, left: 0 }, label: "Production and demand for present goods, future goods and all goods" });
    figure.legend([
        { label: "produced", color: colors.green },
        { label: "demanded", color: colors.cyan },
        { label: "unsold", color: colors.red },
        { label: "demand not met", color: colors.amber }
    ]);
    var message = figure.message();
    var stats = figure.stats();

    figure.draw(function () {
        var futureDemand = savingSlider.value;
        var presentDemand = TOTAL_PRODUCTION - futureDemand;
        var presentProduced = presentProductionSlider.value;
        var futureProduced = TOTAL_PRODUCTION - presentProduced;
        var unsoldPresent = Math.max(0, presentProduced - presentDemand);
        var unsoldFuture = Math.max(0, futureProduced - futureDemand);
        var unsold = unsoldPresent + unsoldFuture;

        var barLeft = 84;
        var unitWidth = 1.65;
        plot.clear();

        function bar(top, name, amount, color, excess, excessColor, excessWord) {
            plot.text(barLeft - 8, top + 11, name, { anchor: "end", color: colors.muted, size: 11.5 });
            var matched = amount - excess;
            plot.el("rect", { x: barLeft, y: top, width: Math.max(0.5, matched * unitWidth), height: 14, fill: color });
            if (excess > 0) {
                plot.el("rect", { x: barLeft + matched * unitWidth, y: top, width: excess * unitWidth, height: 14, fill: excessColor });
            }
            plot.text(barLeft + amount * unitWidth + 6, top + 11, amount + (excess > 0 ? " (" + excess + " " + excessWord + ")" : ""), {
                color: excess > 0 ? excessColor : colors.strong, size: 11.5, mono: true
            });
        }
        function group(top, heading, produced, demanded) {
            var overProduced = Math.max(0, produced - demanded);
            var underProduced = Math.max(0, demanded - produced);
            plot.text(8, top, heading, { color: colors.ink, size: 12, weight: 600 });
            bar(top + 8, "produced", produced, colors.green, overProduced, colors.red, "unsold");
            bar(top + 26, "demanded", demanded, colors.cyan, underProduced, colors.amber, "not met");
        }
        group(14, "Present good x", presentProduced, presentDemand);
        group(88, "Future good y", futureProduced, futureDemand);
        group(162, "All goods", TOTAL_PRODUCTION, TOTAL_PRODUCTION);
        plot.el("line", { x1: 8, y1: 144, x2: 372, y2: 144, stroke: colors.line, "stroke-width": 1 });
        plot.text(8, 224, "Totals match at 100 whatever the two sliders say.", { color: colors.muted, size: 11.5 });

        var demandSentence = "Consumers spend " + presentDemand + " on present good x and save " + futureDemand + ", which is demand for " + futureDemand + " of future good y.";
        var text;
        if (unsold === 0) {
            text = demandSentence + " Production is aimed the same way, so nothing is unsold. This holds at any level of saving: saving moves demand from present goods to future goods and does not reduce it.";
        } else {
            var gluttedGood = unsoldPresent > 0 ? "present good x" : "future good y";
            var scarceGood = unsoldPresent > 0 ? "future good y" : "present good x";
            text = demandSentence + " Alice has aimed " + presentProduced + " of production at present goods and " + futureProduced + " at future goods. So " + unsold + " of " + gluttedGood +
                " goes unsold while demand for " + unsold + " of " + scarceGood + " is not met. Total demand equals total production at 100: the unsold goods are a misallocation, not insufficient aggregate demand.";
        }
        message.set(text);
        stats.set([
            { label: "total produced", value: format.number(TOTAL_PRODUCTION) },
            { label: "total demanded", value: format.number(TOTAL_PRODUCTION) },
            { label: "unsold", value: format.number(unsold), tone: unsold > 0 ? "bad" : "good" },
            { label: "demand not met", value: format.number(unsold), tone: unsold > 0 ? "warn" : "good" }
        ]);
    });

    figure.note("Assumptions: production is fixed at 100 units and its producers are paid 100 for it whether or not it later sells, all income is either spent on present goods or saved, saving is demand for future goods as in the post, and prices do not adjust, so a mismatch shows up as unsold goods. Government intervention and the unemployment case in the post's last point are left out.");
});
