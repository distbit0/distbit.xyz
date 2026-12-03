/* Post: the-different-types-of-futarchy. Idea: asset futarchy always backs the price range from $0 up to the
   current price and gets the upside without collateral, while KPI futarchy backs only the bounds it sets, so KPI
   futarchy needs less collateral exactly when the expected range is under 100% of the starting price. */
DistbitViz.register("futarchy-types-capital-range", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var TOKEN_PRICE = 10;
    var AXIS_MAXIMUM = 20;

    figure.title("A narrow expected range favours KPI futarchy, a wide one asset futarchy");
    figure.lede("A token trades at $10. Set the lowest and highest prices expected during the market. The post's two examples are $9.50 to $10.50 and $7 to $18.");

    var lowestPrice = figure.slider({
        id: "low", label: "lowest expected price", min: 0, max: 9.5, step: 0.5, value: 9.5,
        format: function (value) { return format.money(value, 2); }
    });
    var highestPrice = figure.slider({
        id: "high", label: "highest expected price", min: 10.5, max: 20, step: 0.5, value: 10.5,
        format: function (value) { return format.money(value, 2); }
    });

    var plot = figure.plot({ width: 380, height: 196, label: "Price range backed by collateral in asset futarchy and in KPI futarchy" });
    var message = figure.message();
    var stats = figure.stats();

    function timesText(ratio) {
        return format.number(ratio, ratio >= 10 ? 0 : (ratio < 2 ? 2 : 1)) + " times";
    }

    figure.draw(function () {
        var low = lowestPrice.value;
        var high = highestPrice.value;
        var expectedRange = high - low;
        var assetCollateral = TOKEN_PRICE;
        var kpiCollateral = expectedRange;
        var rangeShareOfPrice = expectedRange / TOKEN_PRICE;

        plot.clear();
        var axisLeft = 16;
        var axisRight = 364;
        var axisY = 152;
        function priceX(price) { return axisLeft + price / AXIS_MAXIMUM * (axisRight - axisLeft); }

        /* Asset futarchy: collateral covers $0 up to the price; the upside is covered without collateral. */
        plot.text(axisLeft, 14, "Asset futarchy: collateral per token", { color: colors.ink, size: 12 });
        plot.text(axisRight, 14, format.money(assetCollateral, 2), { anchor: "end", color: colors.strong, size: 12, mono: true, weight: 600 });
        plot.el("rect", { x: priceX(0), y: 22, width: priceX(low) - priceX(0), height: 18, fill: colors.green, opacity: 0.35 });
        plot.el("rect", { x: priceX(low), y: 22, width: priceX(TOKEN_PRICE) - priceX(low), height: 18, fill: colors.green });
        plot.el("rect", {
            x: priceX(TOKEN_PRICE), y: 23, width: priceX(high) - priceX(TOKEN_PRICE), height: 16,
            fill: "none", stroke: colors.green, "stroke-width": 1.3, "stroke-dasharray": "4 3"
        });
        plot.text(axisLeft, 55, low > 0 ? format.money(low, 2) + " below the range" : "nothing below the range", { color: colors.muted, size: 11.5 });
        plot.text(axisRight, 55, "upside: no collateral", { anchor: "end", color: colors.muted, size: 11.5 });

        /* KPI futarchy: collateral covers the bounds and nothing else. */
        plot.text(axisLeft, 86, "KPI futarchy: collateral per pair", { color: colors.ink, size: 12 });
        plot.text(axisRight, 86, format.money(kpiCollateral, 2), { anchor: "end", color: colors.strong, size: 12, mono: true, weight: 600 });
        plot.el("rect", { x: priceX(low), y: 94, width: priceX(high) - priceX(low), height: 18, fill: colors.cyan });
        plot.text(axisLeft, 127, "bounds set at " + format.money(low, 2) + " and " + format.money(high, 2), { color: colors.muted, size: 11.5 });

        /* Mark the current price on each bar and on the axis, without running a line through the row labels. */
        [[18, 44], [90, 116], [axisY - 9, axisY]].forEach(function (span) {
            plot.el("line", { x1: priceX(TOKEN_PRICE), y1: span[0], x2: priceX(TOKEN_PRICE), y2: span[1], stroke: colors.strong, "stroke-width": 1.5 });
        });
        plot.el("line", { x1: axisLeft, y1: axisY, x2: axisRight, y2: axisY, stroke: colors.line, "stroke-width": 1 });
        [0, 5, 10, 15, 20].forEach(function (tick) {
            var isPrice = tick === TOKEN_PRICE;
            plot.el("line", { x1: priceX(tick), y1: axisY, x2: priceX(tick), y2: axisY + 4, stroke: colors.line, "stroke-width": 1 });
            plot.text(priceX(tick), axisY + 16, isPrice ? "$10 now" : "$" + tick, {
                anchor: "middle", color: isPrice ? colors.strong : colors.muted, size: 11, mono: true
            });
        });
        plot.text((axisLeft + axisRight) / 2, 191, "token price", { anchor: "middle", color: colors.muted, size: 11.5 });

        var rangeText = "The expected range, " + format.money(low, 2) + " to " + format.money(high, 2) + ", is ";
        var text;
        var verdict;
        if (expectedRange < TOKEN_PRICE) {
            text = rangeText + format.percent(rangeShareOfPrice) + " of the $10 price. Asset futarchy locks " + format.money(assetCollateral, 2) + " per token" +
                (low > 0 ? ", of which " + format.money(low, 2) + " backs prices below the range" : "") + ". A KPI market bounded at " + format.money(low, 2) +
                " and " + format.money(high, 2) + " gives the same exposure with " + format.money(kpiCollateral, 2) + " of collateral, so KPI futarchy is " +
                timesText(assetCollateral / kpiCollateral) + " more capital efficient.";
            verdict = { label: "more capital efficient", value: "KPI, " + timesText(assetCollateral / kpiCollateral).replace(" times", "x"), tone: "accent" };
        } else if (expectedRange > TOKEN_PRICE) {
            text = rangeText + format.percent(rangeShareOfPrice) + " of the $10 price. A KPI market that covers it locks " + format.money(kpiCollateral, 2) +
                " per pair. Holding the token costs " + format.money(assetCollateral, 2) + " and covers the upside to " + format.money(high, 2) +
                " and beyond with no extra collateral, so asset futarchy is " + timesText(kpiCollateral / assetCollateral) + " more capital efficient.";
            verdict = { label: "more capital efficient", value: "asset, " + timesText(kpiCollateral / assetCollateral).replace(" times", "x"), tone: "good" };
        } else {
            text = rangeText + "exactly 100% of the $10 price, so both designs lock " + format.money(assetCollateral, 2) +
                " for the same exposure. A narrower range favours KPI futarchy and a wider one favours asset futarchy.";
            verdict = { label: "more capital efficient", value: "equal", tone: "muted" };
        }
        message.set(text);
        stats.set([
            { label: "expected range / price", value: format.percent(rangeShareOfPrice), tone: rangeShareOfPrice < 1 ? "accent" : (rangeShareOfPrice > 1 ? "good" : "muted") },
            { label: "asset futarchy collateral", value: format.money(assetCollateral, 2), tone: "good" },
            { label: "KPI futarchy collateral", value: format.money(kpiCollateral, 2), tone: "accent" },
            verdict
        ]);
    });

    figure.note("Collateral is counted for one unit of exposure, a position that gains or loses $1 for each $1 move in the token price, without leverage. In asset futarchy that is one token, bought or sold at $10. In KPI futarchy it is one long and short pair whose bounds are the expected range. The KPI market does not price outcomes outside its bounds.");
});
