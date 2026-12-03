/* Post: futarchy-is-not-secure-without-a-proposal-gatekeeper. Idea: a proposer who defends the PASS/FAIL spread pays
   the lower of manipulation cost and delivery cost, so the work is done only when sell flow makes manipulation dearer. */
DistbitViz.register("gatekeeper-delivery-backstop", function (figure) {
    "use strict";
    var colors = DistbitViz.colors;
    /* The post's example, in thousands of dollars and millions of PASS-ASSET. */
    var PAYOUT = 300;
    var LOSS_PER_MILLION_BOUGHT = 30; /* 1m PASS-ASSET bought at 1.02 and worth 0.99 loses $30k */
    var MAX_FLOW = 12;

    function thousands(value) { return "$" + value + "k"; }
    function millions(value) { return value + "m"; }

    figure.title("The proposer pays the lower of manipulation cost and delivery cost");
    figure.lede("Set how much PASS-ASSET bearish traders sell into the buy wall, and what the work would cost the proposer.");

    var sellFlow = figure.slider({
        id: "flow", label: "PASS-ASSET sold into the buy wall", min: 0, max: MAX_FLOW, step: 0.5, value: 4, format: millions
    });
    var delivery = figure.slider({
        id: "delivery", label: "delivery cost", min: 60, max: 300, step: 10, value: 180, format: thousands
    });

    figure.legend([
        { label: "manipulation cost (skip the work)", color: colors.red, dash: true },
        { label: "delivery cost (do the work)", color: colors.cyan, dash: true },
        { label: "what the proposer pays", color: colors.green }
    ]);
    var plot = figure.plot({ width: 380, height: 250, margin: { top: 30 }, label: "Manipulation cost and delivery cost against PASS-ASSET sold into the buy wall" });
    var message = figure.message();
    var stats = figure.stats();

    figure.draw(function () {
        var flow = sellFlow.value;
        var deliveryCost = delivery.value;
        var manipulationCost = flow * LOSS_PER_MILLION_BOUGHT;
        var paid = Math.min(manipulationCost, deliveryCost);
        var kept = PAYOUT - paid;
        var honestKept = PAYOUT - deliveryCost;
        var crossoverFlow = deliveryCost / LOSS_PER_MILLION_BOUGHT;
        var maximumCost = MAX_FLOW * LOSS_PER_MILLION_BOUGHT;

        plot.clear();
        plot.domain([0, MAX_FLOW], [0, maximumCost]);
        plot.axes({
            xTicks: [0, 2, 4, 6, 8, 10, 12], xFormat: function (tick) { return tick === 0 ? "0" : millions(tick); },
            yTicks: [0, 100, 200, 300], yFormat: function (tick) { return tick === 0 ? "$0" : thousands(tick); },
            xLabel: "PASS-ASSET sold into the buy wall", yLabel: "cost to the proposer"
        });

        var top = plot.margin.top;
        var crossoverX = plot.px(Math.min(crossoverFlow, MAX_FLOW));
        if (crossoverFlow < MAX_FLOW) {
            plot.vline(crossoverFlow, { color: colors.faint });
        }
        if (crossoverX - plot.px(0) >= 84) {
            plot.text((plot.px(0) + crossoverX) / 2, top - 6, "skips the work", { anchor: "middle", color: colors.red, size: 11.5 });
        }
        if (plot.px(MAX_FLOW) - crossoverX >= 60) {
            plot.text((crossoverX + plot.px(MAX_FLOW)) / 2, top - 6, "delivers", { anchor: "middle", color: colors.cyan, size: 11.5 });
        }

        plot.line([[0, 0], [MAX_FLOW, maximumCost]], { color: colors.red, dash: "5 4", width: 1.5 });
        plot.line([[0, deliveryCost], [MAX_FLOW, deliveryCost]], { color: colors.cyan, dash: "5 4", width: 1.5 });
        var paidPath = crossoverFlow < MAX_FLOW ?
            [[0, 0], [crossoverFlow, deliveryCost], [MAX_FLOW, deliveryCost]] :
            [[0, 0], [MAX_FLOW, maximumCost]];
        plot.line(paidPath, { color: colors.green, width: 3 });
        plot.dot(flow, paid, { color: colors.strong, radius: 5 });

        var text;
        if (flow === 0) {
            text = "Nobody sells into the wall, so holding PASS-ASSET at 1.02 costs nothing. The proposer skips the work and keeps the whole " +
                thousands(PAYOUT) + " payout.";
        } else if (manipulationCost < deliveryCost) {
            text = "Bearish traders sell " + millions(flow) + " PASS-ASSET into the wall. Absorbing it costs " + millions(flow) + " × $0.03 = " +
                thousands(manipulationCost) + ", less than the " + thousands(deliveryCost) + " delivery cost. The proposer skips the work, collects the " +
                thousands(PAYOUT) + " payout and keeps " + thousands(kept) + ". Doing the work would have left " + thousands(honestKept) + ".";
        } else if (manipulationCost === deliveryCost) {
            text = "At " + millions(flow) + " of sell flow, absorbing it without delivering costs " + thousands(manipulationCost) +
                ", the same as delivery. The proposer is indifferent between skipping the work and doing it.";
        } else {
            text = "Bearish traders sell " + millions(flow) + " PASS-ASSET into the wall. Absorbing it without delivering would cost " + millions(flow) +
                " × $0.03 = " + thousands(manipulationCost) + ", more than the " + thousands(deliveryCost) +
                " delivery cost, so the proposer delivers. Delivery makes the 1.02 price justified, so the purchases are no longer a loss. The proposer keeps " +
                thousands(kept) + ", the same as on the honest path.";
        }
        message.set(text);

        var worksDone = manipulationCost > deliveryCost ? "yes" : (manipulationCost === deliveryCost ? "either" : "no");
        stats.set([
            { label: "manipulation cost", value: thousands(manipulationCost), tone: "bad" },
            { label: "delivery cost", value: thousands(deliveryCost), tone: "accent" },
            { label: "proposer pays", value: thousands(paid), tone: "good" },
            { label: "work done", value: worksDone, tone: worksDone === "no" ? "bad" : "muted" }
        ]);
    });

    figure.note("From the post's example: a $300k payout, with PASS-ASSET defended at 1.02 and worth 0.99 without delivery, so each PASS-ASSET bought loses $0.03 unless the work is done. The proposer is assumed to have the capital to absorb the flow. Capital costs and the submission cost are left out.");
});
