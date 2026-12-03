/* Post: is-burning-tokens-in-exchange-for-bonds-deflationary. Idea: bonds issued for burned tokens substitute for
   the tokens to some extent, so the supply of basis-like assets falls by less than the tokens burned, and rises once
   a bond fills a larger share of a token's role than its price in tokens. */
DistbitViz.register("bond-burn-substitution", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var STARTING_SUPPLY = 100;
    var TOKENS_BURNED = 20;
    var TOKENS_LEFT = STARTING_SUPPLY - TOKENS_BURNED;

    function amount(value) { return String(Number(value.toFixed(1))); }

    figure.title("Burning tokens for bonds shrinks supply only as far as bonds are not a substitute");
    figure.lede("20 of 100 tokens are burned in exchange for bonds. Set how well a bond stands in for a token, and the price the bonds sold at.");

    var substitutionSlider = figure.slider({
        id: "substitution", label: "how far a bond can replace a token", min: 0, max: 100, step: 5, value: 50,
        format: function (value) { return value + "%"; }
    });
    var bondPriceSlider = figure.slider({
        id: "bond-price", label: "price of a bond, in tokens", min: 0.5, max: 1, step: 0.05, value: 0.8,
        format: function (value) { return value.toFixed(2); }
    });

    var plot = figure.plot({ width: 380, height: 190, margin: { top: 0, right: 12, bottom: 0, left: 12 }, label: "Supply of basis-like assets before and after the burn" });
    figure.legend([
        { label: "tokens", color: colors.green },
        { label: "bonds acting as tokens", color: colors.amber },
        { label: "rest of the bonds", color: colors.muted, dash: true }
    ]);
    var message = figure.message();
    var stats = figure.stats();

    figure.draw(function () {
        var substitution = substitutionSlider.value / 100;
        var bondPrice = bondPriceSlider.value;
        var bondsIssued = TOKENS_BURNED / bondPrice;
        var bondsActingAsTokens = substitution * bondsIssued;
        var supplyAfter = TOKENS_LEFT + bondsActingAsTokens;
        var change = supplyAfter - STARTING_SUPPLY;
        var roundedChange = Number(change.toFixed(1));

        plot.clear();
        plot.domain([0, 125], [0, 1]);
        var zero = plot.px(0);
        function widthOf(units) { return plot.px(units) - zero; }
        [0, 20, 40, 60, 80, 100, 120].forEach(function (tick) {
            plot.el("line", { x1: plot.px(tick), y1: 8, x2: plot.px(tick), y2: 158, stroke: tick === STARTING_SUPPLY ? colors.muted : colors.grid, "stroke-width": 1, "stroke-dasharray": tick === STARTING_SUPPLY ? "4 4" : null });
            plot.text(plot.px(tick), 174, String(tick), { anchor: "middle", color: colors.muted, size: 11, mono: true });
        });
        plot.text((zero + plot.px(125)) / 2, 188, "supply of basis-like assets, in tokens", { anchor: "middle", color: colors.muted, size: 11.5 });

        plot.text(zero, 18, "Before the burn: " + STARTING_SUPPLY + " tokens", { color: colors.ink, size: 12 });
        plot.el("rect", { x: zero, y: 24, width: widthOf(STARTING_SUPPLY), height: 16, fill: colors.green });

        plot.text(zero, 66, "Intended: " + TOKENS_LEFT + " tokens, bonds counted as nothing", { color: colors.ink, size: 12 });
        plot.el("rect", { x: zero, y: 72, width: widthOf(TOKENS_LEFT), height: 16, fill: colors.green });

        plot.text(zero, 114, "Counting bonds as substitutes: " + amount(supplyAfter), { color: colors.ink, size: 12 });
        plot.el("rect", { x: zero, y: 120, width: widthOf(TOKENS_LEFT), height: 16, fill: colors.green });
        plot.el("rect", { x: plot.px(TOKENS_LEFT), y: 120, width: widthOf(bondsActingAsTokens), height: 16, fill: colors.amber });
        if (bondsIssued - bondsActingAsTokens > 0.01) {
            plot.el("rect", {
                x: plot.px(supplyAfter), y: 121, width: widthOf(bondsIssued - bondsActingAsTokens), height: 14,
                fill: "none", stroke: colors.muted, "stroke-width": 1.2, "stroke-dasharray": "4 3"
            });
        }

        var text = "Burning 20 tokens at a bond price of " + bondPrice.toFixed(2) + " issues " + amount(bondsIssued) + " bonds, each a promise of one token later. ";
        if (substitution === 0) {
            text += "If bonds cannot stand in for tokens at all, the supply of basis-like assets falls by the full 20, as intended.";
        } else {
            text += "If a bond can replace " + substitutionSlider.value + "% of a token for the marginal holder, the bonds put back the equivalent of " + amount(bondsActingAsTokens) + " tokens. ";
            if (roundedChange < 0) {
                text += "The supply of basis-like assets falls from 100 to " + amount(supplyAfter) + ": a cut of " + amount(-change) + ", not the intended 20.";
            } else if (roundedChange === 0) {
                text += "That offsets the burn exactly, so the supply of basis-like assets stays at 100.";
            } else {
                text += "The supply of basis-like assets rises from 100 to " + amount(supplyAfter) + ": the bond issuance has increased it by " + amount(change) + ".";
            }
        }
        message.set(text);
        stats.set([
            { label: "bonds issued", value: amount(bondsIssued) },
            { label: "intended change in supply", value: "-" + TOKENS_BURNED },
            { label: "change counting bonds", value: (roundedChange > 0 ? "+" : "") + amount(roundedChange), tone: roundedChange < 0 ? "warn" : "bad" }
        ]);
    });

    figure.note("An illustrative model; the post gives no numbers. A bond is counted at its face value of one token times the first slider, which stands for the extent to which marginal currency holders can use bonds in place of currency. Bonds are assumed to sell for less than the token they promise, so more bonds are issued than tokens burned; supply then rises once a bond replaces a larger share of a token than its price in tokens.");
});
