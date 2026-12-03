/* Post: deflationary-spirals. Idea: falling prices feed on themselves only while each fall causes a next fall at
   least as large; producers cutting production and consumers buying more at lower prices shrink each round, so the
   fall stops at a finite level. */
DistbitViz.register("deflation-loop-gain", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var FIRST_FALL = 1;
    var ROUNDS = 12;
    var LOWEST_SHOWN = 80;

    function percentText(value) { return value + "%"; }
    function trimmed(value) { return String(Number(value.toFixed(2))); }

    figure.title("Falling prices feed on themselves only if production and demand respond weakly");
    figure.lede("Prices fall 1%. Buyers who expect more of the same postpone purchases, which pushes prices down again. Set how strongly they postpone, then the two responses that counter it.");

    var postponedSlider = figure.slider({
        id: "postponed", label: "purchases postponed per 1% fall", min: 0, max: 3, step: 0.25, value: 1.5, format: percentText
    });
    var productionSlider = figure.slider({
        id: "production-cut", label: "production cut per 1% fall", min: 0, max: 2, step: 0.25, value: 1, format: percentText
    });
    var demandSlider = figure.slider({
        id: "extra-demand", label: "extra qty demanded per 1% fall", min: 0, max: 2, step: 0.25, value: 1, format: percentText
    });

    var plot = figure.plot({ width: 380, height: 240, margin: { top: 26, right: 14, bottom: 38, left: 46 }, label: "Price level over successive rounds of the loop" });
    var message = figure.message();
    var stats = figure.stats();

    figure.draw(function () {
        var postponed = postponedSlider.value;
        var productionCut = productionSlider.value;
        var extraDemand = demandSlider.value;
        var response = productionCut + extraDemand;
        /* Each round's fall as a multiple of the one before. With no response, no fall clears the unsold goods. */
        var gain = postponed === 0 ? 0 : (response === 0 ? Infinity : postponed / response);
        var converges = gain < 1;
        var settlingLevel = converges ? 100 - FIRST_FALL / (1 - gain) : null;

        var path = [[0, 100]];
        var level = 100;
        var fall = FIRST_FALL;
        var leftChart = false;
        for (var round = 1; round <= ROUNDS; round += 1) {
            var nextLevel = level - fall;
            if (nextLevel < LOWEST_SHOWN) {
                var fraction = fall === Infinity ? 0 : (level - LOWEST_SHOWN) / fall;
                path.push([round - 1 + fraction, LOWEST_SHOWN]);
                leftChart = true;
                break;
            }
            path.push([round, nextLevel]);
            level = nextLevel;
            fall = fall * gain;
        }

        plot.clear();
        plot.domain([0, ROUNDS], [LOWEST_SHOWN, 100.8]);
        plot.axes({
            xTicks: [0, 2, 4, 6, 8, 10, 12],
            yTicks: [80, 85, 90, 95, 100],
            xLabel: "round of the loop",
            yLabel: "price level (start = 100)"
        });
        if (converges) {
            plot.hline(settlingLevel, { color: colors.green });
            plot.label(ROUNDS, settlingLevel, "settles at " + format.number(settlingLevel, 1), { anchor: "end", dy: 14, color: colors.green, size: 11.5 });
        }
        var pathColor = converges ? colors.green : colors.red;
        plot.line(path, { color: pathColor, width: 2.5 });
        path.forEach(function (point, index) {
            if (!(leftChart && index === path.length - 1)) { plot.dot(point[0], point[1], { color: pathColor, radius: 3 }); }
        });
        if (leftChart) {
            var exit = path[path.length - 1];
            plot.label(exit[0], LOWEST_SHOWN, "keeps falling", { dx: 8, dy: -6, color: colors.red, size: 11.5 });
        } else if (!converges) {
            plot.label(ROUNDS, path[path.length - 1][1], "keeps falling", { anchor: "end", dy: 16, color: colors.red, size: 11.5 });
        }

        var text;
        if (postponed === 0) {
            text = "No purchases are postponed, so the first 1% fall is not followed by another and prices stay at 99.";
        } else if (response === 0) {
            text = "After a 1% fall, buyers postpone " + percentText(postponed) + " of purchases. Producers keep producing as much and consumers buy no more at the lower price, " +
                "so no fall is large enough to sell the unsold goods. This is the spiral as described: it needs neither response to exist.";
        } else {
            text = "After a 1% fall, buyers postpone " + percentText(postponed) + " of purchases. Each further 1% fall cuts production by " + percentText(productionCut) +
                " and raises the quantity demanded by " + percentText(extraDemand) + ", so a further fall of " + trimmed(gain) + "% is what clears the unsold goods. ";
            if (converges) {
                text += "Every round's fall is " + trimmed(gain) + " times the one before, so the falls shrink and prices settle " + format.number(100 - settlingLevel, 1) +
                    "% down, at " + format.number(settlingLevel, 1) + ".";
            } else if (gain === 1) {
                text += "Every round's fall equals the one before, so prices fall 1% a round without end.";
            } else {
                text += "Every round's fall is " + trimmed(gain) + " times the one before, so the falls grow and the loop feeds itself.";
            }
        }
        message.set(text);
        stats.set([
            { label: "each fall, as a multiple of the last", value: gain === Infinity ? "no limit" : trimmed(gain), tone: converges ? "good" : "bad" },
            { label: "prices settle at", value: converges ? format.number(settlingLevel, 1) : "never", tone: converges ? "good" : "bad" }
        ]);
    });

    figure.note("An illustrative model, not data. Each round, buyers postpone purchases in proportion to the last fall, and prices then fall until production cuts and extra quantity demanded absorb the unsold goods. Postponed purchases stay postponed, which favours the spiral. Falls are in percent of the starting price level and are added. The model leaves out the post's other argument, that holders stop postponing once they doubt further appreciation or prefer present goods.");
});
