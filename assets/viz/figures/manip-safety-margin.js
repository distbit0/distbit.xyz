/* Post: draft-making-price-manipulation-attacks-un-profitable. Idea: the safe debtLimit falls in step with the
   liquidity in the $COL market, so a platform that sets its debtLimit below the calculated one by a safety margin
   stays unexploitable until that share of the liquidity has been withdrawn, and not after. */
DistbitViz.register("manip-safety-margin", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var START_PRICE = 100;
    var COL_PER_DOLLAR_OF_PRICE = 1000;
    var LOAN_TO_VALUE = 0.5;
    var SEARCH_STEP = 0.002;
    var SEARCH_LIMIT = 12;
    var MAX_WITHDRAWN = 90;
    /* Chart ceiling, in millions of dollars. */
    var MAX_AMOUNT = 60;

    /* Dollar amounts are held in millions. */
    function millions(value) {
        if (value < 0.0005) { return "$0"; }
        if (value < 0.995) { return "$" + format.number(value * 1000) + "k"; }
        var digits = value >= 100 ? 0 : (value >= 10 ? 1 : 2);
        return "$" + Number(value).toLocaleString("en-US", { maximumFractionDigits: digits }) + "M";
    }

    /* Slippage when only liquidityShare of the sample order book's orders remain. */
    function manipCostFor(manipFactor, liquidityShare) {
        return liquidityShare * COL_PER_DOLLAR_OF_PRICE * START_PRICE * START_PRICE * Math.pow(manipFactor - 1, 2) / 2 / 1e6;
    }

    /* The debtLimit calculated on the full order book: the lowest value over every manipFactor above 1 / LTV. */
    var calculatedLimit = Infinity;
    for (var searchFactor = 1 / LOAN_TO_VALUE + SEARCH_STEP; searchFactor <= SEARCH_LIMIT; searchFactor += SEARCH_STEP) {
        var loanPerCollateral = searchFactor * LOAN_TO_VALUE;
        calculatedLimit = Math.min(calculatedLimit, manipCostFor(searchFactor, 1) * loanPerCollateral / (loanPerCollateral - 1));
    }

    /* The most an attacker can make by borrowing the platform's whole debtLimit. */
    function bestProfit(platformLimit, liquidityShare) {
        var best = 0;
        for (var factor = 1 / LOAN_TO_VALUE + SEARCH_STEP; factor <= SEARCH_LIMIT; factor += SEARCH_STEP) {
            var profit = platformLimit * (1 - 1 / (factor * LOAN_TO_VALUE)) - manipCostFor(factor, liquidityShare);
            if (profit > best) { best = profit; }
        }
        return best;
    }

    figure.title("A safety margin lasts until that share of the liquidity is gone");
    figure.lede("Withdraw ask orders from the $COL market and watch the safe debtLimit fall toward the one the platform set.");

    var safetyMargin = figure.slider({
        id: "margin", label: "safety margin", min: 0, max: 80, step: 5, value: 50,
        format: function (value) { return value + "%"; }
    });
    var withdrawn = figure.slider({
        id: "withdrawn", label: "ask orders withdrawn from the $COL market", min: 0, max: MAX_WITHDRAWN, step: 5, value: 0,
        format: function (value) { return value + "%"; }
    });

    figure.legend([
        { label: "safe debtLimit", color: colors.green },
        { label: "platform's debtLimit", color: colors.ink, dash: true },
        { label: "attacker's best profit", color: colors.red }
    ]);
    var plot = figure.plot({ width: 380, height: 240, margin: { top: 14, right: 16, bottom: 38, left: 46 }, label: "Safe debtLimit, platform's debtLimit and the attacker's best profit as ask orders are withdrawn" });
    var message = figure.message();
    var stats = figure.stats();

    figure.draw(function () {
        var marginPercent = safetyMargin.value;
        var withdrawnPercent = withdrawn.value;
        var platformLimit = calculatedLimit * (1 - marginPercent / 100);
        var safeLimit = calculatedLimit * (1 - withdrawnPercent / 100);
        var profit = withdrawnPercent > marginPercent ? bestProfit(platformLimit, 1 - withdrawnPercent / 100) : 0;

        plot.clear();
        plot.domain([0, MAX_WITHDRAWN], [0, MAX_AMOUNT]);
        plot.axes({
            xTicks: [0, 30, 60, 90], xFormat: function (tick) { return tick + "%"; },
            yTicks: [0, 20, 40, 60], yFormat: function (tick) { return tick === 0 ? "$0" : "$" + tick + "M"; },
            xLabel: "ask orders withdrawn"
        });

        if (marginPercent < MAX_WITHDRAWN) {
            /* The exploitable region: the platform's debtLimit above the safe one. */
            plot.el("polygon", {
                points: [
                    [marginPercent, platformLimit], [MAX_WITHDRAWN, platformLimit], [MAX_WITHDRAWN, calculatedLimit * (1 - MAX_WITHDRAWN / 100)]
                ].map(function (point) { return plot.px(point[0]).toFixed(1) + "," + plot.py(point[1]).toFixed(1); }).join(" "),
                fill: colors.red, opacity: 0.18
            });
        }
        var profitCurve = [];
        for (var percent = 0; percent <= MAX_WITHDRAWN; percent += 1) {
            profitCurve.push([percent, percent > marginPercent ? bestProfit(platformLimit, 1 - percent / 100) : 0]);
        }
        plot.line(profitCurve, { color: colors.red, width: 2.2 });
        plot.line([[0, calculatedLimit], [MAX_WITHDRAWN, calculatedLimit * (1 - MAX_WITHDRAWN / 100)]], { color: colors.green, width: 2.5 });
        plot.line([[0, platformLimit], [MAX_WITHDRAWN, platformLimit]], { color: colors.ink, width: 1.8, dash: "6 4" });
        plot.vline(withdrawnPercent, { color: colors.muted, dash: "3 4" });
        plot.dot(withdrawnPercent, safeLimit, { color: colors.green, radius: 4.5 });
        plot.dot(withdrawnPercent, platformLimit, { color: colors.ink, radius: 4 });
        plot.dot(withdrawnPercent, profit, { color: colors.red, radius: 4 });

        var opening = "The platform calculated a safe debtLimit of " + millions(calculatedLimit) + " and set its own " +
            (marginPercent === 0 ? "equal to it" : marginPercent + "% lower, at " + millions(platformLimit)) + ". ";
        var text;
        if (withdrawnPercent > marginPercent) {
            text = opening + "With " + withdrawnPercent + "% of the ask orders withdrawn, the safe debtLimit has fallen to " + millions(safeLimit) +
                ", below the platform's. An attacker who borrows the platform's whole debtLimit can now make up to " + millions(profit) +
                ". The platform has to lower its debtLimit before liquidity falls this far.";
        } else if (marginPercent === 0) {
            text = opening + "Nothing has been withdrawn, so the best attack only breaks even. Any fall in liquidity makes the platform exploitable.";
        } else if (withdrawnPercent === marginPercent) {
            text = opening + "With " + withdrawnPercent + "% of the ask orders withdrawn, the safe debtLimit has fallen to the same amount. The best attack only breaks even, and any further withdrawal makes it profitable.";
        } else {
            text = opening + (withdrawnPercent === 0 ? "Nothing has been withdrawn" :
                "With " + withdrawnPercent + "% of the ask orders withdrawn, manipulation costs " + withdrawnPercent + "% less and the safe debtLimit has fallen to " + millions(safeLimit) + ", still above the platform's") +
                ", so no attack is profitable. The margin runs out when " + marginPercent + "% of the orders are gone.";
        }
        message.set(text);
        stats.set([
            { label: "platform's debtLimit", value: millions(platformLimit) },
            { label: "safe debtLimit now", value: millions(safeLimit), tone: "good" },
            { label: "attacker's best profit", value: millions(profit), tone: profit > 0.0005 ? "bad" : "muted" }
        ]);
    });

    figure.note("LTV of 0.5. Sample order book before any withdrawal: 1,000 $COL on offer for every $1 of price above the $100 starting price. Withdrawing removes the same share of the orders at every price, which lowers manipCost, and so the safe debtLimit, by that share. The attacker borrows the platform's whole debtLimit and picks the most profitable manipFactor.");
});
