/* Post: addressing-the-self-fulfilling-futarchy-manipulation-attack. Idea: the counter-manipulation window is the gap
   between the market manipulation threshold, set by what winning is worth to the proposer, and the metric
   manipulation threshold, set by how fast the cost of raising the metric accelerates. */
DistbitViz.register("self-fulfilling-window", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    /* Inputs of the model linked in the post, at its default values. */
    var MAX_FORECAST = 200;
    var START_PRICE = 0.5;
    var FORECAST_GAP = 30;
    var PRICE_IMPACT = 0.5;
    var INITIAL_METRIC_COST = 2000;
    var OWN_VALUE_PER_UNIT = 700;
    var CAPITAL_COST = 0.15;
    var MAX_METRIC_INCREASE = (1 - START_PRICE) * MAX_FORECAST;
    var PRICE_IMPACT_LOSS_PER_SHARE = FORECAST_GAP * PRICE_IMPACT / MAX_FORECAST;
    var CAPITAL_PER_SHARE = (START_PRICE * MAX_FORECAST + FORECAST_GAP * PRICE_IMPACT) / MAX_FORECAST;
    var POSITION_COST_PER_SHARE = PRICE_IMPACT_LOSS_PER_SHARE + CAPITAL_PER_SHARE * CAPITAL_COST;
    var MAX_SHARES = 1000000;
    var SEARCH_LIMIT = 3000000;
    var SEARCH_STEP = 1000;
    var MIN_PROFIT = -100000;
    var MAX_PROFIT = 200000;

    function marketOnlyProfit(shares, grantValue) {
        return grantValue - POSITION_COST_PER_SHARE * shares;
    }
    /* The metric increase that maximises the proposer's profit, between zero and the top of the forecast range. */
    function bestMetricIncrease(shares, acceleration) {
        var gainPerUnit = shares / MAX_FORECAST + OWN_VALUE_PER_UNIT;
        var firstUnitCost = (1 + CAPITAL_COST) * INITIAL_METRIC_COST;
        if (gainPerUnit <= firstUnitCost) { return 0; }
        if (acceleration === 0) { return MAX_METRIC_INCREASE; }
        return Math.min(MAX_METRIC_INCREASE, (gainPerUnit - firstUnitCost) / ((1 + CAPITAL_COST) * acceleration));
    }
    /* The proposer wins the grant under both strategies, so the value of winning is in both payoffs. */
    function metricStrategyProfit(shares, acceleration, grantValue) {
        var increase = bestMetricIncrease(shares, acceleration);
        var metricCost = (INITIAL_METRIC_COST + increase * acceleration / 2) * increase;
        return grantValue + shares * increase / MAX_FORECAST + OWN_VALUE_PER_UNIT * increase - (1 + CAPITAL_COST) * metricCost -
            POSITION_COST_PER_SHARE * shares;
    }
    /* The position between two bounds at which a profit function changes sign, by bisection. */
    function crossing(profitAt, losingSide, payingSide) {
        var losing = losingSide;
        var paying = payingSide;
        for (var step = 0; step < 50; step += 1) {
            var middle = (losing + paying) / 2;
            if (profitAt(middle) < 0) { losing = middle; } else { paying = middle; }
        }
        return paying;
    }
    /* The range of positions at which neither strategy pays, or null when one always does. */
    function losingRange(acceleration, grantValue) {
        function bestProfit(shares) { return metricStrategyProfit(shares, acceleration, grantValue); }
        var firstLosing = null;
        for (var shares = SEARCH_STEP; shares <= SEARCH_LIMIT; shares += SEARCH_STEP) {
            var losing = bestProfit(shares) < 0;
            if (firstLosing === null && losing) { firstLosing = shares; }
            if (firstLosing !== null && !losing) {
                return {
                    start: grantValue === 0 ? 0 : crossing(bestProfit, firstLosing, firstLosing - SEARCH_STEP),
                    end: crossing(bestProfit, shares - SEARCH_STEP, shares)
                };
            }
        }
        return null;
    }
    function roundToThousand(shares) { return Math.round(shares / 1000) * 1000; }

    figure.title("The window closes as winning gets more valuable or the metric gets cheaper to raise");
    figure.lede("Raise the value the proposer assigns to winning, or lower the metric cost acceleration, and watch the two thresholds meet.");

    var grant = figure.slider({
        id: "grant", label: "value the proposer assigns to winning", min: 0, max: 100000, step: 5000, value: 35000,
        format: function (value) { return format.money(value); }
    });
    var costAcceleration = figure.slider({
        id: "acceleration", label: "metric cost acceleration", min: 0, max: 30, step: 1, value: 15,
        format: function (value) { return "+$" + value + " per unit"; }
    });

    figure.legend([
        { label: "market manipulation only", color: colors.cyan },
        { label: "market and metric manipulation", color: colors.amber, dash: true },
        { label: "better of the two", color: colors.green }
    ]);
    var plot = figure.plot({ width: 380, height: 270, margin: { top: 44, left: 54, right: 16 }, label: "Proposer's profit from manipulation against long shares bought" });
    var message = figure.message();
    var stats = figure.stats();

    figure.draw(function () {
        var grantValue = grant.value;
        var acceleration = costAcceleration.value;
        var marketOnlyLimit = grantValue / POSITION_COST_PER_SHARE;
        var range = losingRange(acceleration, grantValue);

        plot.clear();
        plot.domain([0, MAX_SHARES], [MIN_PROFIT, MAX_PROFIT]);
        var left = plot.margin.left;
        var right = plot.width - plot.margin.right;
        var top = plot.margin.top;
        var bottom = plot.height - plot.margin.bottom;
        function addClip(name, clipTop, clipBottom) {
            var clip = plot.el("clipPath", { id: "dv-" + figure.name + "-" + name });
            clip.appendChild(DistbitViz.svg("rect", { x: left, y: clipTop, width: right - left, height: clipBottom - clipTop }));
            return "url(#dv-" + figure.name + "-" + name + ")";
        }
        var wholeArea = addClip("area", top, bottom);
        var aboveZero = addClip("above", top, plot.py(0));
        var belowZero = addClip("below", plot.py(0), bottom);

        if (range) {
            plot.rect(Math.min(range.start, MAX_SHARES), MIN_PROFIT, Math.min(range.end, MAX_SHARES), MAX_PROFIT, { color: colors.cyan, opacity: 0.13 });
        }
        plot.axes({
            xTicks: [0, 250000, 500000, 750000, 1000000],
            xFormat: function (tick) { return tick === 0 ? "0" : (tick === 1000000 ? "1m" : tick / 1000 + "k"); },
            yTicks: [-100000, 0, 100000, 200000],
            yFormat: function (tick) { return tick === 0 ? "$0" : (tick < 0 ? "-$" : "$") + Math.abs(tick) / 1000 + "k"; },
            xLabel: "long shares the proposer buys", yLabel: "proposer's total profit from manipulation"
        });
        plot.hline(0, { color: colors.muted, dash: "1 0" });

        var sharePoints = DistbitViz.range(0, MAX_SHARES, 201).concat(range ? [range.start, range.end] : [])
            .filter(function (shares) { return shares <= MAX_SHARES; })
            .sort(function (first, second) { return first - second; });
        var marketLine = sharePoints.map(function (shares) { return [shares, marketOnlyProfit(shares, grantValue)]; });
        var metricLine = sharePoints.map(function (shares) { return [shares, metricStrategyProfit(shares, acceleration, grantValue)]; });
        var bestLine = sharePoints.map(function (shares, index) { return [shares, Math.max(marketLine[index][1], metricLine[index][1])]; });
        plot.line(bestLine, { color: colors.green, width: 4.5 }).setAttribute("clip-path", aboveZero);
        plot.line(bestLine, { color: colors.red, width: 4.5 }).setAttribute("clip-path", belowZero);
        plot.line(marketLine, { color: colors.cyan, width: 1.5 }).setAttribute("clip-path", wholeArea);
        plot.line(metricLine, { color: colors.amber, width: 1.5, dash: "5 4" }).setAttribute("clip-path", wholeArea);

        function drawThreshold(shares, text, color, labelOnLeft) {
            if (shares > MAX_SHARES) { return; }
            var x = plot.px(shares);
            plot.el("line", { x1: x, y1: top - 4, x2: x, y2: bottom, stroke: color, "stroke-width": 1.5, "stroke-dasharray": "5 4" });
            var onLeft = labelOnLeft;
            if (x - left < 44) { onLeft = false; }
            if (right - x < 44) { onLeft = true; }
            plot.text(onLeft ? x - 4 : x + 4, top - 8, text, { anchor: onLeft ? "end" : "start", color: color, size: 11.5 });
        }

        var text;
        var tiles;
        if (range) {
            var marketShown = roundToThousand(range.start);
            var metricShown = roundToThousand(range.end);
            drawThreshold(range.start, "market", colors.cyan, true);
            drawThreshold(range.end, "metric", colors.amber, false);
            var shadedRight = plot.px(Math.min(range.end, MAX_SHARES));
            if (shadedRight - plot.px(range.start) > 64) {
                plot.text((plot.px(range.start) + shadedRight) / 2, top + 14, "window", { anchor: "middle", color: colors.strong, size: 11.5 });
            }
            if (grantValue === 0) {
                text = "With nothing to gain from winning, the proposer has no reason to buy to sway the market. Raising the metric to make an inflated price correct pays only from " +
                    format.number(metricShown) + " long shares (the metric manipulation threshold).";
            } else {
                text = "Buying to win pays up to " + format.number(marketShown) + " long shares (the market manipulation threshold). Raising the metric to make the inflated price correct pays from " +
                    format.number(metricShown) + " (the metric manipulation threshold). Between them neither strategy pays, so the proposer stops buying and traders can short the inflated price: a counter-manipulation window of " +
                    format.number(metricShown - marketShown) + " shares.";
            }
            tiles = [
                { label: "market manipulation threshold", value: format.number(marketShown), tone: "accent" },
                { label: "metric manipulation threshold", value: format.number(metricShown), tone: "warn" },
                { label: "counter-manipulation window", value: format.number(metricShown - marketShown), tone: "good" }
            ];
        } else {
            var limitShown = roundToThousand(marketOnlyLimit);
            drawThreshold(marketOnlyLimit, "market", colors.cyan, true);
            text = "Buying to win without touching the metric pays up to " + format.number(limitShown) +
                " long shares, and by then raising the metric already pays. Manipulation is profitable at every position size, so there is no counter-manipulation window in which traders can short safely.";
            tiles = [
                { label: "market manipulation threshold", value: format.number(limitShown), tone: "accent" },
                { label: "metric manipulation threshold", value: "already passed", tone: "warn" },
                { label: "counter-manipulation window", value: "none", tone: "bad" }
            ];
        }
        message.set(text);
        stats.set(tiles);
    });

    figure.note("Uses the model linked in the post, with its other inputs unchanged: a forecast range of 0 to 200, a starting price of 0.5, a gap of 30 to the forecast that wins, 50% price impact, a first unit of metric costing $2,000, $700 of own value per unit of metric and a 15% capital cost. Both payoffs include the value of winning and the cost of the position. The metric payoff adds the gain on the long shares and the proposer's own value for the higher metric, minus the cost of raising it. The proposer raises the metric by the amount that pays best, up to the top of the forecast range. Thresholds are rounded to the nearest thousand shares.");
});
