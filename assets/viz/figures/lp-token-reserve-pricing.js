/* Post: lp-token-price-manipulation-attacks. Idea: a large trade unbalances the pool and raises the value of its
   reserves at oracle prices, but not its fair value; pricing LP tokens by their reserves lets the attacker borrow more
   than the tokens are worth once that increase exceeds the lending market's overcollateralisation ratio. */
DistbitViz.register("lp-token-reserve-pricing", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var RESERVE_START = 2000000;
    var PRICE_A = 1;
    var PRICE_B = 1;
    var AXIS_MAXIMUM = 13000000;

    figure.title("A large trade inflates LP tokens priced by their reserves");
    figure.lede("The pool holds 2,000,000 each of asset A and asset B, both worth $1 at the oracle. The attacker buys A from the pool with B. Change the size of the trade.");

    function millions(value) {
        return format.money(value / 1000000, 1) + "m";
    }

    var trade = figure.slider({
        id: "trade", label: "attacker's trade (asset B sold to the pool)", min: 0, max: 10000000, step: 500000, value: 6000000,
        format: millions
    });
    var ratio = figure.slider({
        id: "ratio", label: "overcollateralisation ratio of the lending market", min: 110, max: 300, step: 10, value: 150,
        format: function (value) { return value + "%"; }
    });

    var plot = figure.plot({ width: 380, height: 200, margin: { top: 0, right: 16, bottom: 0, left: 16 }, label: "Value of the pool's reserves before the trade, after it at oracle prices, and under fair pricing" });
    var message = figure.message();
    var stats = figure.stats();

    function reserveBar(top, valueA, valueB) {
        var left = plot.px(0);
        var widthA = plot.px(valueA) - left;
        var widthB = plot.px(valueA + valueB) - plot.px(valueA);
        plot.el("rect", { x: left, y: top, width: widthA, height: 18, fill: colors.cyan });
        plot.el("rect", { x: left + widthA, y: top, width: widthB, height: 18, fill: colors.violet });
        if (widthA >= 14) { plot.text(left + widthA / 2, top + 13, "A", { anchor: "middle", color: "#000", size: 11.5, weight: 600 }); }
        if (widthB >= 14) { plot.text(left + widthA + widthB / 2, top + 13, "B", { anchor: "middle", color: "#000", size: 11.5, weight: 600 }); }
    }

    figure.draw(function () {
        var constantProduct = RESERVE_START * RESERVE_START;
        var reserveB = RESERVE_START + trade.value;
        var reserveA = constantProduct / reserveB;
        var valueA = reserveA * PRICE_A;
        var valueB = reserveB * PRICE_B;
        var reservesValue = valueA + valueB;
        var fairValue = 2 * Math.sqrt(constantProduct * PRICE_A * PRICE_B);
        var inflation = reservesValue / fairValue;
        var ratioFraction = ratio.value / 100;
        var loanPerHundred = 100 * inflation / ratioFraction;
        var gainPerHundred = loanPerHundred - 100;
        var thresholdValue = fairValue * ratioFraction;
        var thresholdTrade = (ratioFraction + Math.sqrt(ratioFraction * ratioFraction - 1) - 1) * RESERVE_START;
        var pays = gainPerHundred > 1e-9;

        plot.clear();
        plot.domain([0, AXIS_MAXIMUM], [0, 1]);
        plot.text(16, 14, "Before the trade: " + millions(RESERVE_START * PRICE_A) + " A + " + millions(RESERVE_START * PRICE_B) + " B = " + millions(fairValue), { color: colors.ink, size: 12 });
        reserveBar(20, RESERVE_START * PRICE_A, RESERVE_START * PRICE_B);
        plot.text(16, 62, "After, at oracle prices: " + millions(valueA) + " A + " + millions(valueB) + " B = " + millions(reservesValue), { color: colors.ink, size: 12 });
        reserveBar(68, valueA, valueB);
        plot.text(16, 110, "Fair pricing, equal values with the same K: " + millions(fairValue), { color: colors.ink, size: 12 });
        reserveBar(116, fairValue / 2, fairValue / 2);

        var thresholdX = plot.px(thresholdValue);
        /* Two pieces, so the line crosses the bars but not the row titles between them. */
        [[65, 89], [113, 148]].forEach(function (piece) {
            plot.el("line", { x1: thresholdX, y1: piece[0], x2: thresholdX, y2: piece[1], stroke: colors.red, "stroke-width": 2, "stroke-dasharray": "4 3" });
        });
        var thresholdText = "attack pays past " + millions(thresholdValue) + " (" + ratio.value + "% of fair value)";
        if (thresholdX > 246) {
            plot.text(thresholdX + 3, 160, thresholdText, { anchor: "end", color: colors.red, size: 11.5 });
        } else {
            plot.text(Math.max(thresholdX, 136), 160, thresholdText, { anchor: "middle", color: colors.red, size: 11.5 });
        }
        [0, 4000000, 8000000, 12000000].forEach(function (tick) {
            plot.el("line", { x1: plot.px(tick), y1: 172, x2: plot.px(tick), y2: 176, stroke: colors.line, "stroke-width": 1 });
            plot.text(plot.px(tick), 190, tick === 0 ? "$0" : "$" + tick / 1000000 + "m", { anchor: tick === 0 ? "start" : "middle", color: colors.muted, size: 11, mono: true });
        });
        plot.el("line", { x1: plot.px(0), y1: 172, x2: plot.px(AXIS_MAXIMUM), y2: 172, stroke: colors.line, "stroke-width": 1 });

        var text;
        if (trade.value === 0) {
            text = "With no trade the reserves are of equal value and both ways of pricing the LP token agree. Against $100 of LP tokens the lending market lends up to " +
                format.money(loanPerHundred, 2) + ".";
        } else {
            text = "The trade leaves the pool with " + format.number(reserveA) + " A and " + format.number(reserveB) + " B. The product of the reserves (K) is unchanged, but at oracle prices they are worth " +
                millions(reservesValue) + " instead of " + millions(fairValue) + ", so LP tokens priced by their reserves are valued at " + format.percent(inflation, 1) + " of their fair value. ";
            if (pays) {
                text += "Against LP tokens worth $100 the lending market lends up to " + format.money(loanPerHundred, 2) + ". The attacker keeps the loan, leaves the LP tokens behind and undoes the trade, " +
                    format.money(gainPerHundred, 2) + " ahead per $100.";
            } else {
                text += "That is not above the " + ratio.value + "% overcollateralisation ratio, so the largest loan, " + format.money(loanPerHundred, 2) + " per $100 of LP tokens, is no more than the tokens are worth. The attack needs a trade larger than " +
                    format.money(thresholdTrade / 1000000, 2) + "m.";
            }
        }
        message.set(text);
        stats.set([
            { label: "LP token priced by reserves", value: format.percent(inflation, 1) + " of fair", tone: inflation > 1 ? "warn" : null },
            { label: "largest loan per $100 of LP tokens", value: format.money(loanPerHundred, 2) },
            { label: "attacker's gain per $100", value: pays ? format.signedMoney(gainPerHundred, 2) : "none", tone: pays ? "bad" : "muted" }
        ]);
    });

    figure.note("A model, not data. A constant-product pool with no trading fee; the oracle prices of A and B stay at $1 throughout. Pricing by reserves values an LP token at its share of the reserves at oracle prices. Fair pricing values it at its share of 2 × sqrt(K × price of A × price of B), which a trade does not change.");
});
