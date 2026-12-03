/* Post: draft-making-price-manipulation-attacks-un-profitable. Idea: the attacker pays manipCost once but borrows
   up to the debtLimit on every lending market that accepts $COL, so limits each market sets on its own stop
   protecting once there is more than one market; a limit shared between them still does. */
DistbitViz.register("manip-shared-markets", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var START_PRICE = 100;
    var COL_PER_DOLLAR_OF_PRICE = 1000;
    var LOAN_TO_VALUE = 0.5;
    var MAX_MARKETS = 6;
    var SEARCH_STEP = 0.0005;
    var SEARCH_LIMIT = 12;
    /* Chart width, in millions of dollars. */
    var MAX_AMOUNT = 350;

    /* Dollar amounts are held in millions. */
    function millions(value) {
        if (value < 0.0005) { return "$0"; }
        if (value < 0.995) { return "$" + format.number(value * 1000) + "k"; }
        var digits = value >= 100 ? 0 : (value >= 10 ? 1 : 2);
        return "$" + Number(value).toLocaleString("en-US", { maximumFractionDigits: digits }) + "M";
    }

    /* Slippage on the sample order book: the amount paid for the $COL bought minus its value at the starting price. */
    function manipCostFor(manipFactor) {
        return COL_PER_DOLLAR_OF_PRICE * START_PRICE * START_PRICE * Math.pow(manipFactor - 1, 2) / 2 / 1e6;
    }

    /* The debtLimit one market computes on its own: the lowest value over every manipFactor above 1 / LTV. */
    var singleMarketLimit = Infinity;
    for (var searchFactor = 1 / LOAN_TO_VALUE + SEARCH_STEP; searchFactor <= SEARCH_LIMIT; searchFactor += SEARCH_STEP) {
        var loanPerCollateral = searchFactor * LOAN_TO_VALUE;
        singleMarketLimit = Math.min(singleMarketLimit, manipCostFor(searchFactor) * loanPerCollateral / (loanPerCollateral - 1));
    }

    /* The most profitable attack when the attacker can borrow totalLoans across all markets. */
    function bestAttack(totalLoans) {
        var best = null;
        for (var factor = 1 / LOAN_TO_VALUE + SEARCH_STEP; factor <= SEARCH_LIMIT; factor += SEARCH_STEP) {
            var collateral = totalLoans / (factor * LOAN_TO_VALUE);
            var manipCost = manipCostFor(factor);
            var profit = totalLoans - collateral - manipCost;
            if (!best || profit > best.profit) {
                best = { manipFactor: factor, collateral: collateral, manipCost: manipCost, profit: profit };
            }
        }
        return best;
    }

    figure.title("The manipulation is paid for once and used on every market");
    figure.lede("Set how many lending markets accept $COL as collateral, and whether each sets its own debtLimit or they share one.");

    var marketCount = figure.slider({
        id: "markets", label: "lending markets that accept $COL", min: 1, max: MAX_MARKETS, step: 1, value: 5
    });
    var limitRule = figure.choice({
        id: "limit", label: "debtLimit", value: "own",
        options: [{ value: "own", label: "each market sets its own" }, { value: "shared", label: "one limit shared by all" }]
    });

    figure.legend([
        { label: "loans", color: colors.cyan },
        { label: "collateral deposited", color: colors.amber },
        { label: "manipCost, paid once", color: colors.pink },
        { label: "attacker's profit", color: colors.red }
    ]);
    var plot = figure.plot({ width: 380, height: 150, margin: { top: 10, right: 16, bottom: 30, left: 12 }, label: "Loans taken across the markets against the attacker's costs" });
    var message = figure.message();
    var stats = figure.stats();

    figure.draw(function () {
        var markets = marketCount.value;
        var shared = limitRule.value === "shared";
        var limitPerMarket = shared ? singleMarketLimit / markets : singleMarketLimit;
        var totalLoans = limitPerMarket * markets;
        var attack = bestAttack(totalLoans);
        var profit = Math.max(0, attack.profit);
        var collateralPerMarket = attack.collateral / markets;

        plot.clear();
        plot.domain([0, MAX_AMOUNT], [0, 1]);
        [0, 100, 200, 300].forEach(function (tick) {
            plot.el("line", { x1: plot.px(tick), y1: 26, x2: plot.px(tick), y2: 116, stroke: colors.grid, "stroke-width": 1 });
            plot.text(plot.px(tick), 134, tick === 0 ? "$0" : "$" + tick + "M", { anchor: "middle", color: colors.muted, size: 11, mono: true });
        });

        function segment(start, end, top, color, style) {
            var look = style || {};
            var left = plot.px(start);
            var width = Math.max(0.5, plot.px(end) - left - (look.gap ? 1.5 : 0));
            plot.el("rect", { x: left, y: top, width: width, height: 20, fill: color, opacity: look.opacity === undefined ? 0.92 : look.opacity });
        }

        plot.text(plot.px(0), 20, "Loans taken on " + markets + (markets === 1 ? " market: " : " markets: ") + millions(totalLoans), { color: colors.ink, size: 12 });
        for (var index = 0; index < markets; index += 1) {
            segment(index * limitPerMarket, (index + 1) * limitPerMarket, 26, colors.cyan, { gap: true });
        }

        plot.text(plot.px(0), 80, "Where the loans go: " + millions(attack.collateral + attack.manipCost) + " of costs, " + millions(profit) + " of profit", { color: colors.ink, size: 12 });
        for (var deposit = 0; deposit < markets; deposit += 1) {
            segment(deposit * collateralPerMarket, (deposit + 1) * collateralPerMarket, 86, colors.amber, { gap: true });
        }
        segment(attack.collateral, attack.collateral + attack.manipCost, 86, colors.pink, { gap: true });
        if (profit > 0.0005) {
            segment(attack.collateral + attack.manipCost, totalLoans, 86, colors.red);
        }

        var breakdown = "a loan of " + millions(totalLoans) + " against " + millions(attack.collateral) + " of collateral and " + millions(attack.manipCost) + " of slippage";
        var text;
        if (markets === 1) {
            text = "With one market, its debtLimit of " + millions(singleMarketLimit) + " makes the most profitable attack break even: " + breakdown + ".";
        } else if (shared) {
            text = "The " + markets + " markets share one debtLimit of " + millions(singleMarketLimit) + ", " + millions(limitPerMarket) +
                " each. The attacker can borrow no more in total than from a single market, so the most profitable attack only breaks even: " + breakdown + ".";
        } else {
            text = "Each of the " + markets + " markets sets its own debtLimit of " + millions(singleMarketLimit) + ", so the attacker can borrow " + millions(totalLoans) +
                ". They push the price once, to " + attack.manipFactor.toFixed(2) + " times its starting value, for " + millions(attack.manipCost) +
                " of slippage, and deposit " + millions(attack.collateral) + " of collateral across the markets. That leaves a profit of " + millions(profit) +
                ". The slippage does not grow with the number of markets that accept the manipulated price.";
        }
        message.set(text);
        stats.set([
            { label: "manipFactor used", value: attack.manipFactor.toFixed(2) },
            { label: "manipCost, paid once", value: millions(attack.manipCost), tone: "warn" },
            { label: "collateral deposited", value: millions(attack.collateral) },
            { label: "attacker's profit", value: millions(profit), tone: profit > 0.0005 ? "bad" : "muted" }
        ]);
    });

    figure.note("Every market uses an LTV of 0.5 and reads the same manipulated price. Sample order book: 1,000 $COL on offer for every $1 of price above the $100 starting price. The attacker borrows up to the limit on every market and picks the manipFactor that leaves the most profit.");
});
