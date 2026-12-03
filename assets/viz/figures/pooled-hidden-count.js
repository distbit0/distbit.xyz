/* Post: pooled-rare-event-count-markets. Idea: a whole family of joint distributions gives the same pooled prices,
   so those prices cannot reveal how often events coincide; the count claim's price moves with it and identifies
   E[K], the par divisor and the expected top-up. */
DistbitViz.register("pooled-hidden-count", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var EVENT_COUNT = 2;
    var NOTHING_PROBABILITY = 0.5;
    var BAR_LEFT = 14;
    var UNIT_WIDTH = 352;
    var STATE_COLORS = { nothing: colors.faint, onlyA: colors.cyan, onlyB: colors.violet, both: colors.amber };

    figure.title("The pooled prices stay put while the count price moves");
    figure.lede("Slide from the post's first distribution (A and B never coincide) to its second (they always coincide) and watch which prices respond.");

    var bothSlider = figure.slider({
        id: "both", label: "probability that A and B both occur", min: 0, max: 0.5, step: 0.05, value: 0,
        format: function (value) { return format.number(value, 2); }
    });

    var plot = figure.plot({ width: 380, height: 304, label: "State probabilities, pooled prices and count market prices" });
    var message = figure.message();
    var stats = figure.stats();

    /* Three decimals, dropping a final zero, so 0.25 reads "0.25" and 0.275 reads "0.275". */
    function decimalText(value) {
        return format.number(value, 3).replace(/0$/, "");
    }

    function priceText(value) {
        return "$" + decimalText(value);
    }

    /* Draw a price as a bar built from its parts: each part is a state's probability times the payout in that state. */
    function priceRow(labelBaseline, label, parts) {
        plot.text(BAR_LEFT, labelBaseline, label, { color: colors.ink, size: 11.5 });
        var cursor = BAR_LEFT;
        var total = 0;
        parts.forEach(function (part) {
            var width = part.value * UNIT_WIDTH;
            if (width > 0) {
                plot.el("rect", { x: cursor, y: labelBaseline + 6, width: width, height: 12, fill: part.color });
            }
            cursor += width;
            total += part.value;
        });
        plot.text(cursor + 6, labelBaseline + 16.5, priceText(total), { color: colors.strong, size: 11.5, mono: true, weight: 600 });
    }

    figure.draw(function () {
        var bothProbability = bothSlider.value;
        /* Keeping NO TO ALL at 0.50 and both pooled tokens at 0.25 leaves one free number: the chance of both. */
        var onlyOneProbability = 0.25 - 0.5 * bothProbability;
        var noToAllPrice = NOTHING_PROBABILITY;
        var pooledTokenPrice = onlyOneProbability * 1 + bothProbability * 0.5;
        var expectedCount = 2 * onlyOneProbability * 1 + bothProbability * 2;
        var countPrice = expectedCount / EVENT_COUNT;
        var parDivisor = EVENT_COUNT * countPrice / (1 - noToAllPrice);
        var expectedTopUp = EVENT_COUNT * countPrice - (1 - noToAllPrice);

        plot.clear();

        plot.text(BAR_LEFT, 13, "Probability of each state", { color: colors.ink, size: 12, weight: 600 });
        var states = [
            { label: "nothing", value: NOTHING_PROBABILITY, color: STATE_COLORS.nothing, labelX: BAR_LEFT },
            { label: "only A", value: onlyOneProbability, color: STATE_COLORS.onlyA, labelX: 112 },
            { label: "only B", value: onlyOneProbability, color: STATE_COLORS.onlyB, labelX: 200 },
            { label: "both", value: bothProbability, color: STATE_COLORS.both, labelX: 290 }
        ];
        var stateCursor = BAR_LEFT;
        states.forEach(function (state) {
            var width = state.value * UNIT_WIDTH;
            if (width > 0) {
                plot.el("rect", { x: stateCursor, y: 20, width: width, height: 18, fill: state.color });
            }
            stateCursor += width;
            plot.text(state.labelX, 53, state.label + " " + decimalText(state.value), {
                color: state.label === "nothing" ? colors.muted : state.color, size: 11.5
            });
        });

        plot.text(BAR_LEFT, 84, "Pooled market prices", { color: colors.ink, size: 12, weight: 600 });
        priceRow(104, "NO TO ALL (z): $1 if nothing occurs", [
            { value: NOTHING_PROBABILITY * 1, color: STATE_COLORS.nothing }
        ]);
        priceRow(140, "pooled token A: $1 if only A, $0.50 if both", [
            { value: onlyOneProbability * 1, color: STATE_COLORS.onlyA },
            { value: bothProbability * 0.5, color: STATE_COLORS.both }
        ]);
        priceRow(176, "pooled token B: $1 if only B, $0.50 if both", [
            { value: onlyOneProbability * 1, color: STATE_COLORS.onlyB },
            { value: bothProbability * 0.5, color: STATE_COLORS.both }
        ]);

        plot.text(BAR_LEFT, 224, "Count market prices", { color: colors.ink, size: 12, weight: 600 });
        priceRow(244, "count claim (s): pays K / N, so $0.50 or $1", [
            { value: onlyOneProbability * 0.5, color: STATE_COLORS.onlyA },
            { value: onlyOneProbability * 0.5, color: STATE_COLORS.onlyB },
            { value: bothProbability * 1, color: STATE_COLORS.both }
        ]);
        priceRow(280, "expected top-up of every winner to $1", [
            { value: bothProbability * 1, color: STATE_COLORS.both }
        ]);

        var text;
        if (bothProbability === 0) {
            text = "This is the post's first distribution: A and B never occur together. Every winner already receives $1, so the expected top-up is $0.00 and the count claim trades at " +
                format.money(countPrice, 2) + ".";
        } else if (bothProbability === 0.5) {
            text = "This is the post's second distribution: A and B only occur together. Every pooled price is the same as in the first distribution, but the count claim trades at " +
                format.money(countPrice, 2) + ", D_par is " + format.number(parDivisor, 2) + " and the expected top-up is " + format.money(expectedTopUp, 2) + ".";
        } else {
            text = "With A and B both occurring with probability " + format.number(bothProbability, 2) + ", the pooled prices are still " +
                format.money(noToAllPrice, 2) + ", " + format.money(pooledTokenPrice, 2) + " and " + format.money(pooledTokenPrice, 2) +
                ": each token trades " + decimalText(bothProbability / 2) + " of probability of paying $1 for " + format.number(bothProbability, 2) +
                " of probability of paying $0.50. The count claim moves to " + priceText(countPrice) + ", which gives E[K] = " + format.number(expectedCount, 2) +
                ", D_par = " + format.number(parDivisor, 2) + " and an expected top-up of " + format.money(expectedTopUp, 2) + ".";
        }
        message.set(text);

        stats.set([
            { label: "expected winners E[K]", value: format.number(expectedCount, 2), tone: "accent" },
            { label: "par divisor D_par", value: format.number(parDivisor, 2), tone: "accent" },
            { label: "expected top-up", value: format.money(expectedTopUp, 2), tone: expectedTopUp > 0 ? "warn" : "muted" }
        ]);
    });

    figure.note("Two events (N = 2). Nothing occurs with probability 0.50 and A and B are equally likely, as in the post's example. Each bar is built from state probability times the payout in that state. Prices are expected payouts under one pricing measure, without discounting, fees or risk premia.");
});
