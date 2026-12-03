/* Post: implications-of-mind-evolution-vs-idea-evolution. Idea: how fast and how far an improvement spreads depends
   on identification, replication reach and copying accuracy together; lossy copies cap the spread and can end it,
   lossless copies cannot. */
DistbitViz.register("mind-evolution-spread", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var STARTING_SHARE = 0.01;
    var ROUNDS = 100;

    figure.title("Lossy copies cap how far an improvement spreads");
    figure.lede("A population holds 100 versions of a mind, or of an idea, and one has an improvement. Each round, pairs are compared and the one judged better is copied over other versions. The sliders are the post's first three factors.");

    var identification = figure.slider({
        id: "identify", label: "1. chance the better version is identified", min: 50, max: 100, step: 5, value: 80,
        format: function (value) { return value + "%"; }
    });
    var replicationReach = figure.slider({
        id: "reach", label: "2. share of the population a round of copying reaches", min: 5, max: 100, step: 5, value: 25,
        format: function (value) { return value + "%"; }
    });
    var copyFidelity = figure.slider({
        id: "fidelity", label: "3. chance a copy keeps the improvement", min: 50, max: 100, step: 5, value: 80,
        format: function (value) { return value + "%"; }
    });

    figure.legend([
        { label: "with these settings", color: colors.green },
        { label: "copied as bits: lossless, reaches everyone", color: colors.cyan, dash: true }
    ]);
    var plot = figure.plot({ width: 380, height: 250, label: "Share of the population that has the improvement, by round" });
    var message = figure.message();
    var stats = figure.stats();

    /* Expected share with the improvement after each round. For each copy, two versions are drawn at random and the
       one judged better is the source; the copy keeps the improvement with the given fidelity. */
    function simulate(identifyChance, reachShare, fidelity) {
        var share = STARTING_SHARE;
        var shares = [share];
        for (var round = 1; round <= ROUNDS; round += 1) {
            var sourceHasImprovement = share * share + 2 * share * (1 - share) * identifyChance;
            share = (1 - reachShare) * share + reachShare * fidelity * sourceHasImprovement;
            shares.push(share);
        }
        return shares;
    }

    function firstRoundAtOrAbove(shares, level) {
        for (var round = 0; round < shares.length; round += 1) {
            if (shares[round] >= level) { return round; }
        }
        return null;
    }

    function toPoints(shares) {
        return shares.map(function (share, round) { return [round, share]; });
    }

    figure.draw(function () {
        var identifyChance = identification.value / 100;
        var reachShare = replicationReach.value / 100;
        var fidelity = copyFidelity.value / 100;
        var copiesAdvantage = 2 * identifyChance;
        var growthProduct = copiesAdvantage * fidelity;
        /* Integer comparison so that a product of exactly 1 is not misread through rounding. */
        var spreads = 2 * identification.value * copyFidelity.value > 10000;
        var lossless = copyFidelity.value === 100;
        var ceiling = !spreads ? 0 : (lossless ? 1 : (copiesAdvantage - 1 / fidelity) / (copiesAdvantage - 1));

        var shares = simulate(identifyChance, reachShare, fidelity);
        var bitCopyShares = simulate(identifyChance, 1, 1);
        var finalShare = shares[ROUNDS];

        plot.clear();
        plot.domain([0, ROUNDS], [0, 1]);
        plot.axes({
            xTicks: [0, 25, 50, 75, 100],
            yTicks: [0, 0.25, 0.5, 0.75, 1], yFormat: function (tick) { return format.percent(tick); },
            xLabel: "rounds of comparing and copying", yLabel: "share of the population with the improvement"
        });
        if (spreads && !lossless) {
            plot.hline(ceiling, { color: colors.amber, dash: "2 4" });
            plot.label(ROUNDS, ceiling, "ceiling " + format.percent(ceiling), { anchor: "end", dx: -2, dy: -6, color: colors.amber, size: 11.5 });
        }
        plot.line(toPoints(shares), { color: colors.green, width: 2.5 });
        plot.line(toPoints(bitCopyShares), { color: colors.cyan, width: 1.8, dash: "5 4" });

        var advantageText = format.number(copiesAdvantage, 1);
        var productText = format.number(growthProduct, 2);
        var text;
        if (identification.value === 50) {
            text = "Comparisons pick the better version no more often than chance, so the improvement is copied no more often than any other version. " +
                (lossless ? "It stays at 1% of the population." : "Copies also lose it " + (100 - copyFidelity.value) + "% of the time, so it dies out.");
        } else {
            text = "While the improvement is rare, a version that has it is copied " + advantageText + " times as often as an average version (2 × " +
                identification.value + "%), and " + copyFidelity.value + "% of those copies keep it. " + advantageText + " × " + copyFidelity.value + "% = " + productText;
            if (!spreads) {
                text += ", which is not above 1, so the improvement is lost at least as fast as it is selected and does not spread.";
            } else if (lossless) {
                var roundAtNinety = firstRoundAtOrAbove(shares, 0.9);
                text += ", above 1, so it spreads. Copies are lossless, so nothing stops it short of the whole population. " +
                    (roundAtNinety === null ? "It is at " + format.percent(finalShare) + " after " + ROUNDS + " rounds and still rising."
                        : "It passes 90% in round " + roundAtNinety + ".");
            } else {
                text += ", above 1, so it spreads. It stops at " + format.percent(ceiling) + " of the population, where copies that lose it offset selection for it. After " +
                    ROUNDS + " rounds it is at " + format.percent(finalShare) + ".";
            }
        }
        message.set(text);
        stats.set([
            { label: "advantage × accuracy, must exceed 1", value: productText, tone: spreads ? "good" : "bad" },
            { label: "ceiling", value: !spreads ? (identification.value === 50 && lossless ? "stays at 1%" : "dies out") : (lossless ? "none" : format.percent(ceiling)), tone: !spreads ? "bad" : (lossless ? "good" : "warn") },
            { label: "share after " + ROUNDS + " rounds", value: format.percent(finalShare, finalShare < 0.1 ? 1 : 0) }
        ]);
    });

    figure.note("Model: a population of fixed size. Each copy is made from whichever of two randomly drawn versions is judged better, and overwrites a random version. A copy that loses the improvement is an ordinary version. The curves show the expected share in a large population. The dashed curve keeps slider 1 and sets sliders 2 and 3 to 100%. The post's fourth factor, how targeted variation is, is left out.");
});
