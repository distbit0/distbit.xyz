/* Post: meaning-of-market-capitalisation. Idea: continuing to hold a share proves the holder values it at the bid or
   more only when there are bids to sell into; with no bid, holding is consistent with any valuation. */
DistbitViz.register("mcap-holding-proves", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var LAST_PRICE = 100;
    var HIGHEST_VALUE = 200;

    figure.title("Holding a share proves its value to the holder only if they could have sold");
    figure.lede("Both assets last traded at $100. Set what a share is worth to its holder and see what the holder does in each case.");

    var holderValue = figure.slider({
        id: "holder-value", label: "what a share is worth to its holder", min: 0, max: HIGHEST_VALUE, step: 5, value: 40,
        format: function (value) { return format.money(value); }
    });

    var plot = figure.plot({ width: 380, height: 220, margin: { top: 0, right: 16, bottom: 0, left: 16 }, label: "What the holder does with and without bids at the last price" });
    var message = figure.message();
    var stats = figure.stats();

    figure.draw(function () {
        var value = holderValue.value;
        var sellsIntoBids = value < LAST_PRICE;

        plot.clear();
        plot.domain([0, HIGHEST_VALUE], [0, 1]);
        var left = plot.px(0);
        var middle = plot.px(LAST_PRICE);
        var right = plot.px(HIGHEST_VALUE);
        var marker = plot.px(value);

        function row(top, heading, outcome, outcomeColor) {
            plot.text(left, top, heading, { color: colors.ink, size: 12, weight: 600 });
            /* A pointer under the bar marks the holder, so it never strikes through the bar labels. */
            plot.el("polygon", { points: marker + "," + (top + 33) + " " + (marker - 6) + "," + (top + 43) + " " + (marker + 6) + "," + (top + 43), fill: colors.strong });
            plot.text(left, top + 58, outcome, { color: outcomeColor, size: 12 });
        }

        plot.el("rect", { x: left, y: 22, width: middle - left, height: 22, fill: colors.red, opacity: 0.3 });
        plot.el("rect", { x: middle, y: 22, width: right - middle, height: 22, fill: colors.green, opacity: 0.3 });
        plot.text((left + middle) / 2, 37, "sells into the bids", { anchor: "middle", color: colors.ink, size: 11.5 });
        plot.text((middle + right) / 2, 37, "keeps the share", { anchor: "middle", color: colors.ink, size: 11.5 });
        row(12, "Bids at the last price (Google, GM)",
            sellsIntoBids ? "Holder sells at $100 and is no longer a holder." : "Holder keeps the share, turning down $100.",
            sellsIntoBids ? colors.red : colors.green);

        plot.el("rect", { x: left, y: 116, width: right - left, height: 22, fill: colors.green, opacity: 0.3 });
        plot.text((left + right) / 2, 131, "keeps the share: no one to sell it to", { anchor: "middle", color: colors.ink, size: 11.5 });
        row(106, "No bid at the last price (the bowl)", "Holder keeps the share. No one offered to buy it.", colors.green);

        [0, 50, 100, 150, 200].forEach(function (tick) {
            plot.el("line", { x1: plot.px(tick), y1: 180, x2: plot.px(tick), y2: 185, stroke: colors.line, "stroke-width": 1 });
            plot.text(plot.px(tick), 198, tick === LAST_PRICE ? "$100 = last price" : format.money(tick), { anchor: "middle", color: colors.muted, size: 11, mono: true });
        });
        plot.el("line", { x1: left, y1: 180, x2: right, y2: 180, stroke: colors.line, "stroke-width": 1 });
        plot.text((left + right) / 2, 215, "what a share is worth to its holder", { anchor: "middle", color: colors.muted, size: 11.5 });

        var text;
        if (sellsIntoBids) {
            text = "A holder to whom a share is worth " + format.money(value) + " sells into the bids at $100. So everyone who still holds one has shown it is worth at least $100 to them, " +
                "and the last price times the number of shares is a floor under what holders value their shares at. With no bid, the same holder still has the share: " +
                "no one offered to buy it, so there was nothing to refuse, and the last price says nothing about what it is worth to them.";
        } else {
            text = "A holder to whom a share is worth " + format.money(value) + " keeps it in both cases. Only with bids at $100 does keeping it show anything, because the holder is turning down $100. " +
                "With no bid the holder would keep it just the same if it were worth $5 to them, so holding proves nothing.";
        }
        message.set(text);
        stats.set([
            { label: "holding proves, with bids at $100", value: "worth $100 or more", tone: "good" },
            { label: "holding proves, with no bid", value: "nothing", tone: "bad" }
        ]);
    });

    figure.note("The first row assumes enough bids at $100 for the holder to sell every share. As the post says, holding is strictly measured against the highest bid, which sits at or just under the last price.");
});
