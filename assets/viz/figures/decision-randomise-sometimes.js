/* Post: decision-market-challenges. Idea: cancelling the market most of the time and multiplying rewards keeps a
   share's expected value but turns it into a long shot, so a Kelly trader stakes far less; the rarer the random
   selection, the more often decisions follow score(action) and the smaller each trader's optimal bet. */
DistbitViz.register("decision-randomise-sometimes", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var SHARE_PRICE = 0.5;
    var TRADER_BELIEF = 0.6;

    /* Kelly stake, as a share of bankroll, on a share that is worthless when the market is cancelled and pays
       1 / chance times its $1 or $0 result when the market resolves. */
    function kellyStake(chance) {
        return chance * (TRADER_BELIEF - SHARE_PRICE) / (1 - chance * SHARE_PRICE);
    }
    var stakeIfAlwaysResolved = kellyStake(1);
    function relativeStake(chance) {
        return kellyStake(chance) / stakeIfAlwaysResolved;
    }

    figure.title("Rarer random selection means smaller optimal bets");
    figure.lede("Set how often an action is chosen at random. The rest of the time the market is cancelled and the decision follows score(action).");

    var randomChance = figure.slider({
        id: "chance", label: "chance of random selection", min: 5, max: 100, step: 5, value: 10,
        format: function (value) { return value + "%"; }
    });

    figure.legend([
        { label: "decisions that follow score(action)", color: colors.cyan, dash: true },
        { label: "trader's optimal stake, relative to a market that always resolves", color: colors.green }
    ]);
    var plot = figure.plot({ width: 380, height: 236, label: "Share of decisions that follow the market and the trader's optimal stake, by chance of random selection" });
    var message = figure.message();
    var stats = figure.stats();

    figure.draw(function () {
        var chance = randomChance.value / 100;
        var rewardMultiplier = 1 / chance;
        var followShare = 1 - chance;
        var stake = kellyStake(chance);
        var relative = relativeStake(chance);

        plot.clear();
        plot.domain([0, 1], [0, 1]);
        var percentTick = function (tick) { return Math.round(tick * 100) + "%"; };
        plot.axes({
            xTicks: [0, 0.25, 0.5, 0.75, 1], xFormat: percentTick,
            yTicks: [0, 0.25, 0.5, 0.75, 1], yFormat: percentTick,
            xLabel: "chance of random selection"
        });
        plot.line([[0, 1], [1, 0]], { color: colors.cyan, dash: "5 4", width: 2 });
        plot.line(DistbitViz.range(0, 1, 101).map(function (value) { return [value, relativeStake(value)]; }), { color: colors.green, width: 2.5 });
        plot.vline(chance, { color: colors.faint });
        plot.dot(chance, followShare, { color: colors.cyan, radius: 4.5 });
        plot.dot(chance, relative, { color: colors.green, radius: 4.5 });
        var anchor = chance > 0.8 ? "end" : "start";
        var offsetX = anchor === "end" ? -8 : 8;
        /* Both value labels sit above their dots, clear of the axis; where the dots are close the lower label drops
           below its dot. A panel-coloured outline keeps the text readable where a line passes behind it. */
        var followAbove = followShare >= relative;
        var dotsAreClose = Math.abs(followShare - relative) < 0.15;
        var lowerOffsetY = dotsAreClose ? 16 : -8;
        [
            plot.label(chance, followShare, format.percent(followShare), { anchor: anchor, dx: offsetX, dy: followAbove ? -8 : lowerOffsetY, color: colors.cyan, size: 12, mono: true }),
            plot.label(chance, relative, format.percent(relative, chance === 1 ? 0 : 1), { anchor: anchor, dx: offsetX, dy: followAbove ? lowerOffsetY : -8, color: colors.green, size: 12, mono: true })
        ].forEach(function (valueLabel) {
            valueLabel.setAttribute("stroke", colors.panel);
            valueLabel.setAttribute("stroke-width", 3);
            valueLabel.setAttribute("paint-order", "stroke");
        });

        var text;
        if (chance === 1) {
            text = "Every action is chosen at random. No market is cancelled, so the trader stakes the full " + format.percent(stake) +
                " of their bankroll, but score(action) is never used to choose an action.";
        } else {
            var timesSmaller = 1 / relative;
            text = "With a " + randomChance.value + "% chance of random selection, the decision follows score(action) " + format.percent(followShare) +
                " of the time. A share bought for " + format.money(SHARE_PRICE, 2) + " is worthless " + format.percent(followShare) +
                " of the time and pays " + format.number(rewardMultiplier, Number.isInteger(rewardMultiplier) ? 0 : 1) +
                " times as much the rest, so its expected value is unchanged but its variance is higher. A Kelly trader who believes it is worth " +
                format.money(TRADER_BELIEF, 2) + " stakes " + format.percent(stake, 1) + " of their bankroll, against " + format.percent(stakeIfAlwaysResolved) +
                " in a market that always resolves: " + format.number(timesSmaller, timesSmaller >= 10 ? 0 : 1) + " times less capital correcting the same mispricing.";
        }
        message.set(text);
        stats.set([
            { label: "reward multiplier", value: format.number(rewardMultiplier, Number.isInteger(rewardMultiplier) ? 0 : 1) + "x" },
            { label: "decisions that follow the market", value: format.percent(followShare), tone: "accent" },
            { label: "optimal stake (Kelly)", value: format.percent(stake, chance === 1 ? 0 : 1), tone: "good" },
            { label: "relative to always resolving", value: format.percent(relative, chance === 1 ? 0 : 1), tone: "good" }
        ]);
    });

    figure.note("Model: one illustrative trade. A share pays $1 or $0 and trades at $0.50, and the trader believes it is worth $0.60 (the post's shares are scalar; two outcomes keep the Kelly formula simple). As in the post, a cancelled market leaves shares worth $0 and a resolved one multiplies payouts by 1 / chance. Kelly stake = chance × (belief - price) / (1 - chance × price). The stake relative to an always-resolving market does not depend on the trader's belief.");
});
