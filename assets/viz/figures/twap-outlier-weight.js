/* Post: short-twap-periods-hinder-correction-of-erroneous-samples. Idea: an outlier sample's weight is its time as the
   latest sample divided by the age of the oldest sample, so the same outlier distorts a short TWAP far more than a
   long one, which is why the oldest sample needs a minimum age. */
DistbitViz.register("twap-outlier-weight", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var MARKET_PRICE = 100;
    var OUTLIER_PRICE = 150;
    var SHORTEST_PERIOD_MINUTES = 1;
    var LONGEST_PERIOD_MINUTES = 30;

    figure.title("The shorter the TWAP period, the more an outlier sample weighs");
    figure.lede("An attacker gets one sample logged at $150 while the market price is $100. A bot logs a new sample once the price reverts. Shorten the period.");

    var period = figure.slider({
        id: "period", label: "age of the oldest sample (the TWAP period)", min: SHORTEST_PERIOD_MINUTES, max: LONGEST_PERIOD_MINUTES, step: 1, value: 5,
        format: function (value) { return value + " min"; }
    });
    var outlierTime = figure.slider({
        id: "outlier", label: "outlier's time as the latest sample", min: 5, max: 60, step: 5, value: 30,
        format: function (value) { return value + " s"; }
    });

    var plot = figure.plot({ width: 380, height: 230, label: "Sample prices across the TWAP period, with the outlier sample and the resulting TWAP" });
    var message = figure.message();
    var stats = figure.stats();

    function minutesText(minutes) {
        return minutes + (minutes === 1 ? " minute" : " minutes");
    }

    figure.draw(function () {
        var periodSeconds = period.value * 60;
        var outlierSeconds = outlierTime.value;
        var weight = outlierSeconds / periodSeconds;
        var twap = (1 - weight) * MARKET_PRICE + weight * OUTLIER_PRICE;
        /* Where the outlier sits in the window does not change its weight; it is drawn late in the window. */
        var outlierStart = (periodSeconds - outlierSeconds) * 0.7;
        var outlierEnd = outlierStart + outlierSeconds;

        plot.clear();
        plot.domain([0, periodSeconds], [90, 160]);
        plot.axes({
            xTicks: [0, periodSeconds],
            xFormat: function (tick) { return tick === 0 ? period.value + " min ago" : "now"; },
            yTicks: [100, 125, 150],
            yFormat: function (tick) { return "$" + tick; },
            xLabel: "time, from the oldest sample to now",
            yLabel: "price logged by each sample"
        });
        plot.rect(outlierStart, MARKET_PRICE, outlierEnd, OUTLIER_PRICE, { color: colors.red, opacity: 0.28 });
        plot.line([[0, MARKET_PRICE], [outlierStart, MARKET_PRICE]], { color: colors.green, width: 2.5 });
        plot.line([[outlierStart, MARKET_PRICE], [outlierStart, OUTLIER_PRICE], [outlierEnd, OUTLIER_PRICE], [outlierEnd, MARKET_PRICE]], { color: colors.red, width: 2.5 });
        plot.line([[outlierEnd, MARKET_PRICE], [periodSeconds, MARKET_PRICE]], { color: colors.green, width: 2.5 });
        plot.hline(twap, { color: colors.cyan, dash: "5 4", width: 1.5 });

        plot.dot(0, MARKET_PRICE, { color: colors.green, radius: 4 });
        plot.dot(outlierStart, OUTLIER_PRICE, { color: colors.red, radius: 4 });
        plot.dot(outlierEnd, MARKET_PRICE, { color: colors.green, radius: 4 });
        plot.label(0, MARKET_PRICE, "oldest sample", { dx: 5, dy: 16, color: colors.muted, size: 11 });
        plot.label(outlierEnd, MARKET_PRICE, "bot logs a new sample", { anchor: "end", dx: 3, dy: 16, color: colors.muted, size: 11 });

        var blockCentre = (plot.px(outlierStart) + plot.px(outlierEnd)) / 2;
        var twapOnLeft = blockCentre > plot.px(periodSeconds * 0.55);
        plot.text(DistbitViz.clamp(blockCentre, 130, twapOnLeft ? 284 : 190), plot.py(OUTLIER_PRICE) - 8, "outlier: " + format.percent(weight, 1) + " of the period", { anchor: "middle", color: colors.red, size: 11.5 });
        plot.text(twapOnLeft ? plot.px(0) + 6 : plot.px(periodSeconds) - 4, plot.py(twap) - 5, "TWAP " + format.money(twap, 2), {
            anchor: twapOnLeft ? "start" : "end", color: colors.cyan, size: 11.5, mono: true
        });

        var comparison;
        if (period.value < LONGEST_PERIOD_MINUTES) {
            comparison = "if the oldest sample had to be at least " + minutesText(LONGEST_PERIOD_MINUTES) + " old, the same outlier would get " +
                format.percent(outlierSeconds / (LONGEST_PERIOD_MINUTES * 60), 1) + ".";
        } else {
            comparison = "if the oldest sample could be as young as " + minutesText(SHORTEST_PERIOD_MINUTES) + ", the same outlier would get " +
                format.percent(outlierSeconds / (SHORTEST_PERIOD_MINUTES * 60), 1) + ".";
        }
        message.set(
            "The outlier is the latest sample for " + outlierSeconds + " seconds of a " + period.value + " minute period, so it gets " + format.percent(weight, 1) +
            " of the weight and the TWAP reads " + format.money(twap, 2) + " instead of $100. The attack's duration and the bot's reaction time set those " +
            outlierSeconds + " seconds. The protocol sets the other number: " + comparison
        );
        stats.set([
            { label: "outlier's weight", value: format.percent(weight, 1), tone: "warn" },
            { label: "TWAP", value: format.money(twap, 2), tone: "accent" },
            { label: "TWAP error", value: "+" + format.percent(twap / MARKET_PRICE - 1, 1), tone: "bad" }
        ]);
    });

    figure.note("A model, not data. Every sample other than the outlier logs the market price of $100. A sample's weight is the time until the next sample divided by the age of the oldest sample. The outlier's price is fixed at $150; the error scales with it.");
});
