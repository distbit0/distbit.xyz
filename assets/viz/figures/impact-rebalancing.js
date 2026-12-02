/* Post: actually-impact-futures. Idea: a hedge made of a fixed number of outcome claims is sized for the old spread
   when news revises it, so the hedger's wealth moves; an impact claim adjusts with the spread. */
DistbitViz.register("impact-rebalancing", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var PRICE_B = 100000;
    var OLD_PRICE_A = 110000;
    var OLD_PROBABILITY = 0.5;
    var CLAIMS_HELD = 10000;

    figure.title("A fixed number of claims is sized for the old spread");
    figure.lede("News changes Bitcoin's price under outcome A. Set the new price, and whether the same news also moves the probability.");

    var newPriceA = figure.slider({
        id: "price-a", label: "price_a after the news", min: 100000, max: 130000, step: 1000, value: 120000,
        format: function (value) { return format.money(value); }
    });
    var newProbability = figure.slider({
        id: "probability", label: "probability_a after the news", min: 10, max: 90, step: 5, value: 50,
        format: function (value) { return value + "%"; }
    });

    var plot = figure.plot({ width: 380, height: 150, margin: { top: 10, right: 30, bottom: 30, left: 30 }, label: "Wealth change for each hedger" });
    figure.legend([
        { label: "old probability × revision", color: colors.green },
        { label: "mis-sized part × probability move", color: colors.amber }
    ]);
    var message = figure.message();
    var stats = figure.stats();

    figure.draw(function () {
        var probabilityAfter = newProbability.value / 100;
        var revision = newPriceA.value - OLD_PRICE_A;
        var oldSpot = OLD_PROBABILITY * OLD_PRICE_A + (1 - OLD_PROBABILITY) * PRICE_B;
        var newSpot = probabilityAfter * newPriceA.value + (1 - probabilityAfter) * PRICE_B;
        var bitcoinChange = newSpot - oldSpot;
        var claimsChange = -CLAIMS_HELD * (probabilityAfter - OLD_PROBABILITY);
        var fixedHedgerChange = bitcoinChange + claimsChange;
        var revisionPart = OLD_PROBABILITY * revision;
        var misSizedPart = (probabilityAfter - OLD_PROBABILITY) * revision;
        var impactClaimChange = -(probabilityAfter * (newPriceA.value - PRICE_B) - OLD_PROBABILITY * (OLD_PRICE_A - PRICE_B));
        var impactHedgerChange = bitcoinChange + impactClaimChange;

        plot.clear();
        plot.domain([-20000, 20000], [0, 1]);
        var zeroX = plot.px(0);
        [-20000, -10000, 0, 10000, 20000].forEach(function (tick) {
            plot.el("line", { x1: plot.px(tick), y1: 34, x2: plot.px(tick), y2: 118, stroke: tick === 0 ? colors.muted : colors.grid, "stroke-width": 1 });
            plot.text(plot.px(tick), 134, tick === 0 ? "$0" : (tick > 0 ? "+$" : "-$") + Math.abs(tick) / 1000 + "k", { anchor: "middle", color: colors.muted, size: 11, mono: true });
        });

        plot.text(8, 28, "Fixed claims: short 10,000 outcome-A claims", { color: colors.ink, size: 12 });
        var cursor = 0;
        [[revisionPart, colors.green], [misSizedPart, colors.amber]].forEach(function (segment) {
            var start = cursor;
            var end = cursor + segment[0];
            var left = Math.min(plot.px(start), plot.px(end));
            plot.el("rect", { x: left, y: 38, width: Math.abs(plot.px(end) - plot.px(start)), height: 18, fill: segment[1], opacity: 0.9 });
            cursor = end;
        });
        plot.el("line", { x1: plot.px(fixedHedgerChange), y1: 34, x2: plot.px(fixedHedgerChange), y2: 60, stroke: colors.strong, "stroke-width": 2 });

        plot.text(8, 86, "Impact claim: short one outcome-A impact claim", { color: colors.ink, size: 12 });
        plot.el("line", { x1: plot.px(impactHedgerChange), y1: 94, x2: plot.px(impactHedgerChange), y2: 116, stroke: colors.cyan, "stroke-width": 4 });
        plot.el("line", { x1: zeroX, y1: 34, x2: zeroX, y2: 118, stroke: colors.muted, "stroke-width": 1 });

        var text;
        if (revision === 0) {
            text = "With no change in the spread, both hedges hold: a probability move alone needs no rebalancing.";
        } else {
            text = "The fixed-claim hedger's wealth moves by " + format.signedMoney(fixedHedgerChange) + ". " +
                format.signedMoney(revisionPart) + " is the old probability (50%) times the " + format.money(Math.abs(revision)) +
                " revision, which lands before any resize is possible.";
            if (misSizedPart !== 0) {
                text += " " + format.signedMoney(misSizedPart) + " more comes from the " + format.money(Math.abs(revision)) +
                    " of spread the hedge did not cover moving with the " + Math.abs(Math.round((probabilityAfter - OLD_PROBABILITY) * 100)) +
                    "-point probability change.";
            } else {
                text += " While probability stays at 50%, the mis-sized hedge costs nothing more, so the resize can wait.";
            }
        }
        message.set(text);
        stats.set([
            { label: "claims needed now", value: format.number(newPriceA.value - PRICE_B) },
            { label: "fixed-claim hedger", value: format.signedMoney(fixedHedgerChange), tone: fixedHedgerChange === 0 ? "muted" : "warn" },
            { label: "impact-claim hedger", value: format.signedMoney(impactHedgerChange).replace("+$0", "$0").replace("-$0", "$0"), tone: "accent" }
        ]);
    });

    figure.note("Start: one Bitcoin, priced at $110,000 under outcome A and $100,000 under outcome B, with A at 50%. Changes are marked to market at fair prices before any rebalancing trade; spreads and fees are left out.");
});
