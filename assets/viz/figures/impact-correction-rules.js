/* Post: actually-impact-futures. Idea: every forecast-error settlement rule is a gain (how much of a mispricing
   settlement corrects) and a split of that correction between the outcomes (which sets the noise). */
DistbitViz.register("impact-correction-rules", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var TRUE_IMPACT = 10000;

    figure.title("Each correction rule is a gain and a split");
    figure.lede("Further right corrects more of a mispricing. Lower carries less noise. Move the probability to see the rules separate.");

    var probability = figure.slider({
        id: "probability", label: "probability_a", min: 10, max: 90, step: 5, value: 90,
        format: function (value) { return value + "%"; }
    });
    var marketEstimate = figure.slider({
        id: "estimate", label: "market_impact_TWAP (true impact is $10,000)", min: 0, max: 20000, step: 1000, value: 5000,
        format: function (value) { return format.money(value); }
    });

    var plot = figure.plot({ width: 380, height: 270, margin: { top: 28, right: 22, bottom: 38, left: 46 }, label: "Gain against noise variance for four correction rules" });
    var table = figure.block("dv-scroll");
    var message = figure.message();

    function logScale(value) { return Math.log(value) / Math.LN10; }

    figure.draw(function () {
        var p = probability.value / 100;
        var estimate = marketEstimate.value;
        var rules = [
            { name: "Statewise", weightA: 1 / (1 - p), weightB: 1 / p, color: colors.amber },
            { name: "Reliability-weighted", weightA: 1 / p, weightB: 1 / (1 - p), color: colors.green },
            { name: "Unweighted", weightA: 1, weightB: 1, color: colors.pink },
            { name: "Scaled reliability", weightA: 2 * (1 - p), weightB: 2 * p, color: colors.cyan }
        ];
        rules.forEach(function (rule) {
            rule.gain = p * (1 - p) * (rule.weightA + rule.weightB);
            rule.noise = p * rule.weightA * rule.weightA + (1 - p) * rule.weightB * rule.weightB;
            rule.expected = estimate + rule.gain * (TRUE_IMPACT - estimate);
        });

        plot.clear();
        plot.domain([0, 1.08], [logScale(0.1), logScale(150)]);
        plot.axes({
            xTicks: [0, 0.25, 0.5, 0.75, 1],
            xFormat: function (tick) { return String(tick); },
            yTicks: [0.1, 0.3, 1, 3, 10, 30, 100].map(logScale),
            yFormat: function (tick) { return String(Number(Math.pow(10, tick).toPrecision(1))); },
            xLabel: "gain: share of a mispricing that settlement corrects",
            yLabel: "noise variance, in units of spot noise (log scale)"
        });
        /* Label the higher-noise rule of each gain pair above its dot and the lower one below. */
        [[rules[0], rules[1]], [rules[2], rules[3]]].forEach(function (pair) {
            var upper = pair[0].noise >= pair[1].noise ? pair[0] : pair[1];
            var lower = upper === pair[0] ? pair[1] : pair[0];
            var anchor = upper.gain > 0.7 ? "end" : "start";
            var dx = anchor === "end" ? -8 : 8;
            plot.dot(upper.gain, logScale(upper.noise), { color: upper.color, radius: 5 });
            plot.dot(lower.gain, logScale(lower.noise), { color: lower.color, radius: 5 });
            plot.label(upper.gain, logScale(upper.noise), upper.name, { anchor: anchor, dx: dx, dy: -7, color: upper.color, size: 12 });
            plot.label(lower.gain, logScale(lower.noise), lower.name, { anchor: anchor, dx: dx, dy: 16, color: lower.color, size: 12 });
        });

        table.textContent = "";
        var tableElement = DistbitViz.html("table", "dv-table");
        var header = DistbitViz.html("tr");
        ["rule (weights on A / B)", "gain", "noise", "expected settlement"].forEach(function (heading) {
            header.appendChild(DistbitViz.html("th", null, heading));
        });
        tableElement.appendChild(header);
        rules.forEach(function (rule) {
            var row = DistbitViz.html("tr");
            var nameCell = DistbitViz.html("td", null, rule.name);
            nameCell.style.color = rule.color;
            var weights = DistbitViz.html("div", null, format.number(rule.weightA, 2) + " / " + format.number(rule.weightB, 2));
            weights.style.color = colors.muted;
            nameCell.appendChild(weights);
            row.appendChild(nameCell);
            [format.number(rule.gain, 2), format.number(rule.noise, 2), format.money(rule.expected)].forEach(function (cell) {
                row.appendChild(DistbitViz.html("td", null, cell));
            });
            tableElement.appendChild(row);
        });
        table.appendChild(tableElement);

        var scaled = rules[3];
        var unweighted = rules[2];
        var text = "At " + probability.value + "%, the statewise and reliability-weighted rules both correct the whole mispricing, but statewise puts a weight of " +
            format.number(rules[0].weightA, 1) + " on outcome A and carries " + format.number(rules[0].noise / rules[1].noise, 1) + " times the noise. ";
        if (probability.value === 50) {
            text += "At 50% the unweighted rule and the scaled reliability split coincide.";
        } else {
            text += "The scaled reliability split has the unweighted rule's gain of " + format.number(unweighted.gain, 2) + " with " +
                format.percent(scaled.noise / unweighted.noise) + " of its noise.";
        }
        message.set(text);
    });

    figure.note("Noise is the variance that post-observation spot noise adds to settlement when both outcomes have equal residual noise and market_impact_TWAP is accurate. Expected settlement is market_impact_TWAP + gain · (true impact - market_impact_TWAP).");
});
