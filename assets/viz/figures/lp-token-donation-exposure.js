/* Post: lp-token-price-manipulation-attacks. Idea: a donation raises every LP token's price by the donation divided
   by the marketcap, so it returns more than it costs only to an attacker whose deposits exceed the marketcap, which
   is possible only where deposited collateral can be borrowed and deposited again. */
DistbitViz.register("lp-token-donation-exposure", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var MARKETCAP = 1000000;
    var DONATION = 500000;
    var MAXIMUM_MULTIPLE = 4;

    figure.title("A donation pays only when exposure exceeds the LP token's marketcap");
    figure.lede("The LP token's marketcap is $1,000,000 and the attacker donates $500,000 to the LP contract. Set how much the attacker has deposited as collateral, counting tokens borrowed and deposited again.");

    var exposure = figure.slider({
        id: "exposure", label: "attacker's deposits / LP token marketcap", min: 0.25, max: MAXIMUM_MULTIPLE, step: 0.25, value: 3,
        format: function (value) { return value + "×"; }
    });
    var lendsCollateral = figure.toggle({ id: "lends", label: "platform lends out deposited collateral", value: true });

    figure.legend([
        { label: "rise in value of the attacker's deposits", color: colors.green },
        { label: "cost of the donation", color: colors.muted, dash: true }
    ]);
    var plot = figure.plot({ width: 380, height: 240, label: "Rise in the value of the attacker's deposits against the cost of the donation, by size of deposits" });
    var message = figure.message();
    var stats = figure.stats();

    figure.draw(function () {
        var chosenMultiple = exposure.value;
        var capped = !lendsCollateral.value && chosenMultiple > 1;
        var multiple = capped ? 1 : chosenMultiple;
        var priceRise = DONATION / MARKETCAP;
        var depositGain = multiple * MARKETCAP * priceRise;
        var netGain = depositGain - DONATION;

        plot.clear();
        plot.domain([0, MAXIMUM_MULTIPLE], [0, MAXIMUM_MULTIPLE * DONATION]);
        plot.axes({
            xTicks: [0, 1, 2, 3, 4], xFormat: function (tick) { return tick + "×"; },
            yTicks: [0, 500000, 1000000, 1500000, 2000000],
            yFormat: function (tick) { return tick === 0 ? "$0" : "$" + (tick / 1000000).toFixed(1) + "m"; },
            xLabel: "attacker's deposits as a multiple of the marketcap", yLabel: "dollars"
        });
        plot.vline(1, { color: colors.muted });
        plot.text(plot.px(1) + 5, plot.margin.top + 10, "deposits = marketcap", { color: colors.muted, size: 11 });
        plot.line([[0, DONATION], [MAXIMUM_MULTIPLE, DONATION]], { color: colors.muted, dash: "4 4", width: 1.5 });
        plot.line([[0, 0], [MAXIMUM_MULTIPLE, MAXIMUM_MULTIPLE * DONATION]], { color: colors.green, width: 2.5 });
        if (!lendsCollateral.value) {
            plot.rect(1, 0, MAXIMUM_MULTIPLE, MAXIMUM_MULTIPLE * DONATION, { color: "#000", opacity: 0.72 });
            plot.textBlock((plot.px(1) + plot.px(MAXIMUM_MULTIPLE)) / 2, plot.py(1250000), "not reachable: deposits cannot exceed the LP token's supply", { width: 190, color: colors.muted, size: 11.5 });
        }
        if (netGain !== 0) {
            plot.el("line", {
                x1: plot.px(multiple), y1: plot.py(DONATION), x2: plot.px(multiple), y2: plot.py(depositGain),
                stroke: netGain > 0 ? colors.red : colors.amber, "stroke-width": 3
            });
        }
        plot.dot(multiple, DONATION, { color: colors.muted, radius: 3.5 });
        plot.dot(multiple, depositGain, { color: colors.green, radius: 4.5 });

        var opening = "The donation raises the price of every LP token by " + format.percent(priceRise) + ". ";
        var text;
        if (capped) {
            text = "This platform does not lend out deposited collateral, so the attacker cannot borrow LP tokens and deposit them again, and deposits cannot exceed the LP token's supply. Even holding every LP token, the attacker's deposits rise by " +
                format.money(depositGain) + ", only what the donation cost. The attack is not possible here.";
        } else if (netGain > 0) {
            text = opening + "The attacker's deposits are " + multiple + " times the marketcap, so their value rises by " + format.money(depositGain) + ", which is " + format.money(netGain) +
                " more than the donation (the red gap). The attacker takes that out by borrowing other assets against the deposits. The LP tokens borrowed to build the deposits are never repaid, so the platform holds the bad debt.";
        } else if (netGain === 0) {
            text = opening + "The attacker's deposits equal the marketcap, so their value rises by exactly the " + format.money(DONATION) + " donated. The donation gains nothing.";
        } else {
            text = opening + "The attacker's deposits are " + multiple + " times the marketcap, so their value rises by " + format.money(depositGain) + " and the other " + format.money(-netGain) +
                " of the donation goes to the other holders of the LP token. Donating loses money.";
        }
        message.set(text);
        stats.set([
            { label: "LP token price", value: "+" + format.percent(priceRise) },
            { label: "rise in value of deposits", value: format.signedMoney(depositGain), tone: "good" },
            { label: "net of the donation", value: netGain === 0 ? "$0" : format.signedMoney(netGain), tone: netGain > 0 ? "bad" : (netGain < 0 ? "warn" : "muted") }
        ]);
    });

    figure.note("A model, not data. The donation is spread over all LP tokens, so each token's price rises by donation / marketcap. Deposits count the same tokens each time they are deposited. Left out: the collateral factor, which limits how much of the rise can be borrowed out, and the cost of building the deposits.");
});
