/* Post: actually-impact-futures. Idea: settling to the market's own average makes every price self-consistent;
   any chance q of settling from the conditional spread leaves the true spread as the only self-consistent price. */
DistbitViz.register("impact-fixed-point", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var TRUE_SPREAD = 10000;

    figure.title("A chance of conditional settlement leaves one stable price");
    figure.lede("Set the price traders coordinate on, then the chance that settlement reads the conditional markets. Try a chance of zero.");

    var chance = figure.slider({
        id: "chance", label: "chance of conditional settlement (q)", min: 0, max: 100, step: 5, value: 25,
        format: function (value) { return value + "%"; }
    });
    var price = figure.slider({
        id: "price", label: "price traders coordinate on (x)", min: 0, max: 20000, step: 500, value: 5000,
        format: function (value) { return format.money(value); }
    });

    figure.legend([
        { label: "expected settlement", color: colors.green },
        { label: "settlement = price", color: colors.muted, dash: true }
    ]);
    var plot = figure.plot({ width: 380, height: 250, label: "Expected settlement against the price traders coordinate on" });
    var message = figure.message();
    var stats = figure.stats();

    figure.draw(function () {
        var q = chance.value / 100;
        var x = price.value;
        var expectedSettlement = q * TRUE_SPREAD + (1 - q) * x;
        var gap = expectedSettlement - x;

        plot.clear();
        plot.domain([0, 20000], [0, 20000]);
        var thousands = function (tick) { return "$" + tick / 1000 + "k"; };
        plot.axes({
            xTicks: [0, 5000, 10000, 15000, 20000], xFormat: thousands,
            yTicks: [0, 5000, 10000, 15000, 20000], yFormat: thousands,
            xLabel: "price traders coordinate on", yLabel: "expected settlement"
        });
        plot.line([[0, 0], [20000, 20000]], { color: colors.muted, dash: "4 4", width: 1.5 });
        plot.line([[0, q * TRUE_SPREAD], [20000, q * TRUE_SPREAD + (1 - q) * 20000]], { color: colors.green, width: 2.5 });
        if (q > 0) {
            plot.dot(TRUE_SPREAD, TRUE_SPREAD, { color: colors.strong, radius: 5, hollow: true });
            plot.label(TRUE_SPREAD, TRUE_SPREAD, "true spread", { dx: 9, dy: 14, color: colors.strong, size: 11.5 });
        }
        if (Math.abs(gap) > 0) {
            plot.el("line", {
                x1: plot.px(x), y1: plot.py(x), x2: plot.px(x), y2: plot.py(expectedSettlement),
                stroke: colors.amber, "stroke-width": 3
            });
        }
        plot.dot(x, expectedSettlement, { color: colors.green, radius: 4.5 });
        plot.dot(x, x, { color: colors.muted, radius: 3.5 });

        var text;
        if (q === 0) {
            text = "With no chance of conditional settlement, the contract settles to its own price. Expected settlement equals " + format.money(x) +
                " wherever traders put it, so every price is self-consistent and nothing selects the true spread. This is the first design's circularity.";
        } else if (gap === 0) {
            text = "At the true spread, expected settlement equals the price. This is the only price with no expected profit for either side.";
        } else {
            text = "At " + format.money(x) + ", expected settlement is " + format.money(expectedSettlement) + ". A trader who " + (gap > 0 ? "buys" : "sells") +
                " expects to gain " + format.money(Math.abs(gap)) + " per claim (the amber gap), which pushes the price toward " + format.money(TRUE_SPREAD) +
                ". A smaller chance shrinks that gain, so the anchor weakens.";
        }
        message.set(text);
        stats.set([
            { label: "expected settlement", value: format.money(expectedSettlement), tone: "good" },
            { label: "expected gain from correcting", value: format.money(Math.abs(gap)), tone: gap === 0 ? "muted" : "warn" }
        ]);
    });

    figure.note("The true conditional spread is fixed at $10,000 here. Expected settlement is q · spread + (1 - q) · x.");
});
