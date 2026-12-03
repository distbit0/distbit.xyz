/* Post: algorithmic-stables-employ-collateral-that-derives-its-value-from-tvl-growth. Idea: the collateral's value is
   proportional to the stablecoin's expected growth, not its size, so when growth is expected to turn negative the
   collateral is worth nothing while the stablecoin still has TVL to back. */
DistbitViz.register("algo-stable-growth-collateral", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var START_TVL = 1;
    var GROWTH_BEFORE = 0.3;
    var TURN_YEAR = 3;
    var END_YEAR = 6;
    var COLLATERAL_MULTIPLE = 5;

    figure.title("The collateral tracks the stablecoin's growth, not its size");
    figure.lede("At year 3 users start moving to alternatives. Set the growth rate the market expects from then on.");

    var growthAfter = figure.slider({
        id: "growth", label: "expected growth rate after year 3", min: -50, max: 30, step: 5, value: -20,
        format: function (value) { return (value > 0 ? "+" : "") + value + "% a year"; }
    });

    figure.legend([
        { label: "stablecoin TVL", color: colors.green },
        { label: "collateral marketcap", color: colors.amber, dash: true },
        { label: "TVL not covered by collateral", color: colors.red }
    ]);
    var plot = figure.plot({ width: 380, height: 250, label: "Stablecoin TVL and collateral marketcap over six years" });
    var message = figure.message();
    var stats = figure.stats();

    function billions(value) {
        return value === 0 ? "$0" : format.money(value, 1) + "bn";
    }

    figure.draw(function () {
        var growthRate = growthAfter.value / 100;
        var tvlAtTurn = START_TVL * Math.pow(1 + GROWTH_BEFORE, TURN_YEAR);
        function tvlAt(year) {
            if (year <= TURN_YEAR) { return START_TVL * Math.pow(1 + GROWTH_BEFORE, year); }
            return tvlAtTurn * Math.pow(1 + growthRate, year - TURN_YEAR);
        }
        /* Collateral marketcap = multiple × growth in TVL expected over the next year, never below zero. */
        var coverageBefore = COLLATERAL_MULTIPLE * GROWTH_BEFORE;
        var coverageAfter = COLLATERAL_MULTIPLE * Math.max(0, growthRate);
        var collateralBefore = coverageBefore * tvlAtTurn;
        var collateralAfter = coverageAfter * tvlAtTurn;
        var tvlAtEnd = tvlAt(END_YEAR);

        var yearsBefore = DistbitViz.range(0, TURN_YEAR, 31);
        var yearsAfter = DistbitViz.range(TURN_YEAR, END_YEAR, 31);
        var tvlPoints = yearsBefore.concat(yearsAfter).map(function (year) { return [year, tvlAt(year)]; });
        var collateralPoints = yearsBefore.map(function (year) { return [year, coverageBefore * tvlAt(year)]; })
            .concat(yearsAfter.map(function (year) { return [year, coverageAfter * tvlAt(year)]; }));

        plot.clear();
        plot.domain([0, END_YEAR], [0, 8]);
        plot.axes({
            xTicks: [0, 1, 2, 3, 4, 5, 6], yTicks: [0, 2, 4, 6, 8],
            yFormat: function (tick) { return "$" + tick + "bn"; },
            xLabel: "years", yLabel: "marketcap"
        });
        if (coverageAfter < 1) {
            var gapPath = yearsAfter.map(function (year, index) {
                return (index === 0 ? "M" : "L") + plot.px(year).toFixed(1) + "," + plot.py(tvlAt(year)).toFixed(1);
            }).join(" ");
            yearsAfter.slice().reverse().forEach(function (year) {
                gapPath += " L" + plot.px(year).toFixed(1) + "," + plot.py(coverageAfter * tvlAt(year)).toFixed(1);
            });
            plot.el("path", { d: gapPath + " Z", fill: colors.red, opacity: 0.22, stroke: "none" });
        }
        plot.vline(TURN_YEAR, { color: colors.muted });
        plot.text(plot.px(TURN_YEAR), 20, "users start moving to alternatives", { anchor: "middle", color: colors.muted, size: 11.5 });
        plot.line(tvlPoints, { color: colors.green, width: 2.5 });
        plot.line(collateralPoints, { color: colors.amber, width: 2.5, dash: "6 4" });
        plot.dot(TURN_YEAR, collateralBefore, { color: colors.amber, radius: 4 });
        plot.dot(TURN_YEAR, collateralAfter, { color: colors.amber, radius: 4, hollow: true });

        var before = "Before year 3 the market expects 30% growth a year and values the collateral at " + billions(collateralBefore) + ", " +
            format.number(coverageBefore, 1) + " times the stablecoin's " + billions(tvlAtTurn) + " TVL. ";
        var text;
        if (growthRate < 0) {
            text = before + "Once it expects the stablecoin to shrink by " + Math.abs(growthAfter.value) + "% a year, there is no growth for the collateral to draw value from, so it is worth nothing. The stablecoin still has " +
                billions(tvlAtTurn) + " of TVL then, and " + billions(tvlAtEnd) + " three years later, with no collateral behind it.";
        } else if (growthRate === 0) {
            text = before + "Once it expects no growth, the collateral is worth nothing, although the stablecoin's TVL stays at " + billions(tvlAtTurn) + ".";
        } else if (growthRate < GROWTH_BEFORE) {
            text = before + "Growth is still positive, but expected growth falls from 30% to " + growthAfter.value + "% a year, so the collateral loses " +
                format.percent(1 - growthRate / GROWTH_BEFORE) + " of its value at once. At " + billions(collateralAfter) + " it is " +
                (coverageAfter < 1 ? "now worth less than the stablecoin's " + billions(tvlAtTurn) + " TVL." : "still worth at least the stablecoin's " + billions(tvlAtTurn) + " TVL, but only while that growth is expected.");
        } else {
            text = "Expected growth is unchanged at 30% a year, so the collateral stays worth " + format.number(coverageBefore, 1) +
                " times the stablecoin's TVL. It covers the stablecoin only while growth is expected to continue. Lower the rate to see what happens when it is not.";
        }
        message.set(text);
        stats.set([
            { label: "stablecoin TVL at year 3", value: billions(tvlAtTurn), tone: "good" },
            { label: "collateral just before", value: billions(collateralBefore), tone: "warn" },
            { label: "collateral just after", value: billions(collateralAfter), tone: coverageAfter < 1 ? "bad" : "warn" },
            { label: "stablecoin TVL at year 6", value: billions(tvlAtEnd) }
        ]);
    });

    figure.note("A model, not data. The stablecoin's TVL starts at $1bn and grows 30% a year until year 3. The collateral's marketcap is set to 5 times the growth in TVL expected over the next year, and cannot go below zero. The 5 is arbitrary: it sets how much collateral there is while growth lasts, not what happens once growth is expected to stop.");
});
