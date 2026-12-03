/* Post: decision-market-challenges. Idea: a yes share pays only in the cases where the action is taken, and the
   decision rule takes the action only when the news turned out well, so news expected before the decision lifts
   score(action) above the unbiased estimate, and more expected news lifts it further. */
DistbitViz.register("decision-selection-bias", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var THRESHOLD = 1.05;
    var SCORE_MINIMUM = 0.7;
    var SCORE_MAXIMUM = 1.4;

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
    /* Chance that a standard normal value is above standardScore. */
    function normalUpperTail(standardScore) {
        return 0.5 * complementaryError(standardScore / Math.SQRT2);
    }
    function scoreText(value, digits) {
        return format.number(value, digits === undefined ? 2 : digits);
    }
    function chanceText(chance) {
        if (chance === 0) { return "0%"; }
        if (chance === 1) { return "100%"; }
        if (chance < 0.001) { return "less than 0.1%"; }
        if (chance > 0.999) { return "more than 99.9%"; }
        return format.percent(chance, chance < 0.1 || chance > 0.9 ? 1 : 0);
    }

    figure.title("Expected news lifts score(action) above the unbiased estimate");
    figure.lede("The decision rule takes the action only if its final score reaches 1.05. Change how much news is expected before the decision, starting from none.");

    var newsSpread = figure.slider({
        id: "news", label: "news expected before the decision (spread of the final score)", min: 0, max: 10, step: 1, value: 5,
        format: function (value) { return value === 0 ? "none" : "±" + scoreText(value / 100); }
    });
    var unbiasedEstimate = figure.slider({
        id: "estimate", label: "unbiased estimate of the score today", min: 95, max: 115, step: 1, value: 100,
        format: function (value) { return scoreText(value / 100); }
    });

    var plot = figure.plot({
        width: 380, height: 232, margin: { top: 34, right: 14, bottom: 60, left: 14 },
        label: "Spread of the final score, the part where the action is taken, and the score before the news"
    });
    var message = figure.message();
    var stats = figure.stats();

    figure.draw(function () {
        var mean = unbiasedEstimate.value / 100;
        var spread = newsSpread.value / 100;
        var chanceTaken;
        var scoreBeforeNews = null;
        if (spread === 0) {
            chanceTaken = mean >= THRESHOLD ? 1 : 0;
            if (chanceTaken === 1) { scoreBeforeNews = mean; }
        } else {
            var thresholdScore = (THRESHOLD - mean) / spread;
            chanceTaken = normalUpperTail(thresholdScore);
            /* Mean of a normal value given that it is above the threshold. */
            scoreBeforeNews = mean + spread * normalDensity(thresholdScore) / chanceTaken;
        }
        var bias = scoreBeforeNews === null ? null : scoreBeforeNews - mean;

        plot.clear();
        plot.domain([SCORE_MINIMUM, SCORE_MAXIMUM], [0, 1]);
        var baseline = plot.py(0);
        var top = plot.py(1);
        plot.el("line", { x1: plot.px(SCORE_MINIMUM), y1: baseline, x2: plot.px(SCORE_MAXIMUM), y2: baseline, stroke: colors.line, "stroke-width": 1 });
        [0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.3, 1.4].forEach(function (tick) {
            plot.el("line", { x1: plot.px(tick), y1: baseline, x2: plot.px(tick), y2: baseline + 4, stroke: colors.line, "stroke-width": 1 });
            plot.text(plot.px(tick), baseline + 16, scoreText(tick, 1), { anchor: "middle", color: colors.muted, size: 11, mono: true });
        });
        plot.text(plot.width / 2, plot.height - 5, "final score(action), once the news is out", { anchor: "middle", color: colors.muted, size: 11.5 });

        if (spread === 0) {
            plot.el("line", {
                x1: plot.px(mean), y1: baseline, x2: plot.px(mean), y2: top,
                stroke: chanceTaken === 1 ? colors.green : colors.muted, "stroke-width": 3
            });
        } else {
            var heightAt = function (score) {
                var standardScore = (score - mean) / spread;
                return Math.exp(-0.5 * standardScore * standardScore);
            };
            var takenScores = DistbitViz.range(THRESHOLD, SCORE_MAXIMUM, 71);
            plot.area(takenScores.map(function (score) { return [score, heightAt(score)]; }), 0, { color: colors.green, opacity: 0.3 });
            var allScores = DistbitViz.range(SCORE_MINIMUM, SCORE_MAXIMUM, 211);
            plot.line(allScores.map(function (score) { return [score, heightAt(score)]; }), { color: colors.ink, width: 1.6 });
        }

        plot.el("line", {
            x1: plot.px(THRESHOLD), y1: 17, x2: plot.px(THRESHOLD), y2: baseline,
            stroke: colors.muted, "stroke-width": 1.2, "stroke-dasharray": "4 4"
        });
        plot.text(plot.px(THRESHOLD), 12, "threshold " + scoreText(THRESHOLD), { anchor: "middle", color: colors.muted, size: 11.5 });
        plot.text(plot.px(SCORE_MINIMUM) + 2, 28, "not taken " + chanceText(1 - chanceTaken), { anchor: "start", color: colors.muted, size: 11.5 });
        plot.text(plot.px(SCORE_MAXIMUM) - 2, 28, "taken " + chanceText(chanceTaken), { anchor: "end", color: colors.green, size: 11.5 });

        /* The bias: an amber segment along the axis from the unbiased estimate to the score before the news. */
        if (bias !== null && bias > 0) {
            plot.el("line", {
                x1: plot.px(mean), y1: baseline, x2: plot.px(Math.min(scoreBeforeNews, SCORE_MAXIMUM)), y2: baseline,
                stroke: colors.amber, "stroke-width": 4
            });
        }
        if (scoreBeforeNews !== null) {
            plot.el("circle", { cx: plot.px(Math.min(scoreBeforeNews, SCORE_MAXIMUM)), cy: baseline, r: 4.5, fill: colors.green });
        }
        plot.el("circle", { cx: plot.px(mean), cy: baseline, r: 6.5, fill: "none", stroke: colors.strong, "stroke-width": 1.8 });

        var keyY = baseline + 37;
        plot.el("circle", { cx: 26, cy: keyY - 4, r: 5, fill: "none", stroke: colors.strong, "stroke-width": 1.8 });
        plot.text(36, keyY, "unbiased estimate", { color: colors.ink, size: 11.5 });
        plot.el("circle", { cx: 176, cy: keyY - 4, r: 4.5, fill: colors.green });
        plot.text(186, keyY, "score(action) before the news", { color: colors.ink, size: 11.5 });

        var text;
        if (spread === 0 && chanceTaken === 1) {
            text = "With no news expected, the final score is certain to be " + scoreText(mean) + ", which meets the threshold, so the action is taken whatever happens. " +
                "Nothing links the chance of it being taken to how well it turns out, and score(action) equals the unbiased estimate.";
        } else if (spread === 0) {
            text = "With no news expected, the final score is certain to be " + scoreText(mean) + ", below the threshold. The action is never taken, the yes share never pays, " +
                "and there is no score to bias. Add some expected news.";
        } else {
            text = "The action is taken only if the news leaves the final score at " + scoreText(THRESHOLD) + " or above, which has a chance of " +
                chanceText(chanceTaken) + ". The yes share pays only in those cases, so before the news it is priced at their average, " + scoreText(scoreBeforeNews, 3) +
                ". That is " + scoreText(bias, 3) + " above the unbiased estimate of " + scoreText(mean) + " (the amber segment).";
            if (chanceTaken > 0.9) {
                text += " Because the action is taken in nearly every case, few cases are left out of the price and the bias is small.";
            } else {
                text += " More expected news widens the gap.";
            }
        }
        message.set(text);
        stats.set([
            { label: "unbiased estimate", value: scoreText(mean, 3) },
            { label: "score before the news", value: scoreBeforeNews === null ? "not defined" : scoreText(scoreBeforeNews, 3), tone: scoreBeforeNews === null ? "muted" : "good" },
            { label: "bias", value: bias === null ? "not defined" : (bias > 0 ? "+" : "") + scoreText(bias, 3), tone: bias ? "warn" : "muted" },
            { label: "chance action is taken", value: chanceText(chanceTaken) }
        ]);
    });

    figure.note("Model: the news shifts the final score by a normally distributed amount whose standard deviation is the slider value, and the decision rule takes the action if the final score is at least 1.05. A score of 1.05 means the metric is expected to be 5% higher with the action than without it. The score before the news is the average final score over the cases where the action is taken. The scores of other actions, time-averaged prices and news that arrives after the decision are left out.");
});
