/* Post: draft-making-price-manipulation-attacks-un-profitable. Idea: the debtLimit that each manipFactor requires has
   an asymptote at manipFactor = 1 / LTV and a lowest point above it; the platform must use that lowest point, and a
   higher LTV moves the whole curve left and down. */
DistbitViz.register("manip-debt-limit-curve", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var START_PRICE = 100;
    var COL_PER_DOLLAR_OF_PRICE = 1000;
    var MIN_FACTOR = 1;
    var MAX_FACTOR = 6;
    /* Chart ceiling, in millions of dollars. */
    var MAX_DEBT_LIMIT = 300;
    var SEARCH_STEP = 0.0005;

    /* Dollar amounts are held in millions. */
    function millions(value) {
        if (value > 0 && value < 0.995) { return "$" + format.number(value * 1000) + "k"; }
        var digits = value >= 100 ? 0 : (value >= 10 ? 1 : 2);
        return "$" + Number(value).toLocaleString("en-US", { maximumFractionDigits: digits }) + "M";
    }

    /* Slippage on the sample order book: the amount paid for the $COL bought minus its value at the starting price. */
    function manipCostFor(manipFactor) {
        return COL_PER_DOLLAR_OF_PRICE * START_PRICE * START_PRICE * Math.pow(manipFactor - 1, 2) / 2 / 1e6;
    }

    function debtLimitFor(manipFactor, loanToValue) {
        var loanPerCollateral = manipFactor * loanToValue;
        return manipCostFor(manipFactor) * loanPerCollateral / (loanPerCollateral - 1);
    }

    figure.title("The safe debtLimit is the lowest point of the curve");
    figure.lede("The curve is the debtLimit that each manipFactor would require. Change the LTV and watch the asymptote and the lowest point move.");

    var loanToValue = figure.slider({
        id: "ltv", label: "LTV", min: 0.3, max: 0.95, step: 0.05, value: 0.5,
        format: function (value) { return value.toFixed(2); }
    });

    var plot = figure.plot({ width: 380, height: 272, margin: { top: 42, right: 16, bottom: 38, left: 50 }, label: "The debtLimit required by each manipFactor" });
    var message = figure.message();
    var stats = figure.stats();

    figure.draw(function () {
        var ratio = loanToValue.value;
        var asymptote = 1 / ratio;

        /* Search every manipFactor above the asymptote for the lowest debtLimit, as the post does. */
        var lowestFactor = null;
        var lowestDebtLimit = Infinity;
        var curve = [];
        var previous = null;
        for (var factor = asymptote + SEARCH_STEP; factor <= MAX_FACTOR; factor += SEARCH_STEP) {
            var debtLimit = debtLimitFor(factor, ratio);
            if (debtLimit < lowestDebtLimit) {
                lowestDebtLimit = debtLimit;
                lowestFactor = factor;
            }
            if (debtLimit <= MAX_DEBT_LIMIT) {
                if (!curve.length && previous) {
                    /* Start the drawn curve where it enters the chart from above. */
                    var share = (previous[1] - MAX_DEBT_LIMIT) / (previous[1] - debtLimit);
                    curve.push([previous[0] + share * (factor - previous[0]), MAX_DEBT_LIMIT]);
                }
                curve.push([factor, debtLimit]);
            }
            previous = [factor, debtLimit];
        }
        var lowestManipCost = manipCostFor(lowestFactor);

        plot.clear();
        plot.domain([MIN_FACTOR, MAX_FACTOR], [0, MAX_DEBT_LIMIT]);
        plot.rect(MIN_FACTOR, 0, asymptote, MAX_DEBT_LIMIT, { color: colors.muted, opacity: 0.13 });
        plot.axes({
            xTicks: [1, 2, 3, 4, 5, 6],
            yTicks: [0, 100, 200, 300], yFormat: function (tick) { return tick === 0 ? "$0" : "$" + tick + "M"; },
            xLabel: "manipFactor", yLabel: "debtLimit required by each manipFactor"
        });
        var shadedWidth = plot.px(asymptote) - plot.px(MIN_FACTOR);
        if (shadedWidth >= 56) {
            var shadedCentre = plot.px(MIN_FACTOR) + shadedWidth / 2;
            plot.text(shadedCentre, plot.py(MAX_DEBT_LIMIT) + 34, "no attack", { anchor: "middle", color: colors.muted, size: 11.5 });
            plot.text(shadedCentre, plot.py(MAX_DEBT_LIMIT) + 48, "possible", { anchor: "middle", color: colors.muted, size: 11.5 });
        }
        plot.vline(asymptote, { color: colors.muted, dash: "4 4" });
        var asymptoteNearEdge = shadedWidth < 46;
        plot.text(plot.px(asymptote) + (asymptoteNearEdge ? -4 : 0), plot.py(MAX_DEBT_LIMIT) - 6, "1 / LTV = " + asymptote.toFixed(2), {
            anchor: asymptoteNearEdge ? "start" : "middle", color: colors.muted, size: 11.5
        });

        plot.hline(lowestDebtLimit, { color: colors.green, dash: "5 4", width: 1.2 });
        var labelBelow = plot.py(0) - plot.py(lowestDebtLimit) >= 18;
        plot.text(plot.px(MAX_FACTOR) - 2, plot.py(lowestDebtLimit) + (labelBelow ? 14 : -6), "safe debtLimit " + millions(lowestDebtLimit), {
            anchor: "end", color: colors.green, size: 11.5
        });
        plot.el("line", {
            x1: plot.px(lowestFactor), y1: plot.py(0), x2: plot.px(lowestFactor), y2: plot.py(lowestDebtLimit),
            stroke: colors.muted, "stroke-width": 1, "stroke-dasharray": "3 4"
        });
        plot.line(curve, { color: colors.cyan, width: 2.5 });
        plot.dot(lowestFactor, lowestDebtLimit, { color: colors.strong, radius: 5, hollow: true });

        message.set(
            "At an LTV of " + ratio.toFixed(2) + ", an attack needs manipFactor above 1 / LTV = " + asymptote.toFixed(2) + " (a " +
            format.number((asymptote - 1) * 100, asymptote - 1 < 0.2 ? 1 : 0) + "% price move), where the curve has its asymptote. Just above that, the attacker gains almost nothing per $1 of collateral, so only a huge loan recovers the slippage. Far above it, the slippage itself is huge. The lowest point lies between, at a manipFactor of " +
            lowestFactor.toFixed(2) + " costing " + millions(lowestManipCost) + " of slippage. The platform's debtLimit must be no more than " +
            millions(lowestDebtLimit) + " to make every manipFactor unprofitable."
        );
        stats.set([
            { label: "attack possible above", value: asymptote.toFixed(2), tone: "muted" },
            { label: "manipFactor at lowest point", value: lowestFactor.toFixed(2) },
            { label: "manipCost there", value: millions(lowestManipCost), tone: "warn" },
            { label: "safe debtLimit", value: millions(lowestDebtLimit), tone: "good" }
        ]);
    });

    figure.note("Sample order book: 1,000 $COL on offer for every $1 of price above the $100 starting price, so manipCost is $5M × (manipFactor - 1)² and debtLimit is manipCost × manipFactor × LTV / (manipFactor × LTV - 1). A real order book gives a less regular curve, which is why the post searches every manipFactor.");
});
