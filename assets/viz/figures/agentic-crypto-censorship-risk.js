/* Post: crypto-is-well-suited-to-agentic-ais. Idea: an agent that must keep paying to stay alive is very likely to be
   cut off eventually by even a small monthly chance of censorship, and is cut off at once without an identity. */
DistbitViz.register("agentic-crypto-censorship-risk", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var MONTHS = 120;

    figure.title("A small monthly chance of censorship adds up to a likely cut-off");
    figure.lede("An agent that lives independently has to keep paying for what it runs on. Set the chance that, in any one month, a state has its fiat account frozen or its payments blocked.");

    var monthlyRisk = figure.slider({
        id: "risk", label: "chance of censorship in any one month", min: 0, max: 10, step: 0.5, value: 2,
        format: function (value) { return value + "%"; }
    });
    var hasAccount = figure.toggle({ id: "identity", label: "the agent has a fiat account, opened with a human's identity", value: true });

    figure.legend([
        { label: "fiat account", color: colors.amber },
        { label: "non-state money", color: colors.green, dash: true }
    ]);
    var plot = figure.plot({ width: 380, height: 240, label: "Chance the agent can still make payments, by month" });
    var message = figure.message();
    var stats = figure.stats();

    function percentText(share) {
        return format.percent(share, share > 0 && share < 0.1 ? 1 : 0);
    }

    figure.draw(function () {
        var risk = monthlyRisk.value / 100;
        var accountOpen = hasAccount.value;
        function stillPaying(month) { return accountOpen ? Math.pow(1 - risk, month) : 0; }
        var afterOneYear = stillPaying(12);
        var afterFiveYears = stillPaying(60);
        var halfCutOffMonth = risk > 0 ? Math.ceil(Math.log(0.5) / Math.log(1 - risk)) : null;

        plot.clear();
        plot.domain([0, MONTHS], [0, 1]);
        plot.axes({
            xTicks: [0, 24, 48, 72, 96, 120], xFormat: function (tick) { return String(tick / 12); },
            yTicks: [0, 0.25, 0.5, 0.75, 1], yFormat: function (tick) { return format.percent(tick); },
            xLabel: "years the agent has been running", yLabel: "chance the agent can still make payments"
        });
        var fiatCurve = [];
        for (var month = 0; month <= MONTHS; month += 1) { fiatCurve.push([month, stillPaying(month)]); }
        plot.line(fiatCurve, { color: colors.amber, width: 2.5 });
        plot.line([[0, 1], [MONTHS, 1]], { color: colors.green, width: 2, dash: "5 4" });
        if (accountOpen && risk > 0) {
            [[12, afterOneYear], [60, afterFiveYears]].forEach(function (point) {
                plot.dot(point[0], point[1], { color: colors.amber, radius: 4 });
                plot.label(point[0], point[1], percentText(point[1]), { dx: 7, dy: point[1] > 0.85 ? 16 : -7, color: colors.amber, size: 11.5, mono: true });
            });
        }

        var text;
        if (!accountOpen) {
            text = "Most fiat networks assume every user has a government-issued identity. Without one the agent cannot open an account, so it cannot make even its first payment.";
        } else if (risk === 0) {
            text = "With no chance of censorship, a fiat account serves the agent as well as non-state money. The post's argument is that the chance is not zero for an agent governments want to restrict.";
        } else {
            text = "With a " + monthlyRisk.value + "% chance of censorship each month, the agent has a " + percentText(afterOneYear) +
                " chance of still being able to pay after one year and " + percentText(afterFiveYears) + " after five. Half of such agents are cut off within " +
                halfCutOffMonth + " months. Money that no state can censor has no such decay.";
        }
        message.set(text);
        stats.set([
            { label: "can still pay after 1 year", value: percentText(afterOneYear), tone: "warn" },
            { label: "after 5 years", value: percentText(afterFiveYears), tone: "warn" },
            { label: "half are cut off within", value: !accountOpen ? "the start" : (halfCutOffMonth === null ? "never" : halfCutOffMonth + " months"), tone: "bad" }
        ]);
    });

    figure.note("Model: the same independent chance every month, and the first freeze is final, because a \"black market person\" cannot appeal or open another account. The non-state line assumes a network where no party can block a valid payment and an asset that no issuer can freeze.");
});
