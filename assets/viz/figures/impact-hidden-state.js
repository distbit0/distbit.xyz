/* Post: actually-impact-futures. Idea: a hidden state that moves both the outcome probability and the asset price
   puts co-movement into the event beta, so it differs from both the causal effect and the conditional spread. */
DistbitViz.register("impact-hidden-state", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var UNFAVOURABLE_PRICE = 100;

    figure.title("A hidden state puts co-movement into the event beta");
    figure.lede("The state is equally likely to be favourable or unfavourable. Election-night evidence reveals it. Change how strongly it moves the probability and the price.");

    var favourableProbability = figure.slider({
        id: "state-probability", label: "probability of Republican control if favourable", min: 60, max: 95, step: 5, value: 80,
        format: function (value) { return value + "% (else " + (100 - value) + "%)"; }
    });
    var priceGap = figure.slider({
        id: "price-gap", label: "asset price gap between the two states", min: 0, max: 20, step: 1, value: 10,
        format: function (value) { return format.money(value); }
    });
    var causalEffect = figure.slider({
        id: "causal", label: "causal effect of Republican control", min: 0, max: 10, step: 1, value: 0,
        format: function (value) { return format.money(value); }
    });

    var plot = figure.plot({ width: 380, height: 170, margin: { top: 8, right: 16, bottom: 30, left: 16 }, label: "Causal effect, conditional spread and event beta" });
    var message = figure.message();

    figure.draw(function () {
        var probabilityIfFavourable = favourableProbability.value / 100;
        var probabilityIfUnfavourable = 1 - probabilityIfFavourable;
        var gap = priceGap.value;
        var causal = causalEffect.value;
        var favourablePrice = UNFAVOURABLE_PRICE + gap;
        /* Conditional values before the evidence, with a 50/50 prior over the state. */
        var valueWithControl = probabilityIfFavourable * favourablePrice + probabilityIfUnfavourable * UNFAVOURABLE_PRICE + causal;
        var valueWithoutControl = probabilityIfUnfavourable * favourablePrice + probabilityIfFavourable * UNFAVOURABLE_PRICE;
        var conditionalSpread = valueWithControl - valueWithoutControl;
        /* The evidence moves probability from 50% to the state's value, and spot with it. */
        var probabilityMove = probabilityIfFavourable - 0.5;
        var spotMove = gap / 2 + causal * probabilityMove;
        var eventBeta = spotMove / probabilityMove;

        var maximum = 60;
        plot.clear();
        plot.domain([0, maximum], [0, 1]);
        [0, 20, 40, 60].forEach(function (tick) {
            plot.el("line", { x1: plot.px(tick), y1: 10, x2: plot.px(tick), y2: 138, stroke: colors.grid, "stroke-width": 1 });
            plot.text(plot.px(tick), 154, format.money(tick), { anchor: "middle", color: colors.muted, size: 11, mono: true });
        });
        var rows = [
            { label: "Causal effect of the result", value: causal, color: colors.muted },
            { label: "Conditional spread before the evidence", value: conditionalSpread, color: colors.green },
            { label: "Event beta measured over the evidence", value: eventBeta, color: colors.red }
        ];
        rows.forEach(function (row, index) {
            var top = 14 + index * 43;
            var clipped = Math.min(row.value, maximum);
            plot.text(16, top + 8, row.label, { color: colors.ink, size: 12 });
            plot.el("rect", { x: plot.px(0), y: top + 14, width: Math.max(1.5, plot.px(clipped) - plot.px(0)), height: 14, fill: row.color });
            var valueText = format.money(row.value, 2) + (row.value > maximum ? " (off the chart)" : "");
            var labelInside = plot.px(clipped) > 250;
            plot.text(labelInside ? plot.px(clipped) - 6 : plot.px(clipped) + 6, top + 25, valueText, {
                anchor: labelInside ? "end" : "start", color: labelInside ? "#000" : colors.strong, size: 11.5, mono: true, weight: 600
            });
        });

        message.set(
            "Before the evidence the asset is worth " + format.money(valueWithControl, 2) + " with Republican control and " + format.money(valueWithoutControl, 2) +
            " without, a spread of " + format.money(conditionalSpread, 2) + ". The evidence moves spot by " + format.money(spotMove, 2) + " and probability by " +
            Math.round(probabilityMove * 100) + " points, so the beta is " + format.money(eventBeta, 2) + ". The result itself changes the price by " +
            format.money(causal) + "."
        );
    });

    figure.note("The weaker the state's link to the outcome, the smaller the probability move it causes and the larger the beta, because the same price move is divided by less.");
});
