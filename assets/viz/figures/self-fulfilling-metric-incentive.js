/* Post: addressing-the-self-fulfilling-futarchy-manipulation-attack. Idea: every long share earns from each unit of
   metric increase, so the proposer's return from raising the metric grows with their position while its cost does
   not; past some position the return, with the value of winning, covers both the cost of raising the metric and the cost of the position. */
DistbitViz.register("self-fulfilling-metric-incentive", function (figure) {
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
    var GRANT_VALUE = 35000;
    var MAX_METRIC_INCREASE = (1 - START_PRICE) * MAX_FORECAST;
    var PRICE_IMPACT_LOSS_PER_SHARE = FORECAST_GAP * PRICE_IMPACT / MAX_FORECAST;
    var CAPITAL_PER_SHARE = (START_PRICE * MAX_FORECAST + FORECAST_GAP * PRICE_IMPACT) / MAX_FORECAST;
    var POSITION_COST_PER_SHARE = PRICE_IMPACT_LOSS_PER_SHARE + CAPITAL_PER_SHARE * CAPITAL_COST;
    var MAX_DOLLARS = 600000;

    function returnFromIncrease(shares, increase) {
        return (shares / MAX_FORECAST + OWN_VALUE_PER_UNIT) * increase;
    }
    function costOfIncrease(increase, acceleration) {
        return (1 + CAPITAL_COST) * (INITIAL_METRIC_COST + increase * acceleration / 2) * increase;
    }
    /* The metric increase that maximises the proposer's profit, between zero and the top of the forecast range. */
    function bestMetricIncrease(shares, acceleration) {
        var gainPerUnit = shares / MAX_FORECAST + OWN_VALUE_PER_UNIT;
        var firstUnitCost = (1 + CAPITAL_COST) * INITIAL_METRIC_COST;
        if (gainPerUnit <= firstUnitCost) { return 0; }
        if (acceleration === 0) { return MAX_METRIC_INCREASE; }
        return Math.min(MAX_METRIC_INCREASE, (gainPerUnit - firstUnitCost) / ((1 + CAPITAL_COST) * acceleration));
    }
    function units(value) { return String(Number(value.toFixed(1))); }

    figure.title("A large long position pays for raising the metric");
    figure.lede("Set how many long shares the proposer holds and how fast the cost of raising the metric accelerates.");

    var position = figure.slider({
        id: "shares", label: "long shares the proposer holds", min: 0, max: 1000000, step: 25000, value: 800000,
        format: function (value) { return format.number(value); }
    });
    var costAcceleration = figure.slider({
        id: "acceleration", label: "metric cost acceleration", min: 0, max: 30, step: 1, value: 15,
        format: function (value) { return "+$" + value + " per unit"; }
    });

    figure.legend([
        { label: "return: gain on the long shares plus own value", color: colors.green },
        { label: "cost of raising the metric", color: colors.amber },
        { label: "plus the cost of the position, less the value of winning", color: colors.red, dash: true }
    ]);
    var plot = figure.plot({ width: 380, height: 250, margin: { left: 54 }, label: "Return and cost against the size of the metric increase" });
    var message = figure.message();
    var stats = figure.stats();

    figure.draw(function () {
        var shares = position.value;
        var acceleration = costAcceleration.value;
        var positionCost = POSITION_COST_PER_SHARE * shares;
        var increase = bestMetricIncrease(shares, acceleration);
        var returned = returnFromIncrease(shares, increase);
        var metricCost = costOfIncrease(increase, acceleration);
        var leftOver = returned - metricCost;
        var net = leftOver + GRANT_VALUE - positionCost;
        var costToCover = positionCost - GRANT_VALUE;
        var gainPerUnit = shares / MAX_FORECAST + OWN_VALUE_PER_UNIT;

        plot.clear();
        plot.domain([0, MAX_METRIC_INCREASE], [0, MAX_DOLLARS]);
        plot.axes({
            xTicks: [0, 25, 50, 75, 100],
            yTicks: [0, 200000, 400000, 600000],
            yFormat: function (tick) { return tick === 0 ? "$0" : "$" + tick / 1000 + "k"; },
            xLabel: "how far the proposer raises the metric (units)", yLabel: "dollars"
        });
        var increases = DistbitViz.range(0, MAX_METRIC_INCREASE, 81);
        plot.line(increases.map(function (value) { return [value, costOfIncrease(value, acceleration)]; }), { color: colors.amber, width: 2 });
        plot.line(increases.map(function (value) { return [value, Math.max(0, costOfIncrease(value, acceleration) + costToCover)]; }), { color: colors.red, width: 2, dash: "5 4" });
        plot.line([[0, 0], [MAX_METRIC_INCREASE, returnFromIncrease(shares, MAX_METRIC_INCREASE)]], { color: colors.green, width: 2.5 });
        plot.el("line", {
            x1: plot.px(increase), y1: plot.py(returned), x2: plot.px(increase), y2: plot.py(Math.max(0, metricCost + costToCover)),
            stroke: net >= 0 ? colors.strong : colors.muted, "stroke-width": 3
        });
        plot.dot(increase, Math.max(0, metricCost + costToCover), { color: colors.red, radius: 4 });
        plot.dot(increase, returned, { color: colors.green, radius: 5 });

        var worth = "With " + format.number(shares) + " long shares, each unit of metric is worth " + format.money(gainPerUnit) + " to the proposer: " +
            format.money(shares / MAX_FORECAST) + " on the shares and " + format.money(OWN_VALUE_PER_UNIT) + " of own value. ";
        var text;
        if (increase === 0) {
            text = worth + "The first unit costs " + format.money((1 + CAPITAL_COST) * INITIAL_METRIC_COST) + " with capital cost, so raising the metric does not pay at any size.";
        } else {
            text = worth + "The increase that pays best is " + units(increase) + " units, which returns " + format.money(returned) + " and costs " + format.money(metricCost) + ". ";
            if (net >= 0) {
                text += "The " + format.money(leftOver) + " left over and the " + format.money(GRANT_VALUE) + " value of winning cover the " + format.money(positionCost) +
                    " cost of building the position, so the proposer profits by making the inflated price correct and the traders who shorted it lose.";
            } else {
                text += "The " + format.money(leftOver) + " left over and the " + format.money(GRANT_VALUE) + " value of winning do not cover the " + format.money(positionCost) +
                    " cost of building the position, so the proposer loses " + format.money(-net) + " on this strategy.";
            }
        }
        message.set(text);
        stats.set([
            { label: "best metric increase", value: units(increase) + " units" },
            { label: "left over after raising it", value: format.money(leftOver), tone: "good" },
            { label: "cost of the position", value: format.money(positionCost), tone: "warn" },
            { label: "net", value: format.signedMoney(net), tone: net >= 0 ? "bad" : "muted" }
        ]);
    });

    figure.note("Uses the model linked in the post with its other inputs unchanged. The forecast range is 0 to 200, so each share pays 1/200 of each unit of metric. The first unit of metric costs $2,000, the proposer values each unit at $700, capital costs 15%, and building the position costs about $0.16 a share in price impact and capital. From a starting price of 0.5 the metric can rise by at most 100 units. Winning is worth $35,000 to the proposer, the model's default.");
});
