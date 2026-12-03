/* Post: some-auction-dichotomies. Idea: with the same three bidders, reservePrice decides whether the work is sure
   to be done and workDivisible decides whether cheap fractions of the task can compete with the bidder whose cost
   for the entire task is lowest; bidders' profit comes only from the differences between their costs. */
DistbitViz.register("auction-dichotomies", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var TASK_UNITS = 10;
    var COMMON_COST = 10;
    var RESERVE_PER_UNIT = 8;
    var MAX_COST = 35;
    /* Each bidder's marginal cost for its first unit, and how fast it rises per further unit, at full cost difference. */
    var BIDDERS = [
        { name: "A", firstUnit: 10, rise: 0, color: colors.cyan },
        { name: "B", firstUnit: 3, rise: 2, color: colors.amber },
        { name: "C", firstUnit: 6, rise: 3, color: colors.pink }
    ];
    var EXAMPLES = {
        "true-true": "extraction of gold in ocean, Euler liquidations",
        "true-false": "fixed-discount full liquidation auctions",
        "false-true": "PoW, PoS, treasury auctions, Dai CDP liquidation auctions",
        "false-false": "Proof of VDF"
    };

    figure.title("Two properties decide whether the work is done and who does it");
    figure.lede("Three bidders can each do units of a 10-unit task at the marginal costs drawn below. Switch the two properties and see which units are done.");

    var reserveChoice = figure.choice({
        id: "reserve", label: "reservePrice", value: "false",
        options: [{ value: "false", label: "false" }, { value: "true", label: "true ($8 per unit)" }]
    });
    var divisibleChoice = figure.choice({
        id: "divisible", label: "workDivisible", value: "true",
        options: [{ value: "true", label: "true" }, { value: "false", label: "false" }]
    });
    var costDifference = figure.slider({
        id: "difference", label: "difference between bidders' costs", min: 0, max: 100, step: 25, value: 100,
        format: function (value) { return value === 0 ? "none" : value + "%"; }
    });

    figure.legend([
        { label: "reward per unit of work done", color: colors.green },
        { label: "reserve price", color: colors.red, dash: true }
    ]);
    var plot = figure.plot({ width: 380, height: 236, margin: { top: 34, right: 10, bottom: 40, left: 36 }, label: "Each bidder's marginal cost per unit, and the units each one does" });
    var message = figure.message();
    var stats = figure.stats();

    function plural(count, word) { return count + " " + word + (count === 1 ? "" : "s"); }

    figure.draw(function () {
        var hasReserve = reserveChoice.value === "true";
        var divisible = divisibleChoice.value === "true";
        var difference = costDifference.value / 100;

        /* Marginal cost of every unit each bidder could do. */
        var units = [];
        BIDDERS.forEach(function (bidder, bidderIndex) {
            bidder.total = 0;
            bidder.done = 0;
            for (var unit = 0; unit < TASK_UNITS; unit += 1) {
                var cost = COMMON_COST + difference * (bidder.firstUnit + bidder.rise * unit - COMMON_COST);
                bidder.total += cost;
                units.push({ bidderIndex: bidderIndex, unit: unit, cost: cost, done: false });
            }
        });

        var rewardPerUnit = 0;
        var noBidReason = "";
        if (divisible) {
            /* Units go to the lowest marginal costs. Each is paid the cost of the cheapest unit left out, capped by the reserve. */
            var ranked = units.slice().sort(function (first, second) {
                return first.cost - second.cost || first.bidderIndex - second.bidderIndex || first.unit - second.unit;
            });
            var clearingPrice = ranked[TASK_UNITS].cost;
            rewardPerUnit = hasReserve ? Math.min(clearingPrice, RESERVE_PER_UNIT) : clearingPrice;
            ranked.slice(0, TASK_UNITS).forEach(function (candidate) {
                candidate.done = candidate.cost <= rewardPerUnit + 1e-9;
            });
        } else {
            /* The lowest cost for the entire task wins it and is paid the runner-up's cost, capped by the reserve. */
            var order = BIDDERS.map(function (bidder, bidderIndex) { return bidderIndex; }).sort(function (first, second) {
                return BIDDERS[first].total - BIDDERS[second].total || first - second;
            });
            var winner = order[0];
            var rewardForTask = BIDDERS[order[1]].total;
            if (hasReserve) { rewardForTask = Math.min(rewardForTask, RESERVE_PER_UNIT * TASK_UNITS); }
            if (BIDDERS[winner].total <= rewardForTask + 1e-9) {
                rewardPerUnit = rewardForTask / TASK_UNITS;
                units.forEach(function (candidate) { candidate.done = candidate.bidderIndex === winner; });
            }
        }
        var unitsDone = 0;
        var costOfWork = 0;
        units.forEach(function (candidate) {
            if (candidate.done) {
                unitsDone += 1;
                costOfWork += candidate.cost;
                BIDDERS[candidate.bidderIndex].done += 1;
            }
        });
        var rewardPaid = unitsDone * rewardPerUnit;
        var profit = rewardPaid - costOfWork;

        /* Cost of the same task when units go to the lowest marginal costs, for comparison. */
        var cheapestCost = units.map(function (candidate) { return candidate.cost; })
            .sort(function (first, second) { return first - second; }).slice(0, TASK_UNITS)
            .reduce(function (sum, cost) { return sum + cost; }, 0);
        var unitsUnderReserve = units.filter(function (candidate) { return candidate.cost <= RESERVE_PER_UNIT + 1e-9; }).length;

        plot.clear();
        var plotLeft = plot.margin.left;
        var plotRight = plot.width - plot.margin.right;
        var panelGap = 12;
        var panelWidth = (plotRight - plotLeft - panelGap * (BIDDERS.length - 1)) / BIDDERS.length;
        var barStep = panelWidth / TASK_UNITS;
        plot.domain([0, 1], [0, MAX_COST]);
        [0, 10, 20, 30].forEach(function (tick) {
            plot.el("line", { x1: plotLeft, y1: plot.py(tick), x2: plotRight, y2: plot.py(tick), stroke: tick === 0 ? colors.line : colors.grid, "stroke-width": 1 });
            plot.text(plotLeft - 6, plot.py(tick) + 4, "$" + tick, { anchor: "end", color: colors.muted, size: 11, mono: true });
        });
        plot.text(4, 12, "marginal cost per unit (filled: unit is done)", { color: colors.muted, size: 11.5 });
        BIDDERS.forEach(function (bidder, bidderIndex) {
            var panelLeft = plotLeft + bidderIndex * (panelWidth + panelGap);
            plot.text(panelLeft + panelWidth / 2, plot.margin.top - 6, "bidder " + bidder.name, { anchor: "middle", color: bidder.color, size: 12, weight: 600 });
            plot.text(panelLeft + panelWidth / 2, plot.height - 24, "units 1 to " + TASK_UNITS, { anchor: "middle", color: colors.muted, size: 11 });
            plot.text(panelLeft + panelWidth / 2, plot.height - 8, "entire task " + format.money(bidder.total), { anchor: "middle", color: colors.ink, size: 11.5 });
            units.filter(function (candidate) { return candidate.bidderIndex === bidderIndex; }).forEach(function (candidate) {
                var top = plot.py(candidate.cost);
                plot.el("rect", {
                    x: panelLeft + candidate.unit * barStep + 1.2, y: top, width: barStep - 2.4, height: Math.max(1, plot.py(0) - top),
                    fill: candidate.done ? bidder.color : "none", stroke: bidder.color, "stroke-width": 1, opacity: candidate.done ? 1 : 0.55
                });
            });
        });
        if (hasReserve) {
            plot.el("line", { x1: plotLeft, y1: plot.py(RESERVE_PER_UNIT), x2: plotRight, y2: plot.py(RESERVE_PER_UNIT), stroke: colors.red, "stroke-width": 1.4, "stroke-dasharray": "5 4" });
        }
        if (unitsDone > 0) {
            plot.el("line", { x1: plotLeft, y1: plot.py(rewardPerUnit), x2: plotRight, y2: plot.py(rewardPerUnit), stroke: colors.green, "stroke-width": 1.6 });
        }

        var shares = BIDDERS.filter(function (bidder) { return bidder.done > 0; })
            .map(function (bidder) { return bidder.name + " does " + bidder.done; }).join(", ");
        var text;
        if (divisible && unitsDone === TASK_UNITS) {
            text = "The task is divided among the lowest marginal costs: " + shares + ". Each unit is paid " + format.money(rewardPerUnit, rewardPerUnit % 1 === 0 ? 0 : 2) +
                ", the cost of the cheapest unit left out, so the reward is " + format.money(rewardPaid) + " for work that costs " + format.money(costOfWork, costOfWork % 1 === 0 ? 0 : 2) + ". ";
        } else if (divisible && unitsDone > 0) {
            text = "The reward cannot exceed $" + RESERVE_PER_UNIT + " per unit, so only the " + plural(unitsDone, "unit") + " that cost no more than that " +
                (unitsDone === 1 ? "is" : "are") + " done (" + shares + "). The other " + (TASK_UNITS - unitsDone) + " receive no bids. ";
        } else if (divisible) {
            text = "No unit can be done for the $" + RESERVE_PER_UNIT + " reserve price, so the auction receives no bids. ";
        } else if (unitsDone > 0) {
            var winnerName = BIDDERS.filter(function (bidder) { return bidder.done > 0; })[0].name;
            text = "The entire task goes to " + winnerName + ", whose cost for it is lowest. The other bidders' cheaper units (hollow bars below the line) cannot compete, because a bid has to cover the entire task. " +
                winnerName + " only has to beat the next-lowest cost for the entire task, so the reward is " + format.money(rewardPaid, rewardPaid % 1 === 0 ? 0 : 2) + ". " +
                (costOfWork - cheapestCost > 1e-9 ? "The work costs " + format.money(costOfWork) + ", " + format.money(costOfWork - cheapestCost, (costOfWork - cheapestCost) % 1 === 0 ? 0 : 2) + " more than if it were divided. " : "");
        } else {
            text = "No bidder can do the entire task for $" + RESERVE_PER_UNIT * TASK_UNITS + " (" + TASK_UNITS + " units at the reserve price), so the auction receives no bids and no work is done" +
                (unitsUnderReserve > 0 ? ", although " + plural(unitsUnderReserve, "unit") + " could be done for no more than the reserve price. " : ". ");
        }
        if (unitsDone > 0) {
            text += difference === 0 ? "All bidders have the same costs, so they make no profit and total bidder cost equals total reward. " :
                "Bidders' profit is " + format.money(profit, profit % 1 === 0 ? 0 : 2) + ", which exists only because their costs differ. ";
        }
        text += "The post's examples of this type: " + EXAMPLES[reserveChoice.value + "-" + divisibleChoice.value] + ".";
        message.set(text);
        stats.set([
            { label: "work done", value: unitsDone + " of " + TASK_UNITS + " units", tone: unitsDone === TASK_UNITS ? "good" : "warn" },
            { label: "bidders' total cost", value: format.money(costOfWork, costOfWork % 1 === 0 ? 0 : 2) },
            { label: "total reward", value: format.money(rewardPaid, rewardPaid % 1 === 0 ? 0 : 2), tone: "accent" },
            { label: "bidders' profit", value: format.money(profit, profit % 1 === 0 ? 0 : 2) }
        ]);
    });

    figure.note("Illustrative model with made-up costs. Divisible work: units go to the lowest marginal costs and each is paid the cost of the cheapest unit left out, or the reserve price if that is lower. Indivisible work: the bidder with the lowest cost for the entire task wins it and is paid the runner-up's cost for the entire task, if the reserve price allows that much.");
});
