/* Post: futarchy-is-not-secure-without-a-proposal-gatekeeper. Idea: the PASS market prices the branch in which the
   proposal passes, not the ex ante mix of branches, so the chance of the favourable branch moves the proposal's true
   value and leaves the PASS price where it is. */
DistbitViz.register("gatekeeper-selected-branch", function (figure) {
    "use strict";
    var colors = DistbitViz.colors;
    /* The post's example, in thousands of dollars. $300k of proposal value maps to 1% of ASSET price. */
    var CAMPAIGN_COST = 600;
    var VALUE_WITHOUT_SLOT = 100;
    var VALUE_PER_PERCENT = 300;
    var HURDLE_NET_VALUE = 2 * VALUE_PER_PERCENT; /* the 2% hurdle, as proposal value */
    var HURDLE_PRICE = 1.02;
    var MIN_PRICE = 0.975;
    var MAX_PRICE = 1.045;

    function trimmed(value, digits) { return String(Number(value.toFixed(digits))); }
    function dollars(valueInThousands) {
        var size = Math.abs(valueInThousands);
        var sign = valueInThousands < 0 ? "-" : "";
        return size >= 1000 ? sign + "$" + trimmed(size / 1000, 2) + "m" : sign + "$" + trimmed(size, 0) + "k";
    }
    function signedDollars(valueInThousands) { return (valueInThousands > 0 ? "+" : "") + dollars(valueInThousands); }
    function priceFromNetValue(netValue) { return 1 + netValue / VALUE_PER_PERCENT / 100; }
    /* Four decimals, without trailing zeros beyond the second: 1.02, 0.9907. */
    function priceText(price) {
        var text = price.toFixed(4);
        return text.replace(/0{1,2}$/, "");
    }

    figure.title("The PASS market prices the branch that passes, not the mix");
    figure.lede("Change the chance that the exchange slot is included. The proposal's true value moves. The PASS price does not.");

    var slotChance = figure.slider({
        id: "chance", label: "chance the slot is included", min: 5, max: 95, step: 5, value: 20,
        format: function (value) { return value + "%"; }
    });
    var slotValue = figure.slider({
        id: "slot-value", label: "campaign value with the slot", min: 600, max: 1800, step: 100, value: 1500, format: dollars
    });

    var plot = figure.plot({ width: 380, height: 236, margin: { top: 8, right: 16, bottom: 30, left: 16 }, label: "PASS-ASSET price in each branch, for unconditional approval and in the market" });
    var message = figure.message();
    var stats = figure.stats();

    figure.draw(function () {
        var chancePercent = slotChance.value;
        var valueWithSlot = slotValue.value;
        var slotNet = valueWithSlot - CAMPAIGN_COST;
        var noSlotNet = VALUE_WITHOUT_SLOT - CAMPAIGN_COST;
        var expectedNet = (chancePercent * valueWithSlot + (100 - chancePercent) * VALUE_WITHOUT_SLOT) / 100 - CAMPAIGN_COST;
        var slotPrice = priceFromNetValue(slotNet);
        var noSlotPrice = priceFromNetValue(noSlotNet);
        var unconditionalPrice = priceFromNetValue(expectedNet);
        var slotBranchPasses = slotNet >= HURDLE_NET_VALUE;
        var unconditionalPasses = expectedNet >= HURDLE_NET_VALUE;

        plot.clear();
        plot.domain([MIN_PRICE, MAX_PRICE], [0, 1]);
        var rowsTop = 26;
        var rowsBottom = 204;
        [0.98, 0.99, 1, 1.01, 1.02, 1.03, 1.04].forEach(function (tick) {
            plot.el("line", { x1: plot.px(tick), y1: rowsTop, x2: plot.px(tick), y2: rowsBottom, stroke: colors.grid, "stroke-width": 1 });
            plot.text(plot.px(tick), rowsBottom + 16, tick.toFixed(2), { anchor: "middle", color: colors.muted, size: 11, mono: true });
        });
        plot.el("line", { x1: plot.px(1), y1: rowsTop, x2: plot.px(1), y2: rowsBottom, stroke: colors.muted, "stroke-width": 1 });
        plot.el("line", { x1: plot.px(HURDLE_PRICE), y1: rowsTop, x2: plot.px(HURDLE_PRICE), y2: rowsBottom, stroke: colors.amber, "stroke-width": 1.5, "stroke-dasharray": "4 4" });
        plot.text(plot.px(1) - 5, 16, "FAIL-ASSET 1.00", { anchor: "end", color: colors.muted, size: 11.5 });
        plot.text(plot.px(HURDLE_PRICE) + 5, 16, "hurdle 1.02", { anchor: "start", color: colors.amber, size: 11.5 });

        var rows = [
            { label: "With the slot (" + chancePercent + "% chance)", price: slotPrice, color: colors.cyan },
            { label: "Without the slot (" + (100 - chancePercent) + "% chance)", price: noSlotPrice, color: colors.muted },
            { label: "Unconditional approval: the mix of both", price: unconditionalPrice, color: colors.amber },
            { label: "PASS-ASSET in the market: worlds where it passes", price: slotBranchPasses ? slotPrice : null, color: colors.green }
        ];
        rows.forEach(function (row, index) {
            var top = rowsTop + 4 + index * 44;
            plot.text(16, top + 10, row.label, { color: colors.ink, size: 12 });
            if (row.price === null) {
                plot.text(plot.px(1) + 6, top + 29, "no branch clears the hurdle", { color: colors.muted, size: 11.5 });
                return;
            }
            var barStart = plot.px(1);
            var barEnd = plot.px(row.price);
            plot.el("rect", { x: Math.min(barStart, barEnd), y: top + 17, width: Math.max(1.5, Math.abs(barEnd - barStart)), height: 14, fill: row.color });
            var above = row.price >= 1;
            var textInside = above && barEnd > 318;
            var anchor = above ? (textInside ? "end" : "start") : "end";
            var textX = above ? (textInside ? barEnd - 5 : barEnd + 5) : barEnd - 5;
            plot.text(textX, top + 28, priceText(row.price), { anchor: anchor, color: textInside ? "#000" : colors.strong, size: 11.5, mono: true, weight: 600 });
        });

        var mix = "(" + chancePercent + "% × " + dollars(valueWithSlot) + ") + (" + (100 - chancePercent) + "% × " + dollars(VALUE_WITHOUT_SLOT) + ") - " +
            dollars(CAMPAIGN_COST) + " = " + dollars(expectedNet);
        var text;
        if (!slotBranchPasses) {
            text = "Even with the slot the campaign nets " + signedDollars(slotNet) + ", which maps to " + priceText(slotPrice) +
                ", below the 1.02 hurdle. No branch passes, so selection cannot carry this proposal.";
        } else if (unconditionalPasses) {
            text = "Unconditional approval is worth " + mix + ", which maps to " + priceText(unconditionalPrice) +
                " and clears the hurdle without any selection. Lower the chance of the slot to see the two prices come apart.";
        } else {
            text = "Unconditional approval is worth " + mix + ", which maps to " + priceText(unconditionalPrice) +
                " and fails the hurdle. But the proposal passes only in worlds where the slot is included, and there it nets " + signedDollars(slotNet) +
                ", so PASS-ASSET trades at " + priceText(slotPrice) + " and the proposal clears the hurdle. The chance of the slot changes the first price and not the second.";
        }
        message.set(text);
        stats.set([
            { label: "ex ante EV", value: signedDollars(expectedNet), tone: expectedNet < 0 ? "bad" : "good" },
            { label: "unconditional approval", value: priceText(unconditionalPrice), tone: "warn" },
            { label: "PASS-ASSET in the market", value: slotBranchPasses ? priceText(slotPrice) : "does not pass", tone: slotBranchPasses ? "good" : "muted" }
        ]);
    });

    figure.note("From the post's example: a $600k campaign worth $100k without the slot, with $300k of proposal value mapping to 1% of ASSET price and FAIL-ASSET at 1.00. This is the post's simplified branch calculation, in which the proposal passes only in worlds where the slot exists. In practice some worlds without the slot also pass, which pulls PASS-ASSET below the slot-branch price.");
});
