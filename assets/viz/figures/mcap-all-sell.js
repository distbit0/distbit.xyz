/* Post: meaning-of-market-capitalisation. Idea: shares are held by the people who value them most, so market cap is
   a floor under what holders value their shares at, while a sale of many shares at once to everyone else clears at
   a lower price and raises less. */
DistbitViz.register("mcap-all-sell", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var PEOPLE = 100;
    var HIGHEST_VALUE = 100;
    var SHARES = 40;
    var LAST_PRICE = HIGHEST_VALUE - SHARES;

    /* Person at this rank values one share at this much: $100 for the keenest, falling evenly to $0. */
    function valueAtRank(rank) { return HIGHEST_VALUE - rank; }

    figure.title("Market cap is a floor on holders' valuations, not the proceeds of everyone selling");
    figure.lede("100 people each value one share differently, and the 40 shares sit with the 40 who value them most. Set how many holders sell at the same moment.");

    var sharesSoldSlider = figure.slider({
        id: "shares-sold", label: "shares that holders sell at once", min: 0, max: SHARES, step: 1, value: SHARES,
        format: function (value) { return value + " of " + SHARES; }
    });

    var plot = figure.plot({ width: 380, height: 250, margin: { top: 26, right: 14, bottom: 38, left: 46 }, label: "What each person values a share at, with the market cap and the proceeds of a sale as rectangles" });
    figure.legend([
        { label: "what holders value their shares at", color: colors.green },
        { label: "market cap", color: colors.strong, dash: true },
        { label: "proceeds of the sale", color: colors.amber }
    ]);
    var message = figure.message();
    var stats = figure.stats();

    figure.draw(function () {
        var sharesSold = sharesSoldSlider.value;
        var clearingPrice = valueAtRank(SHARES + sharesSold);
        var proceeds = sharesSold * clearingPrice;
        var marketCap = SHARES * LAST_PRICE;
        var holdersValue = SHARES * (HIGHEST_VALUE + LAST_PRICE) / 2;

        plot.clear();
        plot.domain([0, PEOPLE], [0, HIGHEST_VALUE]);
        plot.axes({
            xTicks: [0, 20, 40, 60, 80, 100],
            yTicks: [0, 20, 40, 60, 80, 100],
            yFormat: function (tick) { return format.money(tick); },
            xLabel: "people, ranked by what a share is worth to them",
            yLabel: "what one share is worth to that person"
        });
        plot.area([[0, HIGHEST_VALUE], [SHARES, LAST_PRICE]], 0, { color: colors.green, opacity: 0.22 });
        if (sharesSold > 0) {
            plot.rect(SHARES, 0, SHARES + sharesSold, clearingPrice, { color: colors.amber, opacity: 0.6 });
        }
        plot.el("rect", {
            x: plot.px(0), y: plot.py(LAST_PRICE), width: plot.px(SHARES) - plot.px(0), height: plot.py(0) - plot.py(LAST_PRICE),
            fill: "none", stroke: colors.strong, "stroke-width": 1.5, "stroke-dasharray": "5 4"
        });
        plot.line([[0, HIGHEST_VALUE], [PEOPLE, 0]], { color: colors.ink, width: 2 });

        plot.label(SHARES / 2, LAST_PRICE, "market cap", { anchor: "middle", dy: 16, color: colors.strong, size: 11.5 });
        plot.label(SHARES / 2, LAST_PRICE, SHARES + " × " + format.money(LAST_PRICE), { anchor: "middle", dy: 31, color: colors.strong, size: 11.5, mono: true });
        plot.label(SHARES / 2, 0, SHARES + " holders", { anchor: "middle", dy: -7, color: colors.ink, size: 11.5 });
        if (sharesSold >= 18) {
            plot.label(SHARES + sharesSold / 2, 0, sharesSold + " buyers", { anchor: "middle", dy: -7, color: colors.strong, size: 11.5 });
            plot.label(SHARES + sharesSold / 2, clearingPrice, "at " + format.money(clearingPrice), { anchor: "middle", dy: 14, color: colors.strong, size: 11.5, mono: true });
        } else if (sharesSold > 0) {
            plot.label(SHARES + sharesSold, 0, sharesSold + (sharesSold === 1 ? " buyer" : " buyers"), { dx: 5, dy: -7, color: colors.amber, size: 11.5 });
        }

        var text;
        if (sharesSold === 0) {
            text = "No one sells. Each of the 40 holders could sell at $60 and has not, so a share is worth $60 or more to each of them: " + format.money(holdersValue) +
                " in all in this example. The market cap, 40 × $60 = " + format.money(marketCap) + ", is a floor under that.";
        } else {
            text = "The 40 holders value their shares at " + format.money(holdersValue) + " in all, above the " + format.money(marketCap) + " market cap. If " +
                (sharesSold === SHARES ? "all 40" : sharesSold + " of them") + " sell at once and do not buy back, the " + (sharesSold === 1 ? "share goes" : "shares go") + " to the next " +
                (sharesSold === 1 ? "person" : sharesSold + " people") + ", and the price that clears is " + format.money(clearingPrice) + ", not $60. The sale raises " + format.money(proceeds) +
                " where the last price implied " + format.money(sharesSold * LAST_PRICE) + ". Market cap is a floor under what holders value their shares at; it is not an estimate of what such a sale raises.";
        }
        message.set(text);
        stats.set([
            { label: "what holders value their shares at", value: format.money(holdersValue), tone: "good" },
            { label: "market cap", value: format.money(marketCap) },
            { label: "price that clears the sale", value: format.money(clearingPrice), tone: sharesSold > 0 ? "warn" : "muted" },
            { label: "proceeds of the sale", value: format.money(proceeds), tone: sharesSold > 0 ? "warn" : "muted" }
        ]);
    });

    figure.note("An illustrative schedule, not data: each person wants at most one share and values it from $100 down to $0 in even steps, and sellers do not buy back. Only the ordering matters to the argument: those who value shares most are the ones who hold them.");
});
