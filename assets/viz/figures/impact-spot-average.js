/* Post: actually-impact-futures. Idea: spot is the probability-weighted average of the two conditional prices,
   so a small probability move shifts spot by that move times the spread. */
DistbitViz.register("impact-spot-average", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var PRICE_B = 100000;

    figure.title("Spot sits between the two conditional prices");
    figure.lede("Drag the probability. Each percentage point moves spot one percent of the way from price_b to price_a.");

    var probability = figure.slider({
        id: "probability", label: "probability_a", min: 0, max: 99, step: 1, value: 40,
        format: function (value) { return value + "%"; }
    });
    var spread = figure.slider({
        id: "spread", label: "price_a - price_b", min: 2000, max: 20000, step: 1000, value: 10000,
        format: function (value) { return format.money(value); }
    });

    var plot = figure.plot({ width: 380, height: 100, label: "Spot between price_b and price_a" });
    var message = figure.message();
    var stats = figure.stats();

    figure.draw(function () {
        var probabilityA = probability.value / 100;
        var priceA = PRICE_B + spread.value;
        var spot = probabilityA * priceA + (1 - probabilityA) * PRICE_B;
        var nextSpot = (probabilityA + 0.01) * priceA + (1 - probabilityA - 0.01) * PRICE_B;
        var trackLeft = 34;
        var trackRight = 346;
        var trackY = 48;
        var spotX = trackLeft + probabilityA * (trackRight - trackLeft);
        var nextX = trackLeft + (probabilityA + 0.01) * (trackRight - trackLeft);

        plot.clear();
        plot.el("line", { x1: trackLeft, y1: trackY, x2: trackRight, y2: trackY, stroke: colors.line, "stroke-width": 2 });
        plot.el("line", { x1: trackLeft, y1: trackY - 9, x2: trackLeft, y2: trackY + 9, stroke: colors.muted, "stroke-width": 2 });
        plot.el("line", { x1: trackRight, y1: trackY - 9, x2: trackRight, y2: trackY + 9, stroke: colors.muted, "stroke-width": 2 });
        plot.text(trackLeft, trackY + 26, "price_b", { anchor: "middle", color: colors.muted, size: 11.5 });
        plot.text(trackLeft, trackY + 41, format.money(PRICE_B), { anchor: "middle", color: colors.ink, size: 11.5, mono: true });
        plot.text(trackRight, trackY + 26, "price_a", { anchor: "middle", color: colors.muted, size: 11.5 });
        plot.text(trackRight, trackY + 41, format.money(priceA), { anchor: "middle", color: colors.ink, size: 11.5, mono: true });
        plot.el("line", { x1: trackLeft, y1: trackY, x2: spotX, y2: trackY, stroke: colors.green, "stroke-width": 4 });
        plot.el("rect", { x: spotX - 2, y: trackY - 13, width: 4, height: 26, rx: 1, fill: colors.green });
        plot.el("rect", { x: nextX - 1, y: trackY - 17, width: 2, height: 34, fill: colors.amber });
        var anchor = probabilityA < 0.18 ? "start" : (probabilityA > 0.82 ? "end" : "middle");
        plot.text(spotX, trackY - 22, "spot " + format.money(spot), { anchor: anchor, color: colors.green, size: 13, mono: true });

        var move = nextSpot - spot;
        message.set(
            "A move from " + probability.value + "% to " + (probability.value + 1) + "% lifts spot from " + format.money(spot) +
            " to " + format.money(nextSpot) + " (the amber mark). " + format.money(move) + " divided by 0.01 gives back " +
            format.money(spread.value) + ", the spread."
        );
        stats.set([
            { label: "spot", value: format.money(spot), tone: "good" },
            { label: "spot move per point", value: format.money(move), tone: "warn" },
            { label: "move / probability change", value: format.money(move / 0.01) }
        ]);
    });

    figure.note("This holds while the two conditional prices stay put. If news moves them at the same time as the probability, the ratio no longer returns the spread, which is the subject of the next paragraphs.");
});
