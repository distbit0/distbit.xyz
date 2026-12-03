/* Post: the-collateral-price-reflexivity-continuum. Idea: reflexivity adds further falls on top of an initial fall in
   the collateral's price, so the more reflexive the collateral, the higher the overcollateralisation ratio needed to
   stay solvent; at the far end no ratio is enough. */
DistbitViz.register("reflexivity-feedback-loop", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var START_PRICE = 100;
    var STABLECOIN_VALUE = 100;

    figure.title("More reflexive collateral needs a higher overcollateralisation ratio");
    figure.lede("The collateral's price falls. Reflexivity is the share of each fall that comes back as a further fall. Raise it, then find the ratio that still covers the stablecoin.");

    var percentLabel = function (value) { return value + "%"; };
    var reflexivity = figure.slider({ id: "reflexivity", label: "reflexivity", min: 0, max: 100, step: 5, value: 30, format: percentLabel });
    var initialFall = figure.slider({ id: "initial-fall", label: "initial fall in collateral price", min: 5, max: 50, step: 5, value: 20, format: percentLabel });
    var ratio = figure.slider({ id: "ratio", label: "overcollateralisation ratio", min: 100, max: 300, step: 10, value: 150, format: percentLabel });

    figure.legend([
        { label: "price left", color: colors.green },
        { label: "further falls caused by earlier falls", color: colors.amber },
        { label: "initial fall", color: colors.pink }
    ]);
    var plot = figure.plot({ width: 380, height: 112, margin: { top: 0, right: 16, bottom: 0, left: 16 }, label: "Collateral price split into the price left, the initial fall and the further falls it causes" });
    var message = figure.message();
    var stats = figure.stats();

    var BAR_TOP = 32;
    var BAR_HEIGHT = 36;

    function barSegment(fromPrice, toPrice, color, opacity) {
        var left = plot.px(Math.min(fromPrice, toPrice));
        var segmentWidth = Math.abs(plot.px(toPrice) - plot.px(fromPrice));
        if (segmentWidth <= 0) { return 0; }
        plot.el("rect", { x: left, y: BAR_TOP, width: segmentWidth, height: BAR_HEIGHT, fill: color, opacity: opacity === undefined ? 1 : opacity });
        return segmentWidth;
    }

    /* Text inside a bar segment, with an outline in the segment's colour so the marker line does not cut through it. */
    function barText(fromPrice, toPrice, content, mono, segmentColor) {
        var element = plot.text((plot.px(fromPrice) + plot.px(toPrice)) / 2, BAR_TOP + BAR_HEIGHT / 2 + 4, content, {
            anchor: "middle", color: "#000", size: 11.5, weight: 600, mono: mono
        });
        element.setAttribute("stroke", segmentColor);
        element.setAttribute("stroke-width", 4);
        element.setAttribute("stroke-linejoin", "round");
        element.setAttribute("paint-order", "stroke");
    }

    figure.draw(function () {
        var share = reflexivity.value / 100;
        var firstFall = initialFall.value;
        var ratioPercent = ratio.value;
        /* A fall of 1 point causes a further fall of `share` points, so the falls sum to firstFall / (1 - share). */
        var totalFall = share === 1 ? START_PRICE : Math.min(START_PRICE, firstFall / (1 - share));
        var finalPrice = START_PRICE - totalFall;
        if (finalPrice < 1e-9) { finalPrice = 0; totalFall = START_PRICE; }
        var furtherFalls = totalFall - firstFall;
        var insolvencyPrice = START_PRICE * 100 / ratioPercent;
        var collateralValue = ratioPercent * finalPrice / START_PRICE;
        var covered = collateralValue >= STABLECOIN_VALUE - 1e-9;
        var minimumRatio = finalPrice > 0 ? 100 * START_PRICE / finalPrice : null;

        plot.clear();
        plot.domain([0, START_PRICE], [0, 1]);
        var unitsPerPoint = (plot.px(START_PRICE) - plot.px(0)) / START_PRICE;

        /* The bar: price left, then one slice per round of feedback, then the initial fall. */
        plot.el("rect", { x: plot.px(0), y: BAR_TOP, width: plot.px(START_PRICE) - plot.px(0), height: BAR_HEIGHT, fill: "#161616" });
        var priceLeftWidth = barSegment(0, finalPrice, colors.green);
        var sliceTop = START_PRICE - firstFall;
        var sliceFall = firstFall * share;
        var sliceIndex = 0;
        while (sliceTop > finalPrice + 1e-9 && sliceIndex < 400) {
            var sliceBottom = Math.max(finalPrice, sliceTop - sliceFall);
            if ((sliceTop - sliceBottom) * unitsPerPoint < 1.5) { sliceBottom = finalPrice; }
            barSegment(sliceBottom, sliceTop, colors.amber, sliceIndex % 2 === 0 ? 1 : 0.62);
            sliceTop = sliceBottom;
            sliceFall *= share;
            sliceIndex += 1;
        }
        var firstFallWidth = barSegment(START_PRICE - firstFall, START_PRICE, colors.pink);

        /* The price below which the collateral is worth less than the stablecoin it backs. */
        var markerX = plot.px(insolvencyPrice);
        plot.el("rect", { x: plot.px(0), y: BAR_TOP - 9, width: markerX - plot.px(0), height: 4, fill: colors.red, opacity: 0.75 });
        plot.el("line", { x1: markerX, y1: BAR_TOP - 13, x2: markerX, y2: BAR_TOP + BAR_HEIGHT + 5, stroke: colors.red, "stroke-width": 2, "stroke-dasharray": "4 3" });
        plot.text(DistbitViz.clamp(markerX, 82, 298), 13, "insolvent below " + format.money(insolvencyPrice, 2), { anchor: "middle", color: colors.red, size: 11.5 });

        if (priceLeftWidth >= 118) {
            barText(0, finalPrice, "price left " + format.money(finalPrice, 2), false, colors.green);
        } else if (priceLeftWidth >= 52) {
            barText(0, finalPrice, format.money(finalPrice, 2), true, colors.green);
        }
        if (furtherFalls * unitsPerPoint >= 44) {
            barText(finalPrice, START_PRICE - firstFall, format.number(furtherFalls, 1) + "%", true, colors.amber);
        }
        if (firstFallWidth >= 30) {
            barText(START_PRICE - firstFall, START_PRICE, firstFall + "%", true, colors.pink);
        }

        [0, 25, 50, 75, 100].forEach(function (tick) {
            plot.el("line", { x1: plot.px(tick), y1: BAR_TOP + BAR_HEIGHT, x2: plot.px(tick), y2: BAR_TOP + BAR_HEIGHT + 4, stroke: colors.line, "stroke-width": 1 });
            plot.text(plot.px(tick), BAR_TOP + BAR_HEIGHT + 18, "$" + tick, { anchor: tick === 0 ? "start" : (tick === 100 ? "end" : "middle"), color: colors.muted, size: 11, mono: true });
        });
        plot.text((plot.px(0) + plot.px(START_PRICE)) / 2, 108, "collateral price, starting at $100", { anchor: "middle", color: colors.muted, size: 11.5 });

        var text;
        var ratioText = ratioPercent + "%";
        if (share === 0) {
            text = "With no reflexivity the " + firstFall + "% fall is the whole fall.";
        } else if (share === 1) {
            text = "At 100% reflexivity every fall causes a further fall of the same size, so any fall takes the price to zero.";
        } else {
            text = "A " + firstFall + "% fall causes a further " + format.number(firstFall * share, 1) + "% fall, which causes a further " +
                format.number(firstFall * share * share, 1) + "%, and so on. ";
            text += finalPrice === 0 ? "The falls add up to the whole price, so it ends at zero." : "The falls add up to " + format.number(totalFall, 1) + "%.";
        }
        if (finalPrice === 0) {
            text += " No overcollateralisation ratio covers the stablecoin.";
            if (share === 1) { text += " This is the end of the continuum where algo stables sit."; }
        } else if (covered) {
            text += " Collateral posted at " + ratioText + " is now worth " + format.money(collateralValue, 2) + " per $100 of stablecoin, so the stablecoin is still covered. Any ratio from " +
                format.number(minimumRatio, 1) + "% up survives this fall.";
        } else {
            text += " Collateral posted at " + ratioText + " is now worth " + format.money(collateralValue, 2) + " per $100 of stablecoin, so the stablecoin is no longer covered. Surviving this fall takes a ratio of at least " +
                format.number(minimumRatio, 1) + "%.";
        }
        message.set(text);
        stats.set([
            { label: "total fall", value: format.number(totalFall, 1) + "%", tone: "warn" },
            { label: "collateral per $100 of stablecoin", value: format.money(collateralValue, 2), tone: covered ? "good" : "bad" },
            { label: "minimum ratio for this fall", value: minimumRatio === null ? "none is enough" : format.number(minimumRatio, 1) + "%", tone: minimumRatio === null ? "bad" : null }
        ]);
    });

    figure.note("A model, not data. Each fall of 1 point in the collateral's price causes a further fall of (reflexivity) points, so an initial fall ends as a total fall of initial fall / (1 - reflexivity). The stablecoin counts as covered while the collateral is worth at least the stablecoin it backs. The post gives no formula for reflexivity; this is the simplest one that fits its definition.");
});
