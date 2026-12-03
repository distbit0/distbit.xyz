/* Post: futarchy-is-not-secure-without-a-proposal-gatekeeper. Idea: defending the pass threshold costs the proposer
   only the gap between 1.02 and fair PASS-ASSET per unit bought, so the milder the harm, the more corrective sell
   flow it takes before defense costs more than the private benefit. */
DistbitViz.register("gatekeeper-bag-holder-flow", function (figure) {
    "use strict";
    var colors = DistbitViz.colors;
    /* The post's example: money in thousands of dollars, PASS-ASSET in millions, prices in cents. */
    var PRIVATE_BENEFIT = 1000;
    var DEFENDED_PRICE_CENTS = 102;
    var MIN_FAIR_CENTS = 90;
    var MAX_FAIR_CENTS = 100;
    var MAX_FLOW = 60;

    function trimmed(value, digits) { return String(Number(value.toFixed(digits))); }
    function dollars(valueInThousands) {
        var size = Math.abs(valueInThousands);
        var sign = valueInThousands < 0 ? "-" : "";
        return size >= 1000 ? sign + "$" + trimmed(size / 1000, 2) + "m" : sign + "$" + trimmed(size, 0) + "k";
    }
    function millions(value) { return trimmed(value, 1) + "m"; }
    function price(cents) { return (cents / 100).toFixed(2); }
    /* 1m PASS-ASSET bought one cent above fair value loses $10k. */
    function flowNeededToBlock(fairCents) { return PRIVATE_BENEFIT / ((DEFENDED_PRICE_CENTS - fairCents) * 10); }

    figure.title("The milder the harm, the more sell flow it takes to block the proposal");
    figure.lede("Set how harmful the proposal is, and how much PASS-ASSET traders sell into the proposer's buy wall.");

    var fairPass = figure.slider({
        id: "fair-pass", label: "fair PASS-ASSET (FAIL-ASSET is 1.00)", min: MIN_FAIR_CENTS, max: MAX_FAIR_CENTS, step: 1, value: 98, format: price
    });
    var sellFlow = figure.slider({
        id: "flow", label: "PASS-ASSET traders sell into the wall", min: 0, max: MAX_FLOW, step: 1, value: 10, format: millions
    });

    var plot = figure.plot({ width: 380, height: 260, label: "Sell flow needed to block the proposal against fair PASS-ASSET" });
    var message = figure.message();
    var stats = figure.stats();

    figure.draw(function () {
        var fairCents = fairPass.value;
        var flow = sellFlow.value;
        var lossPerUnitCents = DEFENDED_PRICE_CENTS - fairCents;
        var defenseCost = flow * lossPerUnitCents * 10;
        var flowNeeded = flowNeededToBlock(fairCents);
        var net = PRIVATE_BENEFIT - defenseCost;

        plot.clear();
        plot.domain([MIN_FAIR_CENTS, MAX_FAIR_CENTS], [0, MAX_FLOW]);
        plot.axes({
            xTicks: [90, 92, 94, 96, 98, 100], xFormat: price,
            yTicks: [0, 10, 20, 30, 40, 50, 60], yFormat: function (tick) { return tick === 0 ? "0" : tick + "m"; },
            xLabel: "fair PASS-ASSET (lower means a more harmful proposal)", yLabel: "PASS-ASSET sold into the wall"
        });

        var curve = DistbitViz.range(MIN_FAIR_CENTS, MAX_FAIR_CENTS, 81).map(function (cents) {
            return [cents, flowNeededToBlock(cents)];
        });
        plot.area(curve, 0, { color: colors.red, opacity: 0.14 });
        plot.line(curve, { color: colors.red, width: 2.5 });
        plot.label(MIN_FAIR_CENTS, 3.2, "defense costs less than the $1m benefit", { dx: 6, color: colors.red, size: 11.5 });
        plot.label(MIN_FAIR_CENTS, 54, "defense costs more than the benefit", { dx: 6, color: colors.green, size: 11.5 });

        plot.el("line", {
            x1: plot.px(fairCents), y1: plot.py(flow), x2: plot.px(fairCents), y2: plot.py(flowNeeded),
            stroke: colors.muted, "stroke-width": 1, "stroke-dasharray": "3 3"
        });
        plot.dot(fairCents, flowNeeded, { color: colors.strong, radius: 4.5, hollow: true });
        var labelOnLeft = fairCents > 95;
        plot.label(fairCents, flowNeeded, millions(flowNeeded) + " to block", {
            dx: labelOnLeft ? -8 : 8, dy: -6, anchor: labelOnLeft ? "end" : "start", color: colors.strong, size: 11.5
        });
        plot.dot(fairCents, flow, { color: flow < flowNeeded ? colors.red : colors.green, radius: 5 });

        var opening = "At a fair PASS-ASSET of " + price(fairCents) + " the proposer loses $" + (lossPerUnitCents / 100).toFixed(2) +
            " on each PASS-ASSET bought at 1.02. ";
        var text;
        if (flow === 0) {
            text = opening + "Nobody sells into the wall, so the defense costs nothing and the proposer keeps the whole " + dollars(PRIVATE_BENEFIT) +
                ". Blocking the proposal would take " + millions(flowNeeded) + " of sell flow.";
        } else if (defenseCost < PRIVATE_BENEFIT) {
            text = opening + "Traders sell " + millions(flow) + ", so the defense costs " + dollars(defenseCost) + ", less than the " + dollars(PRIVATE_BENEFIT) +
                " private benefit. The proposal passes and the proposer nets " + dollars(net) + ". Blocking it would take " + millions(flowNeeded) + " of sell flow.";
        } else if (defenseCost === PRIVATE_BENEFIT) {
            text = opening + "Traders sell " + millions(flow) + ", so the defense costs " + dollars(defenseCost) +
                ", the whole private benefit. This is the least sell flow that makes defending the price pointless.";
        } else {
            text = opening + "Traders sell " + millions(flow) + ", so the defense would cost " + dollars(defenseCost) + ", more than the " + dollars(PRIVATE_BENEFIT) +
                " private benefit. Defending the price no longer pays, so the proposal fails.";
        }
        message.set(text);
        stats.set([
            { label: "loss per PASS-ASSET bought", value: "$" + (lossPerUnitCents / 100).toFixed(2) },
            { label: "defense cost", value: dollars(defenseCost), tone: "warn" },
            { label: "sell flow needed to block", value: millions(flowNeeded), tone: "accent" },
            { label: "defending nets", value: (net > 0 ? "+" : "") + dollars(net), tone: net > 0 ? "bad" : "good" }
        ]);
    });

    figure.note("From the post's example: a $1m private benefit, a 2% hurdle and FAIL-ASSET at 1.00, so the proposer has to hold PASS-ASSET at 1.02. The benefit stays at $1m while the harm changes. The figure does not model how much sell flow appears; the post argues that mild harm also draws less of it.");
});
