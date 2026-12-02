/* Post: actually-impact-futures. Idea: a single conditional market recovers the spread by dividing by a probability,
   so a small probability amplifies input errors. */
DistbitViz.register("impact-amplification", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var TRUE_SPREAD = 10;

    figure.title("Dividing by a small probability amplifies errors");
    figure.lede("Move the probability of outcome A and see what a $1 error in an input does to each single-market estimate of a $10 spread.");

    var probability = figure.slider({
        id: "probability", label: "probability_a", min: 2, max: 98, step: 1, value: 5,
        format: function (value) { return value + "%"; }
    });

    figure.legend([
        { label: "estimate from the outcome-B market", color: colors.amber },
        { label: "estimate from the outcome-A market", color: colors.cyan }
    ]);
    var plot = figure.plot({ width: 380, height: 240, label: "Error in the estimated spread per $1 of input error, by probability" });
    var message = figure.message();
    var stats = figure.stats();

    function logScale(value) { return Math.log(value) / Math.LN10; }

    figure.draw(function () {
        var probabilityA = probability.value / 100;
        var errorFromB = 1 / probabilityA;
        var errorFromA = 1 / (1 - probabilityA);
        var gapUsedByB = TRUE_SPREAD * probabilityA;
        var gapUsedByA = TRUE_SPREAD * (1 - probabilityA);

        plot.clear();
        plot.domain([0, 1], [0, logScale(60)]);
        plot.axes({
            xTicks: [0, 0.25, 0.5, 0.75, 1],
            xFormat: function (tick) { return Math.round(tick * 100) + "%"; },
            yTicks: [1, 2, 5, 10, 20, 50].map(logScale),
            yFormat: function (tick) { return "$" + Math.round(Math.pow(10, tick)); },
            xLabel: "probability_a",
            yLabel: "error in estimated spread per $1 input error (log scale)"
        });
        var probabilities = DistbitViz.range(0.02, 0.98, 97);
        plot.line(probabilities.map(function (value) { return [value, logScale(1 / value)]; }), { color: colors.amber });
        plot.line(probabilities.map(function (value) { return [value, logScale(1 / (1 - value))]; }), { color: colors.cyan });
        plot.vline(probabilityA, { color: colors.faint });
        plot.dot(probabilityA, logScale(errorFromB), { color: colors.amber, radius: 4.5 });
        plot.dot(probabilityA, logScale(errorFromA), { color: colors.cyan, radius: 4.5 });

        message.set(
            "At " + probability.value + "%, spot minus price_b is only " + format.money(gapUsedByB, 2) + " of the $10 spread, so the outcome-B estimate divides by " +
            format.number(probabilityA, 2) + " and a $1 error becomes " + format.money(errorFromB, 2) + ". The outcome-A estimate uses a " +
            format.money(gapUsedByA, 2) + " gap and divides by " + format.number(1 - probabilityA, 2) + ", so the same error becomes " + format.money(errorFromA, 2) + "."
        );
        stats.set([
            { label: "from the B market", value: format.money(errorFromB, 2), tone: "warn" },
            { label: "from the A market", value: format.money(errorFromA, 2), tone: "accent" },
            { label: "value of a $1 A claim", value: format.money(probabilityA, 2) }
        ]);
    });

    figure.note("The estimate with less amplification comes from the market on the unlikely outcome. Its claims are worth little, so the same nominal liquidity commits less capital and the quote is easier to move.");
});
