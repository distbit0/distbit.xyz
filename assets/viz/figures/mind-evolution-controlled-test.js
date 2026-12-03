/* Post: implications-of-mind-evolution-vs-idea-evolution. Idea: comparing two minds measures one idea's effect only
   if nothing else differs between them; every other idea that differs adds noise that hides the effect. */
DistbitViz.register("mind-evolution-controlled-test", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var NORMAL_95TH_PERCENTILE = 1.6448536269514722;
    var AXIS_MINIMUM = -20;
    var AXIS_MAXIMUM = 25;

    figure.title("Two minds test one idea only if nothing else differs");
    figure.lede("One mind has the idea, the other does not, and their performance is compared. Set how many other ideas also differ between them. Zero is a mind compared with a copy of itself.");

    var otherIdeas = figure.slider({
        id: "other-ideas", label: "other ideas that differ between the two minds", min: 0, max: 50, step: 1, value: 20
    });
    var ideaEffect = figure.slider({
        id: "effect", label: "effect of the tested idea (a typical idea = 1)", min: 0.5, max: 5, step: 0.5, value: 1,
        format: function (value) { return "+" + value.toFixed(1); }
    });

    var plot = figure.plot({
        width: 380, height: 220, margin: { top: 50, right: 14, bottom: 40, left: 14 },
        label: "How often each measured performance difference occurs"
    });
    var message = figure.message();
    var stats = figure.stats();

    /* Standard normal cumulative distribution, Abramowitz and Stegun 7.1.26 (error below 1.5e-7). */
    function normalCumulative(value) {
        var scaled = Math.abs(value) / Math.SQRT2;
        var term = 1 / (1 + 0.3275911 * scaled);
        var polynomial = ((((1.061405429 * term - 1.453152027) * term + 1.421413741) * term - 0.284496736) * term + 0.254829592) * term;
        var errorFunction = 1 - polynomial * Math.exp(-scaled * scaled);
        return value >= 0 ? 0.5 * (1 + errorFunction) : 0.5 * (1 - errorFunction);
    }

    figure.draw(function () {
        var differingIdeas = otherIdeas.value;
        var effect = ideaEffect.value;
        var noiseSpread = Math.sqrt(differingIdeas);
        var wrongShare = differingIdeas === 0 ? 0 : normalCumulative(-effect / noiseSpread);
        var pairsNeeded = differingIdeas === 0 ? 1 : Math.ceil(Math.pow(NORMAL_95TH_PERCENTILE * noiseSpread / effect, 2));
        var effectText = "+" + effect.toFixed(1);

        plot.clear();
        plot.domain([AXIS_MINIMUM, AXIS_MAXIMUM], [0, 1.08]);
        var baseline = plot.py(0);
        var zeroX = plot.px(0);
        var effectX = plot.px(effect);

        if (differingIdeas === 0) {
            plot.el("line", { x1: effectX, y1: baseline, x2: effectX, y2: plot.py(1), stroke: colors.green, "stroke-width": 3 });
            plot.dot(effect, 1, { color: colors.green, radius: 4.5 });
        } else {
            var curve = DistbitViz.range(AXIS_MINIMUM, AXIS_MAXIMUM, 226).map(function (difference) {
                return [difference, Math.exp(-Math.pow(difference - effect, 2) / (2 * differingIdeas))];
            });
            var wrongSide = curve.filter(function (point) { return point[0] <= 0; });
            var rightSide = curve.filter(function (point) { return point[0] >= 0; });
            plot.area(wrongSide, 0, { color: colors.red, opacity: 0.4 });
            plot.area(rightSide, 0, { color: colors.green, opacity: 0.22 });
            plot.line(curve, { color: colors.ink, width: 1.8 });
        }

        plot.el("line", { x1: plot.margin.left, y1: baseline, x2: plot.width - plot.margin.right, y2: baseline, stroke: colors.line, "stroke-width": 1 });
        [-20, -10, 0, 10, 20].forEach(function (tick) {
            plot.el("line", { x1: plot.px(tick), y1: baseline, x2: plot.px(tick), y2: baseline + 4, stroke: colors.line, "stroke-width": 1 });
            plot.text(plot.px(tick), baseline + 16, tick > 0 ? "+" + tick : String(tick), { anchor: "middle", color: colors.muted, size: 11, mono: true });
        });
        plot.text(plot.width / 2, plot.height - 5, "performance with the idea minus performance without", { anchor: "middle", color: colors.muted, size: 11.5 });

        plot.el("line", { x1: zeroX, y1: 40, x2: zeroX, y2: baseline, stroke: colors.muted, "stroke-width": 1 });
        plot.el("line", { x1: effectX, y1: 40, x2: effectX, y2: baseline, stroke: colors.strong, "stroke-width": 1.2, "stroke-dasharray": "4 3" });
        plot.text(effectX + 5, 36, "true effect " + effectText, { color: colors.strong, size: 11.5 });

        plot.text(plot.margin.left, 14, "idea looks harmful: " + format.percent(wrongShare), { color: colors.red, size: 12, weight: 600 });
        plot.text(plot.width - plot.margin.right, 14, "idea looks useful: " + format.percent(1 - wrongShare), { anchor: "end", color: colors.green, size: 12, weight: 600 });

        var text;
        if (differingIdeas === 0) {
            text = "Nothing else differs, so the measured difference equals the idea's effect, " + effectText +
                ", every time. One comparison shows whether the idea helps. A mind can be tested this way against a copy of itself. Two human minds cannot, because a human mind cannot be duplicated.";
        } else {
            text = "The measured difference is the idea's effect (" + effectText + ") plus the combined effect of the " +
                (differingIdeas === 1 ? "1 other idea that differs" : differingIdeas + " other ideas that differ") +
                ", which has a standard deviation of " + format.number(noiseSpread, 1) + ". The mind with the idea scores lower in " +
                format.percent(wrongShare) + " of comparisons. To get the direction right 95% of the time takes " +
                (pairsNeeded === 1 ? "1 pair" : "the average of " + format.number(pairsNeeded) + " independent pairs") + ".";
        }
        message.set(text);
        stats.set([
            { label: "comparisons that point the wrong way", value: format.percent(wrongShare), tone: wrongShare === 0 ? "good" : "bad" },
            { label: "pairs needed to be right 95% of the time", value: format.number(pairsNeeded), tone: pairsNeeded === 1 ? "good" : "warn" }
        ]);
    });

    figure.note("Model: each other idea that differs shifts the result by an independent, normally distributed amount with mean 0 and standard deviation 1, the effect of a typical idea. The curve shows how often each measured difference occurs. Two human minds differ in far more than 50 ideas.");
});
