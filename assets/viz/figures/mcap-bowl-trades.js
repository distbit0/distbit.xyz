/* Post: meaning-of-market-capitalisation. Idea: in the bowl parable the valuation by last trade doubles every day
   while no money enters, ownership returns to an even split and no bid is left at the last price. */
DistbitViz.register("mcap-bowl-trades", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var PRICE_PAID = 75;
    var LAST_DAY = 30;

    /* On each day the share traded is 3 / 2^(day + 1): 3/4, then 3/8, then 3/16. */
    function shareDenominator(day) { return Math.pow(2, day + 1); }
    function valuationByLastTrade(day) { return PRICE_PAID * shareDenominator(day) / 3; }
    /* Hassan buys on odd days and sells on even days, so his share swings around one half. */
    function hassanShare(day) { return 0.5 + (day % 2 === 1 ? 1 : -1) / shareDenominator(day); }
    function logScale(value) { return Math.log(value) / Math.LN10; }

    figure.title("The bowl's valuation doubles every day with no bid at the last price");
    figure.lede("Day 30 is where the parable ends. Drag the day back to follow the trades from the start.");

    var daySlider = figure.slider({
        id: "day", label: "day", min: 1, max: LAST_DAY, step: 1, value: LAST_DAY,
        format: function (value) { return "day " + value; }
    });

    var plot = figure.plot({ width: 380, height: 240, margin: { top: 30, right: 14, bottom: 38, left: 46 }, label: "Valuation of the bowl by last trade on each day" });
    var ownership = figure.plot({ width: 380, height: 58, label: "Ownership of the bowl" });
    var message = figure.message();
    var stats = figure.stats();

    figure.draw(function () {
        var day = daySlider.value;
        var valuation = valuationByLastTrade(day);
        var hassanOwns = hassanShare(day);
        var hassanBuys = day % 2 === 1;
        var buyer = hassanBuys ? "Hassan" : "Ali";
        var seller = hassanBuys ? "Ali" : "Hassan";
        var shareText = "3/" + format.number(shareDenominator(day));
        /* Round Hassan's share and give Ali the rest, so the two always add up to 100%. */
        var hassanPercent = Math.round(hassanOwns * 10000) / 100;
        var hassanText = format.number(hassanPercent, 2) + "%";
        var aliText = format.number(100 - hassanPercent, 2) + "%";

        plot.clear();
        plot.domain([0, LAST_DAY + 1], [1.5, 11.3]);
        plot.axes({
            xTicks: [1, 5, 10, 15, 20, 25, 30],
            yTicks: [2, 4, 6, 8, 10],
            yFormat: function (tick) { return { 2: "100", 4: "10k", 6: "1M", 8: "100M", 10: "10B" }[tick]; },
            xLabel: "day",
            yLabel: "valuation by last trade, Rials (log scale)"
        });
        for (var plottedDay = 1; plottedDay <= LAST_DAY; plottedDay += 1) {
            var reached = plottedDay <= day;
            plot.dot(plottedDay, logScale(valuationByLastTrade(plottedDay)), { color: reached ? colors.green : colors.faint, radius: reached ? 3 : 2 });
        }
        plot.dot(day, logScale(valuation), { color: colors.strong, radius: 5, hollow: true });
        var labelOnLeft = day > 15;
        plot.label(day, logScale(valuation), format.number(valuation) + " Rials", {
            anchor: labelOnLeft ? "end" : "start", dx: labelOnLeft ? -10 : 10, dy: labelOnLeft ? -7 : 15, color: colors.strong, size: 12, mono: true
        });

        ownership.clear();
        var barLeft = 46;
        var barWidth = 320;
        var split = barLeft + barWidth * hassanOwns;
        ownership.text(barLeft, 14, "Hassan owns " + hassanText, { color: colors.green, size: 12 });
        ownership.text(barLeft + barWidth, 14, "Ali owns " + aliText, { anchor: "end", color: colors.cyan, size: 12 });
        ownership.el("rect", { x: barLeft, y: 22, width: split - barLeft, height: 16, fill: colors.green });
        ownership.el("rect", { x: split, y: 22, width: barLeft + barWidth - split, height: 16, fill: colors.cyan });
        ownership.el("line", { x1: barLeft + barWidth / 2, y1: 19, x2: barLeft + barWidth / 2, y2: 41, stroke: colors.strong, "stroke-width": 1.5, "stroke-dasharray": "3 3" });
        ownership.text(barLeft + barWidth / 2, 54, "half", { anchor: "middle", color: colors.muted, size: 11 });

        var accounts = hassanBuys
            ? "Hassan's bank account is down 75 Rials and Ali's is up 75."
            : "Both bank accounts are where they started.";
        message.set(
            "Day " + day + ": " + buyer + " buys a " + shareText + " share from " + seller + " for 75 Rials. At that price the whole bowl comes to " +
            format.number(valuation) + " Rials. Hassan now owns " + hassanText + " and Ali " + aliText + ". " + accounts +
            " There is no liquidity at this price: no bid that either dealer could sell his share into."
        );
        stats.set([
            { label: "Hassan's bank account vs start", value: (hassanBuys ? "-75" : "0") + " Rials" },
            { label: "Ali's bank account vs start", value: (hassanBuys ? "+75" : "0") + " Rials" },
            { label: "bids at the last price", value: "none", tone: "bad" }
        ]);
    });

    figure.note("The trades are those of the quoted parable: 75 Rials every day for half the share traded the day before. Valuation by last trade is the price paid divided by the share traded, the way market capitalisation multiplies the last price by the number of shares.");
});
