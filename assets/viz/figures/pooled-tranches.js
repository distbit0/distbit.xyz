/* Post: pooled-rare-event-count-markets. Idea: with coverage capped at c winners the insurer's top-up in a state is
   min(K - 1, c - 1), which is one dollar per layer from the second winner to the c-th, so each layer costs the price
   of K >= r; the scalar count price cannot give those tail prices. */
DistbitViz.register("pooled-tranches", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var EVENT_COUNT = 5;
    var EVENT_PROBABILITY = 0.1;
    var GRID_LEFT = 46;
    var COLUMN_WIDTH = 42;
    var COLUMN_PITCH = 48;
    var GRID_TOP = 28;
    var ROW_HEIGHT = 24;
    var ROW_PITCH = 28;
    var ORDINALS = ["1st", "2nd", "3rd", "4th", "5th"];

    figure.title("Each layer of coverage costs one tail price of the winner count");
    figure.lede("Each column is a state with K winners, each owed $1. Raise the cap to add layers, then raise the dependence and watch the later layers reprice.");

    var capSlider = figure.slider({
        id: "cap", label: "coverage cap c: full $1 payouts up to c winners", min: 1, max: EVENT_COUNT, step: 1, value: 3,
        format: function (value) { return String(value); }
    });
    var dependenceSlider = figure.slider({
        id: "dependence", label: "chance the five events share one cause", min: 0, max: 50, step: 5, value: 0,
        format: function (value) { return value + "%"; }
    });

    var plot = figure.plot({ width: 380, height: 226, label: "Who pays each winner's dollar in each state, and the price of each layer" });
    var message = figure.message();
    var stats = figure.stats();

    function binomialProbability(successes, trials, probability) {
        var combinations = 1;
        for (var index = 0; index < successes; index += 1) {
            combinations = combinations * (trials - index) / (index + 1);
        }
        return combinations * Math.pow(probability, successes) * Math.pow(1 - probability, trials - successes);
    }

    function priceText(value) {
        if (value > 0 && value < 0.00005) { return "<0.0001"; }
        return format.number(value, 4);
    }

    figure.draw(function () {
        var cap = capSlider.value;
        var sharedCauseChance = dependenceSlider.value / 100;
        /* q_k: with the shared-cause chance all five events occur together or not at all; otherwise independent. */
        var countPrices = [];
        for (var count = 0; count <= EVENT_COUNT; count += 1) {
            var price = (1 - sharedCauseChance) * binomialProbability(count, EVENT_COUNT, EVENT_PROBABILITY);
            if (count === EVENT_COUNT) { price += sharedCauseChance * EVENT_PROBABILITY; }
            if (count === 0) { price += sharedCauseChance * (1 - EVENT_PROBABILITY); }
            countPrices.push(price);
        }
        /* tailPrices[r] is the price of K >= r. */
        var tailPrices = [];
        for (var threshold = 0; threshold <= EVENT_COUNT + 1; threshold += 1) {
            var tail = 0;
            for (var winners = threshold; winners <= EVENT_COUNT; winners += 1) { tail += countPrices[winners]; }
            tailPrices.push(tail);
        }
        var expectedCount = 0;
        var expectedLoss = 0;
        countPrices.forEach(function (price, winners) {
            expectedCount += price * winners;
            if (winners >= 2) { expectedLoss += price * Math.min(winners - 1, cap - 1); }
        });
        var scalarCountPrice = expectedCount / EVENT_COUNT;
        var haircutPrice = tailPrices[cap + 1];

        plot.clear();
        plot.text(GRID_LEFT - 6, 16, "winner", { anchor: "end", color: colors.muted, size: 11 });
        plot.text(GRID_LEFT + 5 * COLUMN_PITCH + 2, 16, "layer price", { color: colors.muted, size: 11 });
        for (var layer = 1; layer <= EVENT_COUNT; layer += 1) {
            var rowTop = GRID_TOP + (EVENT_COUNT - layer) * ROW_PITCH;
            var covered = layer >= 2 && layer <= cap;
            plot.text(GRID_LEFT - 6, rowTop + 16, ORDINALS[layer - 1], { anchor: "end", color: colors.muted, size: 11 });
            for (var column = layer; column <= EVENT_COUNT; column += 1) {
                var cellLeft = GRID_LEFT + (column - 1) * COLUMN_PITCH;
                var cellKind = layer === 1 ? "pool" : (covered ? "top-up" : "unpaid");
                if (cellKind === "unpaid") {
                    plot.el("rect", { x: cellLeft + 0.5, y: rowTop + 0.5, width: COLUMN_WIDTH - 1, height: ROW_HEIGHT - 1, fill: "none", stroke: colors.faint, "stroke-dasharray": "3 3", rx: 2 });
                } else {
                    plot.el("rect", { x: cellLeft, y: rowTop, width: COLUMN_WIDTH, height: ROW_HEIGHT, fill: cellKind === "pool" ? colors.green : colors.amber, rx: 2 });
                }
                plot.text(cellLeft + COLUMN_WIDTH / 2, rowTop + 16, cellKind, { anchor: "middle", color: cellKind === "unpaid" ? colors.muted : "#000", size: 11 });
            }
            var layerLabelX = GRID_LEFT + 5 * COLUMN_PITCH + 2;
            if (layer === 1) {
                plot.text(layerLabelX, rowTop + 16, "shared $1", { color: colors.green, size: 11 });
            } else {
                plot.text(layerLabelX, rowTop + 16, "K≥" + layer + " " + priceText(tailPrices[layer]), { color: covered ? colors.amber : colors.faint, size: 11, mono: true });
            }
        }
        var footerTop = GRID_TOP + EVENT_COUNT * ROW_PITCH;
        plot.text(GRID_LEFT - 6, footerTop + 12, "state", { anchor: "end", color: colors.muted, size: 11 });
        plot.text(GRID_LEFT - 6, footerTop + 28, "price", { anchor: "end", color: colors.muted, size: 11 });
        plot.text(GRID_LEFT - 6, footerTop + 44, "each", { anchor: "end", color: colors.muted, size: 11 });
        for (var stateCount = 1; stateCount <= EVENT_COUNT; stateCount += 1) {
            var centre = GRID_LEFT + (stateCount - 1) * COLUMN_PITCH + COLUMN_WIDTH / 2;
            var payoutEach = Math.min(1, cap / stateCount);
            plot.text(centre, footerTop + 12, "K=" + stateCount, { anchor: "middle", color: colors.ink, size: 11, mono: true });
            plot.text(centre, footerTop + 28, priceText(countPrices[stateCount]), { anchor: "middle", color: colors.ink, size: 11, mono: true });
            plot.text(centre, footerTop + 44, format.money(payoutEach, 2), { anchor: "middle", color: payoutEach < 1 ? colors.red : colors.ink, size: 11, mono: true });
        }

        var text;
        if (cap === 1) {
            text = "With a cap of 1 there is no insurer: winners split the shared dollar and each receives 1 / K. Raise the cap to add the second-winner layer.";
        } else {
            var layerParts = [];
            for (var coveredLayer = 2; coveredLayer <= cap; coveredLayer += 1) {
                layerParts.push(format.number(tailPrices[coveredLayer], 5));
            }
            text = "With a cap of " + cap + " the insurer pays the " + (cap === 2 ? "second winner" : cap === 3 ? "second and third winners" : "second to " + ["", "", "", "third", "fourth", "fifth"][cap] + " winners") +
                ". " + (cap === 2 ? "That layer costs the price of K≥2, " : "Those layers cost the prices of K≥2 to K≥" + cap + ", " + layerParts.join(" + ") + ", ") +
                "so the expected loss is " + format.money(expectedLoss, 5) + ".";
            if (cap < EVENT_COUNT) {
                text += " If more than " + cap + " events occur (price " + priceText(haircutPrice) + "), each winner receives " + cap + " / K.";
            } else {
                text += " This is the full top-up, E[K] - (1 - z).";
            }
        }
        if (sharedCauseChance > 0) {
            text += " The scalar count price is still " + format.number(scalarCountPrice, 2) + ", as with independent events, but the price of all five occurring is " +
                priceText(countPrices[EVENT_COUNT]) + " instead of <0.0001.";
        }
        message.set(text);

        stats.set([
            { label: "insurer's expected loss", value: format.money(expectedLoss, 4), tone: expectedLoss > 0 ? "warn" : "muted" },
            { label: "price of more than c winners", value: cap < EVENT_COUNT ? priceText(haircutPrice) : "0", tone: cap < EVENT_COUNT ? "bad" : "muted" },
            { label: "scalar count price s", value: format.number(scalarCountPrice, 2), tone: "accent" }
        ]);
    });

    figure.note("Five events, each with probability 0.10. With the chosen chance all five share one cause and occur together or not at all; otherwise they are independent. This is an illustrative way to fatten the tail while E[K] stays at 0.50. \"each\" is what one winner receives. Prices are expected payouts under one pricing measure, without fees or risk premia.");
});
