/* Post: lp-token-price-manipulation-attacks. Idea: during a burn the LP token supply is reduced before all reserves
   have left the pool, so a price read inside the callback between those steps divides too many reserves by too few
   LP tokens. */
DistbitViz.register("lp-token-read-only-reentrancy", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var RESERVE_START = 1000;
    var SUPPLY_START = 2000;
    var BASELINE = 150;
    var UNITS_PER_TOKEN = 0.055;

    figure.title("Inside the callback, the reserves and the LP token supply disagree");
    figure.lede("The pool holds 1,000 of asset A, which calls back its recipient, and 1,000 of asset B, each worth $1, against 2,000 LP tokens. Step through one burn.");

    var step = figure.stepper({
        id: "step",
        labels: ["before the burn", "LP token supply is reduced", "asset A is sent and its callback runs", "asset B is sent, burn complete"],
        value: 0
    });
    var burnShare = figure.slider({
        id: "burn", label: "share of the LP token supply the attacker burns", min: 10, max: 90, step: 10, value: 80,
        format: function (value) { return value + "%"; }
    });
    var guard = figure.toggle({ id: "guard", label: "reader triggers the pool's re-entrancy guard first", value: false });

    figure.legend([
        { label: "asset A in the pool", color: colors.cyan },
        { label: "asset B in the pool", color: colors.violet },
        { label: "LP token supply", color: colors.amber }
    ]);
    var plot = figure.plot({ width: 380, height: 212, margin: { top: 0, right: 12, bottom: 0, left: 12 }, label: "Reserves and LP token supply at each step of a burn" });
    var message = figure.message();
    var stats = figure.stats();

    function addBar(group, x, tokens, baseTokens, color, letter) {
        var barHeight = tokens * UNITS_PER_TOKEN;
        var top = BASELINE - (baseTokens + tokens) * UNITS_PER_TOKEN;
        group.appendChild(DistbitViz.svg("rect", { x: x, y: top, width: 26, height: Math.max(0, barHeight), fill: color }));
        if (barHeight >= 14) {
            group.appendChild(DistbitViz.svg("text", { x: x + 13, y: top + barHeight / 2 + 4, "text-anchor": "middle", fill: "#000", "font-size": 11, "font-weight": 600 }, letter));
        }
    }

    function addText(group, x, y, content, color, size, mono) {
        group.appendChild(DistbitViz.svg("text", { x: x, y: y, "text-anchor": "middle", fill: color, "font-size": size, "class": mono ? "dv-mono" : null }, content));
    }

    figure.draw(function () {
        var remaining = 1 - burnShare.value / 100;
        var supplyAfter = SUPPLY_START * remaining;
        var reserveAfter = RESERVE_START * remaining;
        var states = [
            { assetA: RESERVE_START, assetB: RESERVE_START, supply: SUPPLY_START },
            { assetA: RESERVE_START, assetB: RESERVE_START, supply: supplyAfter },
            { assetA: reserveAfter, assetB: RESERVE_START, supply: supplyAfter },
            { assetA: reserveAfter, assetB: reserveAfter, supply: supplyAfter }
        ];
        states.forEach(function (state) {
            state.reserves = state.assetA + state.assetB;
            state.price = state.reserves / state.supply;
        });
        var current = step.value;
        var columnWidth = (plot.width - 24) / 4;

        plot.clear();
        states.forEach(function (state, index) {
            var centre = 12 + columnWidth * (index + 0.5);
            var group = plot.el("g", { opacity: index === current ? 1 : 0.5 });
            if (index === current) {
                plot.el("rect", { x: centre - columnWidth / 2 + 3, y: 4, width: columnWidth - 6, height: 186, rx: 4, fill: "none", stroke: colors.muted, "stroke-width": 1 });
            }
            addText(group, centre, 20, "step " + (index + 1), colors.muted, 11.5, false);
            addBar(group, centre - 29, state.assetA, 0, colors.cyan, "A");
            addBar(group, centre - 29, state.assetB, state.assetA, colors.violet, "B");
            addBar(group, centre + 3, state.supply, 0, colors.amber, "LP");
            group.appendChild(DistbitViz.svg("line", { x1: centre - 34, y1: BASELINE, x2: centre + 34, y2: BASELINE, stroke: colors.line, "stroke-width": 1 }));
            var distorted = Math.abs(state.price - 1) > 1e-9;
            var priceText = format.money(state.price, 2);
            var priceColor = distorted ? (index === 2 ? colors.red : colors.muted) : colors.ink;
            if (index === 2 && guard.value) { priceText = "reverts"; priceColor = colors.green; }
            addText(group, centre, 168, priceText, priceColor, 13, true);
            if (index === 1) { addText(group, centre, 183, "no one can read", colors.muted, 11, false); }
            if (index === 2) { addText(group, centre, 183, "callback", colors.red, 11, false); }
        });
        plot.text(plot.width / 2, 206, "number under each step: reserves divided by LP token supply", { anchor: "middle", color: colors.muted, size: 11 });

        var state = states[current];
        var burned = format.number(SUPPLY_START - supplyAfter);
        var sent = format.number(RESERVE_START - reserveAfter);
        var text;
        if (current === 0) {
            text = "Before the burn the pool holds " + format.money(state.reserves) + " of reserves against " + format.number(state.supply) +
                " LP tokens. A contract that prices an LP token as reserves divided by supply reads $1.00.";
        } else if (current === 1) {
            text = "The attacker burns " + burned + " LP tokens. The pool reduces the supply to " + format.number(state.supply) + " first. The reserves have not moved, but nothing outside the pool runs between this step and the next, so no one reads this state.";
        } else if (current === 2) {
            text = "The pool sends " + sent + " of asset A. Asset A calls back its recipient, so the attacker's code runs now, before asset B is sent. The pool holds " +
                format.money(state.reserves) + " of reserves against " + format.number(state.supply) + " LP tokens. The attacker calls a contract that accepts the LP token as collateral. ";
            text += guard.value
                ? "That contract first calls a state-altering function on the pool to trigger its re-entrancy guard. The burn is still running, so the call reverts and no price is read."
                : "It reads " + format.money(state.price, 2) + " per LP token instead of $1.00.";
        } else {
            text = "The pool sends " + sent + " of asset B and the burn ends. Reserves are " + format.money(state.reserves) + " against " + format.number(state.supply) +
                " LP tokens, which is $1.00 again. The distortion existed only inside the callback.";
        }
        message.set(text);
        stats.set([
            { label: "reserves in the pool", value: format.money(state.reserves) },
            { label: "LP token supply", value: format.number(state.supply), tone: "warn" },
            { label: "reserves / supply", value: format.money(state.price, 2), tone: Math.abs(state.price - 1) > 1e-9 ? "bad" : "good" }
        ]);
    });

    figure.note("A model, not data. The reader prices an LP token as the pool's reserves at $1 each divided by the LP token supply; real pools use their own formula, but it rests on the same two quantities. The burn pays out the same share of each asset.");
});
