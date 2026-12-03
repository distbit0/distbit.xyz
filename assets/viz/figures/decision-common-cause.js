/* Post: decision-market-challenges. Idea: when a common cause sways both the choice of action and the metric, the
   yes and no shares are priced on different mixes of cases, so score(action) shows an effect the action does not
   have; choosing the action at random gives both shares the same mix and leaves only the action's own effect. */
DistbitViz.register("decision-common-cause", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var UNFAVOURABLE_METRIC = 100;
    var COMMON_CAUSE_EFFECT = 20;
    var UNFAVOURABLE_COLOR = "#5a5a5a";

    figure.title("A common cause shows up in score(action) unless the action is chosen at random");
    figure.lede("A common cause makes the metric 20 higher in half of all cases. Set how much it also sways the choice of action. At 50% vs 50% the action is chosen at random.");

    var takenIfFavourable = figure.slider({
        id: "sway", label: "chance the action is taken: favourable vs unfavourable cases", min: 50, max: 90, step: 5, value: 80,
        format: function (value) { return value + "% vs " + (100 - value) + "%"; }
    });
    var actionEffect = figure.slider({
        id: "effect", label: "effect of the action on the metric", min: 0, max: 20, step: 1, value: 0,
        format: function (value) { return value === 0 ? "0 (none)" : "+" + value; }
    });

    var plot = figure.plot({ width: 380, height: 136, label: "Mix of favourable and unfavourable cases behind the yes share and the no share" });
    var message = figure.message();
    var stats = figure.stats();

    figure.draw(function () {
        var chanceIfFavourable = takenIfFavourable.value / 100;
        var chanceIfUnfavourable = 1 - chanceIfFavourable;
        var effect = actionEffect.value;
        /* Favourable and unfavourable cases are equally likely, so the action is taken in half of all cases and the
           favourable share among them equals the chance of taking it in a favourable case. */
        var favourableShareIfTaken = chanceIfFavourable;
        var favourableShareIfNotTaken = chanceIfUnfavourable;
        var longYes = UNFAVOURABLE_METRIC + COMMON_CAUSE_EFFECT * favourableShareIfTaken + effect;
        var longNo = UNFAVOURABLE_METRIC + COMMON_CAUSE_EFFECT * favourableShareIfNotTaken;
        var score = longYes / longNo;
        var averageMetricWithoutAction = UNFAVOURABLE_METRIC + COMMON_CAUSE_EFFECT / 2;
        var scoreIfRandom = (averageMetricWithoutAction + effect) / averageMetricWithoutAction;
        var addedByCommonCause = score - scoreIfRandom;
        var chosenAtRandom = takenIfFavourable.value === 50;

        plot.clear();
        var barLeft = 16;
        var barRight = 364;
        var rows = [
            { title: "Cases where the action is taken", priceLabel: "Long yes " + format.number(longYes, 1), favourableShare: favourableShareIfTaken, top: 0 },
            { title: "Cases where it is not taken", priceLabel: "Long no " + format.number(longNo, 1), favourableShare: favourableShareIfNotTaken, top: 70 }
        ];
        rows.forEach(function (row) {
            var splitX = barLeft + row.favourableShare * (barRight - barLeft);
            plot.text(barLeft, row.top + 14, row.title, { color: colors.ink, size: 12 });
            plot.text(barRight, row.top + 14, row.priceLabel, { anchor: "end", color: colors.strong, size: 12, mono: true, weight: 600 });
            plot.el("rect", { x: barLeft, y: row.top + 22, width: splitX - barLeft, height: 18, fill: colors.cyan });
            plot.el("rect", { x: splitX, y: row.top + 22, width: barRight - splitX, height: 18, fill: UNFAVOURABLE_COLOR });
            plot.text(barLeft, row.top + 55, Math.round(row.favourableShare * 100) + "% favourable", { color: colors.cyan, size: 11.5 });
            plot.text(barRight, row.top + 55, Math.round((1 - row.favourableShare) * 100) + "% unfavourable", { anchor: "end", color: colors.muted, size: 11.5 });
        });

        var ratioText = format.number(longYes, 1) + " / " + format.number(longNo, 1) + " = " + format.number(score, 3);
        var text;
        if (chosenAtRandom) {
            text = "The action is chosen at random, so both shares are priced on the same mix of cases, like the two arms of a randomised study. score(action) is " +
                ratioText + (effect === 0 ? ": the action does nothing and the score says so." : ", which is the action's own effect and nothing else.");
        } else {
            text = "The action is taken in " + takenIfFavourable.value + "% of favourable cases and " + (100 - takenIfFavourable.value) +
                "% of unfavourable ones, so favourable cases are " + Math.round(favourableShareIfTaken * 100) + "% of those that price the yes share and " +
                Math.round(favourableShareIfNotTaken * 100) + "% of those that price the no share. score(action) is " + ratioText;
            if (effect === 0) {
                text += ", although the action does not change the metric.";
            } else {
                text += ". The action's own effect accounts for " + format.number(scoreIfRandom, 3) + "; the common cause adds the rest.";
            }
        }
        message.set(text);
        stats.set([
            { label: "score(action)", value: format.number(score, 3), tone: chosenAtRandom ? "good" : "warn" },
            { label: "score if chosen at random", value: format.number(scoreIfRandom, 3), tone: "good" },
            { label: "added by the common cause", value: (addedByCommonCause > 0 ? "+" : "") + format.number(addedByCommonCause, 3), tone: addedByCommonCause > 0 ? "warn" : "muted" }
        ]);
    });

    figure.note("Model: the metric is 120 in favourable cases and 100 in unfavourable ones, which are equally likely, plus the action's effect where the action is taken. Each share is priced at the average metric over the cases in which it pays, and score(action) is the Long yes price divided by the Long no price. The common cause stands for anything that moves both the choice of action and the metric.");
});
