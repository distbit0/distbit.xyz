/* Post: the-different-types-of-futarchy. Idea: with a linear payout the market prices the expected KPI and approves
   a gamble with a 50% chance of losing every user; a payout that is steeper at low KPI values prices the certain
   outcome above the gamble's average, so the same market rejects it. */
DistbitViz.register("futarchy-types-risk-aversion", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var USERS_TODAY = 100;
    var USERS_IF_GAMBLE_WINS = 300;
    var USERS_IF_GAMBLE_LOSES = 0;
    var KPI_UPPER_BOUND = 300;
    var WIN_CHANCE = 0.5;

    figure.title("A curved payout makes the market reject a gamble that a linear payout approves");
    figure.lede("The proposal has a 50% chance of taking monthly active users from 100 to 0 and a 50% chance of tripling them. Bend the payout to add risk aversion.");

    var riskAversion = figure.slider({
        id: "aversion", label: "risk aversion built into the payout", min: 0, max: 80, step: 5, value: 0,
        format: function (value) { return value === 0 ? "0 (linear payout)" : format.number(value / 100, 2); }
    });

    figure.legend([
        { label: "payout per long token", color: colors.green },
        { label: "the gamble: 50% chance of each end", color: colors.amber, dash: true }
    ]);
    var plot = figure.plot({ width: 380, height: 250, label: "Payout per long token against monthly active users, with the gamble and the certain outcome marked" });
    var message = figure.message();
    var stats = figure.stats();

    function addOutline(textElement) {
        textElement.setAttribute("stroke", colors.panel);
        textElement.setAttribute("stroke-width", 3);
        textElement.setAttribute("paint-order", "stroke");
    }

    figure.draw(function () {
        var aversion = riskAversion.value / 100;
        function payout(users) { return Math.pow(users / KPI_UPPER_BOUND, 1 - aversion); }
        var priceIfRejected = payout(USERS_TODAY);
        var payoutIfWin = payout(USERS_IF_GAMBLE_WINS);
        var payoutIfLose = payout(USERS_IF_GAMBLE_LOSES);
        var priceIfAccepted = WIN_CHANCE * payoutIfWin + (1 - WIN_CHANCE) * payoutIfLose;
        var expectedUsersIfAccepted = WIN_CHANCE * USERS_IF_GAMBLE_WINS + (1 - WIN_CHANCE) * USERS_IF_GAMBLE_LOSES;
        var accepted = priceIfAccepted > priceIfRejected;
        /* Risk aversion at which the certain outcome pays exactly the gamble's average. */
        var breakEvenAversion = 1 - Math.log(priceIfAccepted) / Math.log(USERS_TODAY / KPI_UPPER_BOUND);

        plot.clear();
        plot.domain([0, KPI_UPPER_BOUND], [0, 1]);
        plot.axes({
            xTicks: [0, 100, 200, 300],
            yTicks: [0, 0.25, 0.5, 0.75, 1], yFormat: function (tick) { return format.money(tick, 2); },
            xLabel: "monthly active users at resolution", yLabel: "payout per long token"
        });
        plot.line(DistbitViz.range(0, KPI_UPPER_BOUND, 151).map(function (users) { return [users, payout(users)]; }), { color: colors.green, width: 2.5 });
        plot.line([[USERS_IF_GAMBLE_LOSES, payoutIfLose], [USERS_IF_GAMBLE_WINS, payoutIfWin]], { color: colors.amber, dash: "5 4", width: 1.8 });
        /* Guides from each price to the payout axis, so the two heights can be compared. */
        plot.line([[0, priceIfRejected], [USERS_TODAY, priceIfRejected]], { color: colors.cyan, dash: "2 3", width: 1 });
        plot.line([[0, priceIfAccepted], [expectedUsersIfAccepted, priceIfAccepted]], { color: colors.amber, dash: "2 3", width: 1 });
        plot.dot(USERS_IF_GAMBLE_LOSES, payoutIfLose, { color: colors.amber, radius: 4 });
        plot.dot(USERS_IF_GAMBLE_WINS, payoutIfWin, { color: colors.amber, radius: 4 });
        plot.dot(expectedUsersIfAccepted, priceIfAccepted, { color: colors.amber, radius: 5 });
        plot.dot(USERS_TODAY, priceIfRejected, { color: colors.cyan, radius: 5 });
        addOutline(plot.label(expectedUsersIfAccepted, priceIfAccepted, "if accepted: " + format.money(priceIfAccepted, 2), {
            anchor: "start", dx: 9, dy: 15, color: colors.amber, size: 12
        }));
        addOutline(plot.label(USERS_TODAY, priceIfRejected, "if rejected: " + format.money(priceIfRejected, 2), {
            anchor: "end", dx: -8, dy: -8, color: colors.cyan, size: 12
        }));

        var text;
        if (aversion === 0) {
            text = "With a linear payout the long token is priced at " + format.money(priceIfAccepted, 2) + " if the proposal is accepted, the average of " +
                format.money(payoutIfLose) + " and " + format.money(payoutIfWin) + ", and at " + format.money(priceIfRejected, 2) +
                " if it is rejected, since 100 of 300 users is certain. The accepted price is higher, so the market approves the gamble, as a futarchy that looks only at expected value would.";
        } else if (accepted) {
            text = "With this payout the certain 100 users pay " + format.money(priceIfRejected, 2) + " per long token. The gamble still averages " +
                format.money(priceIfAccepted, 2) + ", so the market still approves it. The decision flips at a risk aversion of about " +
                format.number(breakEvenAversion, 2) + ".";
        } else {
            text = "With this payout the certain 100 users pay " + format.money(priceIfRejected, 2) + " per long token, more than the " +
                format.money(priceIfAccepted, 2) + " average of the gamble's two outcomes. The market now rejects the proposal, although it raises expected users by 50%.";
        }
        message.set(text);
        stats.set([
            { label: "long price if accepted", value: format.money(priceIfAccepted, 2), tone: "warn" },
            { label: "long price if rejected", value: format.money(priceIfRejected, 2), tone: "accent" },
            { label: "the market's decision", value: accepted ? "accept" : "reject" }
        ]);
    });

    figure.note("Payout per long token = (users / 300) ^ (1 - risk aversion), on a KPI range of 0 to 300 users with 100 users today. Traders are assumed to be risk neutral, so each price is the expected payout. This curve is one example; any payout that is steeper at low KPI values has the same effect.");
});
