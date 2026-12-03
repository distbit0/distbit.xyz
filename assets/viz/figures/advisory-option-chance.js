/* Post: intro-to-advisory-markets. Idea: a conditional market only resolves if its option is chosen, so the reward
   for correcting a mispricing is scaled by the option's chance, and an unlikely option's price can stay wrong. */
DistbitViz.register("advisory-option-chance", function (figure) {
    "use strict";
    var colors = DistbitViz.colors;
    var MAX_MISPRICING = 50;

    function trimmed(value, digits) { return String(Number(value.toFixed(digits))); }
    function percent(value) { return trimmed(value, 1) + "%"; }

    figure.title("An unlikely option's market can stay wrong");
    figure.lede("Set the chance that the decision maker picks an option, the error a trader has found in its conditional price, and what trading costs.");

    var optionChance = figure.slider({ id: "chance", label: "chance the option is chosen", min: 1, max: 100, step: 1, value: 10, format: percent });
    var mispricing = figure.slider({ id: "mispricing", label: "mispricing the trader has found", min: 1, max: MAX_MISPRICING, step: 1, value: 10, format: percent });
    var tradingCost = figure.slider({ id: "cost", label: "cost of trading, per dollar staked", min: 0.5, max: 5, step: 0.5, value: 2, format: percent });

    var plot = figure.plot({ width: 380, height: 250, label: "Smallest mispricing worth correcting against the chance the option is chosen" });
    var message = figure.message();
    var stats = figure.stats();

    figure.draw(function () {
        var chancePercent = optionChance.value;
        var mispricingPercent = mispricing.value;
        var costPercent = tradingCost.value;
        var expectedGainPercent = chancePercent * mispricingPercent / 100;
        var smallestWorthCorrecting = costPercent / chancePercent * 100;
        /* Compare in whole numbers so that an exact tie is recognised. */
        var gainUnits = Math.round(chancePercent * mispricingPercent * 10);
        var costUnits = Math.round(costPercent * 1000);

        plot.clear();
        plot.domain([0, 100], [0, MAX_MISPRICING]);
        var firstChanceOnChart = costPercent / MAX_MISPRICING * 100;
        var boundary = [[0, MAX_MISPRICING], [firstChanceOnChart, MAX_MISPRICING]].concat(
            DistbitViz.range(firstChanceOnChart, 100, 120).map(function (chance) { return [chance, costPercent / chance * 100]; })
        );
        plot.area(boundary, 0, { color: colors.amber, opacity: 0.16 });
        plot.axes({
            xTicks: [0, 25, 50, 75, 100], xFormat: function (tick) { return tick + "%"; },
            yTicks: [0, 10, 20, 30, 40, 50], yFormat: function (tick) { return tick + "%"; },
            xLabel: "chance the option is chosen", yLabel: "mispricing in the option's conditional market"
        });
        plot.line(boundary.slice(1), { color: colors.amber, width: 2.5 });
        plot.label(100, MAX_MISPRICING, "worth correcting", { anchor: "end", dx: -6, dy: 16, color: colors.green, size: 11.5 });
        plot.label(100, MAX_MISPRICING, "below the line: nobody is paid to correct", { anchor: "end", dx: -6, dy: 32, color: colors.amber, size: 11.5 });
        plot.dot(chancePercent, mispricingPercent, { color: gainUnits > costUnits ? colors.green : colors.amber, radius: 5 });

        var opening = "The trader thinks this conditional price is off by " + percent(mispricingPercent) + ". The option has a " + percent(chancePercent) +
            " chance of being chosen and its market only resolves if it is, so the trade expects " + percent(chancePercent) + " × " + percent(mispricingPercent) +
            " = " + trimmed(expectedGainPercent, 2) + "% per dollar staked. ";
        var text;
        if (gainUnits > costUnits) {
            text = opening + "That is more than the " + percent(costPercent) + " cost of trading, so the trader corrects the price. Errors down to " +
                trimmed(smallestWorthCorrecting, 1) + "% are worth correcting.";
        } else if (gainUnits === costUnits) {
            text = opening + "That equals the " + percent(costPercent) + " cost of trading, so this is the smallest error worth correcting.";
        } else {
            text = opening + "That is less than the " + percent(costPercent) + " cost of trading, so the error stays in the price. Only errors above " +
                trimmed(smallestWorthCorrecting, 1) + "% get corrected.";
        }
        message.set(text);
        stats.set([
            { label: "expected gain", value: trimmed(expectedGainPercent, 2) + "%", tone: gainUnits > costUnits ? "good" : "warn" },
            { label: "cost of trading", value: percent(costPercent) },
            { label: "smallest error worth correcting", value: trimmed(smallestWorthCorrecting, 1) + "%", tone: "accent" }
        ]);
    });

    figure.note("An illustrative model. If the option is not chosen, its market does not resolve and the stake is returned, so the trader gains nothing and still bears the cost. The cost stands for research, fees and the return given up while capital is locked. The trader is risk-neutral.");
});
