/* Post: draft-making-price-manipulation-attacks-un-profitable. Idea: for one manipFactor, the debtLimit is the loan
   at which loanValue catches up with the attacker's costs (manipCost plus collateralCost). A higher manipFactor
   raises where the costs start and steepens the loan line, so the break-even loan can move either way. */
DistbitViz.register("manip-break-even", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var START_PRICE = 100;
    var COL_PER_DOLLAR_OF_PRICE = 1000;
    /* Chart limits, in millions of dollars. */
    var MAX_COLLATERAL = 100;
    var MAX_VALUE = 150;

    /* Dollar amounts are held in millions. */
    function millions(value) {
        if (value > 0 && value < 0.995) { return "$" + format.number(value * 1000) + "k"; }
        var digits = value >= 100 ? 0 : (value >= 10 ? 1 : 2);
        return "$" + Number(value).toLocaleString("en-US", { maximumFractionDigits: digits }) + "M";
    }

    /* An amount per $1 of collateral: cents where that is exact, otherwise tenths of a cent. */
    function perDollar(value) {
        var thousandths = Math.round(value * 1000);
        return format.money(thousandths / 1000, thousandths % 10 === 0 ? 2 : 3);
    }

    /* Slippage on the sample order book: the amount paid for the $COL bought minus its value at the starting price. */
    function manipCostFor(manipFactor) {
        return COL_PER_DOLLAR_OF_PRICE * START_PRICE * START_PRICE * Math.pow(manipFactor - 1, 2) / 2 / 1e6;
    }

    figure.title("The debtLimit is the loan at which the attacker breaks even");
    figure.lede("Change how far the attacker pushes the price. A higher manipFactor costs more slippage but lets each $1 of collateral borrow more.");

    var manipFactor = figure.slider({
        id: "manip-factor", label: "manipFactor", min: 1.1, max: 5, step: 0.1, value: 3,
        format: function (value) { return value.toFixed(1) + " ($100 → " + format.money(START_PRICE * value) + ")"; }
    });
    var loanToValue = figure.slider({
        id: "ltv", label: "LTV", min: 0.3, max: 0.95, step: 0.05, value: 0.5,
        format: function (value) { return value.toFixed(2); }
    });

    figure.legend([
        { label: "loanValue", color: colors.cyan },
        { label: "manipCost + collateralCost", color: colors.amber, dash: true },
        { label: "shaded: attacker's profit", color: colors.red }
    ]);
    var plot = figure.plot({ width: 380, height: 250, margin: { top: 14, right: 16, bottom: 38, left: 46 }, label: "The loan and the attacker's costs against the collateral deposited" });
    var message = figure.message();
    var stats = figure.stats();

    figure.draw(function () {
        var factor = manipFactor.value;
        var loanPerCollateral = factor * loanToValue.value;
        var manipCost = manipCostFor(factor);
        var attackPossible = loanPerCollateral > 1 + 1e-9;
        var breakEvenCollateral = attackPossible ? manipCost / (loanPerCollateral - 1) : Infinity;
        var debtLimit = attackPossible ? breakEvenCollateral * loanPerCollateral : Infinity;
        var crossingOnChart = breakEvenCollateral <= MAX_COLLATERAL && debtLimit <= MAX_VALUE;
        var loanCeiling = MAX_VALUE / loanPerCollateral;
        var costCeiling = MAX_VALUE - manipCost;

        function loanAt(collateral) { return Math.min(MAX_VALUE, collateral * loanPerCollateral); }
        function costsAt(collateral) { return Math.min(MAX_VALUE, manipCost + collateral); }
        function corner(collateral, value) { return plot.px(collateral).toFixed(1) + "," + plot.py(value).toFixed(1); }

        plot.clear();
        plot.domain([0, MAX_COLLATERAL], [0, MAX_VALUE]);
        var axisMoney = function (tick) { return tick === 0 ? "$0" : "$" + tick + "M"; };
        plot.axes({
            xTicks: [0, 25, 50, 75, 100], xFormat: axisMoney,
            yTicks: [0, 50, 100, 150], yFormat: axisMoney,
            xLabel: "collateralCost: true value of the $COL deposited"
        });

        if (crossingOnChart) {
            /* The profit wedge between the two lines, right of the break-even and inside the chart. */
            var wedgeCollaterals = [breakEvenCollateral, loanCeiling, costCeiling, MAX_COLLATERAL]
                .filter(function (collateral) { return collateral >= breakEvenCollateral && collateral <= MAX_COLLATERAL; })
                .sort(function (first, second) { return first - second; });
            var upperEdge = wedgeCollaterals.map(function (collateral) { return corner(collateral, loanAt(collateral)); });
            var lowerEdge = wedgeCollaterals.slice().reverse().map(function (collateral) { return corner(collateral, costsAt(collateral)); });
            plot.el("polygon", { points: upperEdge.concat(lowerEdge).join(" "), fill: colors.red, opacity: 0.25 });

            plot.el("line", {
                x1: plot.px(breakEvenCollateral), y1: plot.py(0), x2: plot.px(breakEvenCollateral), y2: plot.py(debtLimit),
                stroke: colors.muted, "stroke-width": 1, "stroke-dasharray": "3 4"
            });
            plot.hline(debtLimit, { color: colors.green, dash: "5 4", width: 1.2 });
            var limitText = "debtLimit " + millions(debtLimit);
            if (breakEvenCollateral >= 30) {
                plot.text(plot.px(0) + 6, plot.py(debtLimit) - 6, limitText, { color: colors.green, size: 11.5 });
            } else {
                plot.text(plot.px(MAX_COLLATERAL) - 2, plot.py(debtLimit) + (debtLimit >= 15 ? 14 : -6), limitText, { anchor: "end", color: colors.green, size: 11.5 });
            }
        }

        var costEnd = Math.min(MAX_COLLATERAL, costCeiling);
        var loanEnd = Math.min(MAX_COLLATERAL, loanCeiling);
        plot.line([[0, manipCost], [costEnd, manipCost + costEnd]], { color: colors.amber, width: 2.2, dash: "6 4" });
        plot.line([[0, 0], [loanEnd, loanEnd * loanPerCollateral]], { color: colors.cyan, width: 2.5 });
        plot.dot(0, manipCost, { color: colors.amber, radius: 4 });
        if (crossingOnChart) {
            plot.dot(breakEvenCollateral, debtLimit, { color: colors.strong, radius: 5, hollow: true });
        }

        var text = "Pushing $COL from $100 to " + format.money(START_PRICE * factor) + " costs " + millions(manipCost) +
            " in slippage (manipCost), which is where the dashed line starts. ";
        if (attackPossible) {
            text += "Each $1 of collateral then borrows " + perDollar(loanPerCollateral) + ", a gain of " + perDollar(loanPerCollateral - 1) +
                ", so the slippage is recovered at " + millions(breakEvenCollateral) + " of collateral and a loan of " + millions(debtLimit) +
                ". A debtLimit of " + millions(debtLimit) + " stops an attack at this manipFactor from making a profit." +
                (crossingOnChart ? "" : " That point is beyond the edge of the chart.");
        } else if (loanPerCollateral < 1 - 1e-9) {
            text += "Each $1 of collateral then borrows only " + perDollar(loanPerCollateral) +
                ", so the attacker gives up more collateral than they borrow and the lines never meet. An attack needs manipFactor above 1 / LTV = " +
                (1 / loanToValue.value).toFixed(2) + ".";
        } else {
            text += "Each $1 of collateral then borrows exactly $1.00, so the loan only returns the collateral and the slippage is never recovered. An attack needs manipFactor above 1 / LTV = " +
                (1 / loanToValue.value).toFixed(2) + ".";
        }
        message.set(text);
        stats.set([
            { label: "manipCost", value: millions(manipCost), tone: "warn" },
            { label: "loan per $1 of collateral", value: perDollar(loanPerCollateral), tone: "accent" },
            { label: "break-even collateralCost", value: attackPossible ? millions(breakEvenCollateral) : "none", tone: attackPossible ? null : "muted" },
            { label: "debtLimit for this manipFactor", value: attackPossible ? millions(debtLimit) : "not needed", tone: attackPossible ? "good" : "muted" }
        ]);
    });

    figure.note("Sample order book: 1,000 $COL on offer for every $1 of price above the $100 starting price. manipCost is what the attacker pays for the $COL they buy minus its value at $100, which comes to $5M × (manipFactor - 1)². Other order books give other costs; the construction is the same.");
});
