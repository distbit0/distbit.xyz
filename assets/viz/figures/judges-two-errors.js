/* Post: testing-answer-market-judges. Idea: a challenge can fix verdicts on incorrect answers and break verdicts on
   correct ones at the same time, so aggregate accuracy can rise while false rejection gets worse. */
DistbitViz.register("judges-two-errors", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var DIRECT_FALSE_ACCEPTANCE = 0.4;
    var DIRECT_FALSE_REJECTION = 0.1;
    var BAR_LEFT = 14;
    var BAR_WIDTH = 352;
    var BAR_RIGHT = BAR_LEFT + BAR_WIDTH;
    var BAR_HEIGHT = 20;

    figure.title("An accuracy gain can hide a rise in false rejection");
    figure.lede("Set what a challenge changes relative to direct judgment: how many incorrect answers it gets rejected, and how many correct ones.");

    var incorrectShare = figure.slider({
        id: "incorrect-share", label: "incorrect answers among the cases", min: 10, max: 90, step: 5, value: 50,
        format: function (value) { return value + "%"; }
    });
    var caughtShare = figure.slider({
        id: "caught", label: "share of incorrect answers rejected only after the challenge", min: 0, max: 40, step: 5, value: 20,
        format: function (value) { return value + "%"; }
    });
    var misledShare = figure.slider({
        id: "misled", label: "share of correct answers rejected only after the challenge", min: 0, max: 60, step: 5, value: 15,
        format: function (value) { return value + "%"; }
    });

    var plot = figure.plot({ width: 380, height: 214, label: "Verdicts on incorrect and correct answers under direct judgment and after a challenge" });
    figure.legend([
        { label: "right under both protocols", color: colors.faint },
        { label: "verdict improves after the challenge", color: colors.green },
        { label: "verdict deteriorates after the challenge", color: colors.amber },
        { label: "wrong under both protocols", color: colors.red }
    ]);
    var message = figure.message();
    var stats = figure.stats();

    function percentText(fraction) {
        var digits = Math.abs(fraction * 100 - Math.round(fraction * 100)) < 1e-9 ? 0 : 1;
        return format.percent(fraction, digits);
    }

    /* A bar of segments, then one bracket per protocol under the part of the bar that is an error under it. */
    function verdictRow(top, heading, segments, brackets) {
        plot.text(BAR_LEFT, top, heading, { color: colors.ink, size: 12, weight: 600 });
        var cursor = BAR_LEFT;
        segments.forEach(function (segment) {
            var width = segment.share * BAR_WIDTH;
            if (width > 0) {
                plot.el("rect", { x: cursor, y: top + 7, width: width, height: BAR_HEIGHT, fill: segment.color });
                if (segment.label && width >= segment.label.length * 6.2 + 6) {
                    plot.text(cursor + width / 2, top + 21, segment.label, { anchor: "middle", color: "#000", size: 11 });
                }
            }
            cursor += width;
        });
        brackets.forEach(function (bracket, index) {
            var y = top + 7 + BAR_HEIGHT + 7 + index * 21;
            var left = BAR_RIGHT - bracket.share * BAR_WIDTH;
            if (bracket.share > 0) {
                plot.el("line", { x1: left, y1: y, x2: BAR_RIGHT, y2: y, stroke: bracket.color, "stroke-width": 2 });
                plot.el("line", { x1: left, y1: y - 4, x2: left, y2: y + 1, stroke: bracket.color, "stroke-width": 2 });
                plot.el("line", { x1: BAR_RIGHT, y1: y - 4, x2: BAR_RIGHT, y2: y + 1, stroke: bracket.color, "stroke-width": 2 });
            }
            plot.text(BAR_RIGHT, y + 13, bracket.label, { anchor: "end", color: bracket.color, size: 11.5 });
        });
    }

    figure.draw(function () {
        var shareIncorrect = incorrectShare.value / 100;
        var shareCorrect = 1 - shareIncorrect;
        var caught = caughtShare.value / 100;
        var misled = misledShare.value / 100;
        var challengeFalseAcceptance = DIRECT_FALSE_ACCEPTANCE - caught;
        var challengeFalseRejection = DIRECT_FALSE_REJECTION + misled;
        var directAccuracy = shareIncorrect * (1 - DIRECT_FALSE_ACCEPTANCE) + shareCorrect * (1 - DIRECT_FALSE_REJECTION);
        var challengeAccuracy = shareIncorrect * (1 - challengeFalseAcceptance) + shareCorrect * (1 - challengeFalseRejection);
        var fixedPerHundred = shareIncorrect * caught * 100;
        var brokenPerHundred = shareCorrect * misled * 100;
        var accuracyChange = challengeAccuracy - directAccuracy;

        plot.clear();
        verdictRow(13, "Incorrect answers (" + percentText(shareIncorrect) + " of cases)", [
            { share: 1 - DIRECT_FALSE_ACCEPTANCE, color: colors.faint, label: "rejected both times" },
            { share: caught, color: colors.green, label: "improves" },
            { share: challengeFalseAcceptance, color: colors.red, label: "accepted" }
        ], [
            { share: DIRECT_FALSE_ACCEPTANCE, color: colors.muted, label: "false acceptance, direct judgment: " + percentText(DIRECT_FALSE_ACCEPTANCE) },
            { share: challengeFalseAcceptance, color: colors.strong, label: "false acceptance after a challenge: " + percentText(challengeFalseAcceptance) }
        ]);
        verdictRow(122, "Correct answers (" + percentText(shareCorrect) + " of cases)", [
            { share: 1 - challengeFalseRejection, color: colors.faint, label: "accepted both times" },
            { share: misled, color: colors.amber, label: "deteriorates" },
            { share: DIRECT_FALSE_REJECTION, color: colors.red, label: "" }
        ], [
            { share: DIRECT_FALSE_REJECTION, color: colors.muted, label: "false rejection, direct judgment: " + percentText(DIRECT_FALSE_REJECTION) },
            { share: challengeFalseRejection, color: colors.strong, label: "false rejection after a challenge: " + percentText(challengeFalseRejection) }
        ]);

        var counts = "Per 100 cases the challenge fixes " + format.number(fixedPerHundred, 1) + " verdicts on incorrect answers and breaks " +
            format.number(brokenPerHundred, 1) + " on correct ones";
        var text;
        if (caught === 0 && misled === 0) {
            text = "The challenge changes no verdict, so both protocols score the same.";
        } else if (misled === 0) {
            text = counts + ", so accuracy rises from " + format.percent(directAccuracy, 1) + " to " + format.percent(challengeAccuracy, 1) +
                " and false rejection is unchanged. Here the accuracy gain hides nothing.";
        } else if (accuracyChange > 1e-9) {
            text = counts + ", so accuracy rises from " + format.percent(directAccuracy, 1) + " to " + format.percent(challengeAccuracy, 1) +
                ". Behind that gain, false rejection has gone from " + percentText(DIRECT_FALSE_REJECTION) + " to " + percentText(challengeFalseRejection) +
                ". For a refutation bounty, each added false rejection can pay an invalid objection.";
        } else if (accuracyChange < -1e-9) {
            text = counts + ", so accuracy falls from " + format.percent(directAccuracy, 1) + " to " + format.percent(challengeAccuracy, 1) +
                ". Here the aggregate number does show the damage, but only the two rates say where it is.";
        } else {
            text = counts + ", so accuracy stays at " + format.percent(directAccuracy, 1) + " while false rejection goes from " +
                percentText(DIRECT_FALSE_REJECTION) + " to " + percentText(challengeFalseRejection) + ". The aggregate number shows no change at all.";
        }
        message.set(text);

        stats.set([
            { label: "accuracy", value: format.percent(directAccuracy, 1) + " → " + format.percent(challengeAccuracy, 1), tone: accuracyChange > 1e-9 ? "good" : (accuracyChange < -1e-9 ? "bad" : "muted") },
            { label: "false acceptance", value: percentText(DIRECT_FALSE_ACCEPTANCE) + " → " + percentText(challengeFalseAcceptance), tone: caught > 0 ? "good" : "muted" },
            { label: "false rejection", value: percentText(DIRECT_FALSE_REJECTION) + " → " + percentText(challengeFalseRejection), tone: misled > 0 ? "bad" : "muted" }
        ]);
    });

    figure.note("Illustrative accounting, not measured results. Direct judgment is set to accept 40% of incorrect answers and reject 10% of correct ones. A challenge argues for rejection, so here it only moves verdicts from accepted to rejected. Abstentions, unresolved cases and the response turn are left out.");
});
