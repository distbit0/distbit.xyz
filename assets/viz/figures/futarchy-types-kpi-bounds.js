/* Post: the-different-types-of-futarchy. Idea: a KPI market pays every outcome above its upper bound as if it were
   the bound, so a narrow range saves collateral but pulls the price-implied estimate below the true expectation,
   and a wide range removes the distortion by locking more collateral. */
DistbitViz.register("futarchy-types-kpi-bounds", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var EXPECTED_USERS = 200;
    var LOWER_BOUND = 0;
    var REFERENCE_UPPER_BOUND = 300;
    var AXIS_MAXIMUM = 500;

    /* core.js has no normal-distribution helpers, so they live here. */
    function normalDensity(standardScore) {
        return Math.exp(-0.5 * standardScore * standardScore) / Math.sqrt(2 * Math.PI);
    }
    /* Complementary error function (Numerical Recipes erfcc, fractional error below 1.2e-7). */
    function complementaryError(value) {
        var absolute = Math.abs(value);
        var term = 1 / (1 + 0.5 * absolute);
        var result = term * Math.exp(-absolute * absolute - 1.26551223 + term * (1.00002368 + term * (0.37409196 +
            term * (0.09678418 + term * (-0.18628806 + term * (0.27886807 + term * (-1.13520398 + term * (1.48851587 +
            term * (-0.82215223 + term * 0.17087277)))))))));
        return value >= 0 ? result : 2 - result;
    }
    function normalUpperTail(standardScore) {
        return 0.5 * complementaryError(standardScore / Math.SQRT2);
    }
    /* Expected amount by which a normal outcome exceeds a level. */
    function expectedExcessAbove(level, mean, deviation) {
        var standardScore = (level - mean) / deviation;
        return deviation * (normalDensity(standardScore) - standardScore * normalUpperTail(standardScore));
    }

    figure.title("Narrow KPI bounds save collateral but cut outcomes out of the price");
    figure.lede("The KPI is monthly active users, expected to be 200, on a range that starts at 0. Lower the upper bound towards 200, then widen the uncertainty.");

    var upperBound = figure.slider({
        id: "upper", label: "upper bound of the KPI range", min: 150, max: 500, step: 10, value: 300,
        format: function (value) { return value + " users"; }
    });
    var uncertainty = figure.slider({
        id: "uncertainty", label: "uncertainty about the outcome (standard deviation)", min: 10, max: 60, step: 5, value: 40,
        format: function (value) { return "±" + value + " users"; }
    });

    var plot = figure.plot({
        width: 380, height: 248, margin: { top: 44, right: 14, bottom: 60, left: 14 },
        label: "Possible outcomes for monthly active users, the KPI range, and the outcomes above the upper bound"
    });
    var message = figure.message();
    var stats = figure.stats();

    figure.draw(function () {
        var upper = upperBound.value;
        var deviation = uncertainty.value;
        var excessAboveUpper = expectedExcessAbove(upper, EXPECTED_USERS, deviation);
        /* Shortfall below the lower bound is paid as the bound too; it is negligible at these settings. */
        var shortfallBelowLower = expectedExcessAbove(LOWER_BOUND, EXPECTED_USERS, deviation) - (EXPECTED_USERS - LOWER_BOUND);
        var impliedEstimate = EXPECTED_USERS - excessAboveUpper + shortfallBelowLower;
        var longPrice = (impliedEstimate - LOWER_BOUND) / (upper - LOWER_BOUND);
        var distortion = impliedEstimate - EXPECTED_USERS;
        var chanceAboveUpper = normalUpperTail((upper - EXPECTED_USERS) / deviation);
        var relativeCollateral = (upper - LOWER_BOUND) / (REFERENCE_UPPER_BOUND - LOWER_BOUND);

        plot.clear();
        plot.domain([0, AXIS_MAXIMUM], [0, 1]);
        var baseline = plot.py(0);
        function heightAt(users) {
            var standardScore = (users - EXPECTED_USERS) / deviation;
            return Math.exp(-0.5 * standardScore * standardScore);
        }
        /* The collateral bar: the range the long and short pair is backed for. */
        plot.el("rect", { x: plot.px(LOWER_BOUND), y: 20, width: plot.px(upper) - plot.px(LOWER_BOUND), height: 10, fill: colors.cyan });
        plot.text(plot.px(LOWER_BOUND), 13, "collateral backs " + LOWER_BOUND + " to " + upper + " users", { color: colors.cyan, size: 11.5 });

        plot.area(DistbitViz.range(upper, AXIS_MAXIMUM, 81).map(function (users) { return [users, heightAt(users)]; }), 0, { color: colors.red, opacity: 0.55 });
        plot.line(DistbitViz.range(0, AXIS_MAXIMUM, 251).map(function (users) { return [users, heightAt(users)]; }), { color: colors.ink, width: 1.6 });
        plot.el("line", { x1: plot.px(upper), y1: 20, x2: plot.px(upper), y2: baseline, stroke: colors.cyan, "stroke-width": 1.5, "stroke-dasharray": "4 3" });
        var boundLabelAnchor = upper > 380 ? "end" : "start";
        plot.text(plot.px(upper) + (boundLabelAnchor === "end" ? -5 : 5), 42, "paid as " + upper + " beyond here", { anchor: boundLabelAnchor, color: colors.red, size: 11.5 });

        plot.el("line", { x1: plot.px(0), y1: baseline, x2: plot.px(AXIS_MAXIMUM), y2: baseline, stroke: colors.line, "stroke-width": 1 });
        [0, 100, 200, 300, 400, 500].forEach(function (tick) {
            plot.el("line", { x1: plot.px(tick), y1: baseline, x2: plot.px(tick), y2: baseline + 4, stroke: colors.line, "stroke-width": 1 });
            plot.text(plot.px(tick), baseline + 16, String(tick), { anchor: "middle", color: colors.muted, size: 11, mono: true });
        });
        plot.text(plot.width / 2, plot.height - 5, "monthly active users at resolution", { anchor: "middle", color: colors.muted, size: 11.5 });
        /* Amber segment: the gap between the true expectation and what the long price implies. */
        if (-distortion >= 0.05) {
            plot.el("line", { x1: plot.px(impliedEstimate), y1: baseline, x2: plot.px(EXPECTED_USERS), y2: baseline, stroke: colors.amber, "stroke-width": 4 });
        }
        plot.el("circle", { cx: plot.px(impliedEstimate), cy: baseline, r: 4.5, fill: colors.green });
        plot.el("circle", { cx: plot.px(EXPECTED_USERS), cy: baseline, r: 6.5, fill: "none", stroke: colors.strong, "stroke-width": 1.8 });

        var keyY = baseline + 37;
        plot.el("circle", { cx: 26, cy: keyY - 4, r: 5, fill: "none", stroke: colors.strong, "stroke-width": 1.8 });
        plot.text(36, keyY, "true expected users", { color: colors.ink, size: 11.5 });
        plot.el("circle", { cx: 176, cy: keyY - 4, r: 4.5, fill: colors.green });
        plot.text(186, keyY, "users implied by the long price", { color: colors.ink, size: 11.5 });

        var text;
        if (-distortion < 0.5) {
            text = "Bounds of " + LOWER_BOUND + " to " + upper + " hold nearly every outcome, so the long token's price of " + format.money(longPrice, 3) +
                " implies " + format.number(impliedEstimate, 1) + " users, almost exactly the true expectation of " + EXPECTED_USERS + ". The cost is collateral backing the whole range, " +
                format.percent(relativeCollateral) + " of what a 0 to 300 range locks for the same exposure.";
        } else {
            text = "With the upper bound at " + upper + ", the " + format.percent(chanceAboveUpper, chanceAboveUpper < 0.1 ? 1 : 0) +
                " of outcomes above it (red) all pay as if users were " + upper + ". The long token's price of " + format.money(longPrice, 3) + " implies " +
                format.number(impliedEstimate, 1) + " users, " + format.number(-distortion, 1) + " below the true expectation of " + EXPECTED_USERS +
                " (the amber segment), while the same exposure locks " + format.percent(relativeCollateral) + " of the collateral of a 0 to 300 range.";
            if (upper < REFERENCE_UPPER_BOUND) {
                text += " A market creator could set a low bound like this to bias a proposal's estimate downwards.";
            }
        }
        message.set(text);
        stats.set([
            { label: "true expected users", value: format.number(EXPECTED_USERS, 1) },
            { label: "implied by long price", value: format.number(impliedEstimate, 1), tone: "good" },
            { label: "distortion", value: format.number(distortion, 1), tone: -distortion >= 0.5 ? "warn" : "muted" },
            { label: "collateral vs 0-300 range", value: format.percent(relativeCollateral), tone: "accent" }
        ]);
    });

    figure.note("Model: outcomes are normally distributed around 200 users, and the long token pays (users - lower bound) / (upper bound - lower bound), held at $0 and $1 outside the bounds. Traders are assumed risk neutral, so the price is the expected payout. Collateral for the same exposure is proportional to the width of the range. The lower bound of 0 cuts off almost nothing at these settings.");
});
