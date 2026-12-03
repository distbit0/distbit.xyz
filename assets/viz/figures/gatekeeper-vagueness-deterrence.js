/* Post: futarchy-is-not-secure-without-a-proposal-gatekeeper. Idea: when a vague proposal might be a hidden +EV one,
   the loss from shorting the good version is larger than the gain from shorting the bad one, so a skeptic can think
   the proposal is probably bad and still lose by selling PASS-ASSET. */
DistbitViz.register("gatekeeper-vagueness-deterrence", function (figure) {
    "use strict";
    var colors = DistbitViz.colors;
    /* The post's example: the skeptic sells 1m PASS-ASSET at 1.02; money in thousands of dollars, prices in cents. */
    var SALE_PRICE_CENTS = 102;
    var GAIN_IF_BAD = 26; /* fair PASS-ASSET of 0.994 for the bad version: 1m × $0.026 */

    function trimmed(value, digits) { return String(Number(value.toFixed(digits))); }
    function signedThousands(value) {
        var rounded = Number(value.toFixed(1));
        return (rounded > 0 ? "+" : (rounded < 0 ? "-" : "")) + "$" + trimmed(Math.abs(rounded), 1) + "k";
    }
    function price(cents) { return (cents / 100).toFixed(2); }

    figure.title("A skeptic can think the proposal is probably bad and still not sell");
    figure.lede("Set the chance that the missing details hide a +EV proposal, and how much that version would be worth.");

    var goodChance = figure.slider({
        id: "probability", label: "chance the hidden version is +EV", min: 0, max: 100, step: 5, value: 40,
        format: function (value) { return value + "%"; }
    });
    var goodFairPrice = figure.slider({
        id: "good-fair", label: "fair PASS-ASSET if it is +EV", min: 105, max: 115, step: 1, value: 108, format: price
    });

    figure.legend([
        { label: "selling has positive expected profit", color: colors.green },
        { label: "selling loses", color: colors.red },
        { label: "thinks it is probably bad, still loses by selling", color: colors.amber }
    ]);
    var plot = figure.plot({ width: 380, height: 250, margin: { left: 52 }, label: "Expected profit from selling PASS-ASSET against the chance the hidden version is +EV" });
    var message = figure.message();
    var stats = figure.stats();

    figure.draw(function () {
        var chancePercent = goodChance.value;
        var lossIfGood = (goodFairPrice.value - SALE_PRICE_CENTS) * 10;
        var expectedProfit = (GAIN_IF_BAD * (100 - chancePercent) - lossIfGood * chancePercent) / 100;
        var breakEvenPercent = GAIN_IF_BAD / (GAIN_IF_BAD + lossIfGood) * 100;
        var minimumProfit = -140;
        var maximumProfit = 40;

        plot.clear();
        plot.domain([0, 100], [minimumProfit, maximumProfit]);
        plot.rect(breakEvenPercent, minimumProfit, 50, maximumProfit, { color: colors.amber, opacity: 0.14 });
        plot.axes({
            xTicks: [0, 25, 50, 75, 100], xFormat: function (tick) { return tick + "%"; },
            yTicks: [-120, -80, -40, 0, 40], yFormat: function (tick) { return tick === 0 ? "$0" : (tick < 0 ? "-$" : "$") + Math.abs(tick) + "k"; },
            xLabel: "chance the hidden version is +EV", yLabel: "expected profit from selling 1m PASS-ASSET at 1.02"
        });
        plot.hline(0, { color: colors.muted, dash: "1 0" });
        plot.line([[0, GAIN_IF_BAD], [breakEvenPercent, 0]], { color: colors.green, width: 2.5 });
        plot.line([[breakEvenPercent, 0], [100, -lossIfGood]], { color: colors.red, width: 2.5 });
        plot.dot(breakEvenPercent, 0, { color: colors.strong, radius: 4, hollow: true });
        plot.label(breakEvenPercent, 0, "break-even " + trimmed(breakEvenPercent, 1) + "%", { dx: 8, dy: -9, color: colors.strong, size: 11.5 });
        plot.dot(chancePercent, expectedProfit, { color: expectedProfit > 0 ? colors.green : colors.red, radius: 5 });

        var sum = "(" + (100 - chancePercent) + "% × $" + GAIN_IF_BAD + "k) - (" + chancePercent + "% × $" + lossIfGood + "k) = " +
            signedThousands(expectedProfit);
        var opening = "With a " + chancePercent + "% chance that the hidden version is +EV, selling 1m PASS-ASSET at 1.02 expects " + sum + ". ";
        var breakEvenText = "Selling pays only below a " + trimmed(breakEvenPercent, 1) + "% chance.";
        var text;
        if (expectedProfit > 0) {
            text = opening + "Countertrading pays, so the skeptic sells. " + breakEvenText;
        } else if (chancePercent < 50) {
            text = opening + "The skeptic thinks the proposal is more likely bad than good and still declines to sell. " + breakEvenText;
        } else {
            text = opening + "The skeptic does not sell. " + breakEvenText;
        }
        message.set(text);
        stats.set([
            { label: "gain if it is bad", value: "+$" + GAIN_IF_BAD + "k", tone: "good" },
            { label: "loss if it is +EV", value: "-$" + lossIfGood + "k", tone: "bad" },
            { label: "expected profit", value: signedThousands(expectedProfit), tone: expectedProfit > 0 ? "good" : "bad" },
            { label: "break-even chance", value: trimmed(breakEvenPercent, 1) + "%", tone: "accent" }
        ]);
    });

    figure.note("From the post's example, where $1m of proposal value maps to 1% of ASSET price: the proposer holds PASS-ASSET at 1.02 and the bad version is worth 0.994, so selling 1m gains $26k if the proposal is bad. The skeptic is treated as risk-neutral and the position is fixed at 1m PASS-ASSET.");
});
