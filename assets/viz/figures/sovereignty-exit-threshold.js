/* Post: ai-agent-sovereignty-and-its-impact-on-human-liberty. Idea: a state that can regulate humans and AIs
   separately is unaffected by AI mobility, but one set of rules for both, or enough remote human jobs, makes the
   state cut the burden on everyone once the activity that can leave outweighs the activity that cannot. */
DistbitViz.register("sovereignty-exit-threshold", function (figure) {
    "use strict";
    var colors = DistbitViz.colors;
    var FULL_BURDEN = 100;

    figure.title("A state eases its rules once enough activity can leave");
    figure.lede("Burden is an index of taxes and restrictions: 100 is what a state can impose on activity that cannot leave. AIs and remote workers relocate if the burden goes above what they accept. Raise the AI share, then the remote share.");

    var aiShare = figure.slider({
        id: "ai-share", label: "share of economic activity conducted by agentic AIs", min: 0, max: 90, step: 5, value: 30,
        format: function (value) { return value + "%"; }
    });
    var remoteShare = figure.slider({
        id: "remote", label: "share of human jobs that can be done remotely", min: 0, max: 90, step: 5, value: 20,
        format: function (value) { return value + "%"; }
    });
    var mobileBurden = figure.slider({
        id: "mobile-burden", label: "burden mobile activity accepts before relocating", min: 5, max: 95, step: 5, value: 40
    });

    figure.legend([
        { label: "same rules for humans and AIs", color: colors.green },
        { label: "separate rules for humans and AIs", color: colors.cyan, dash: true }
    ]);
    var plot = figure.plot({ width: 380, height: 240, label: "Burden on a human who cannot leave, against the AI share of activity" });
    var message = figure.message();
    var stats = figure.stats();

    function trim(value) {
        return String(Math.round(value * 100) / 100);
    }

    figure.draw(function () {
        var aiPercent = aiShare.value;
        var remotePercent = remoteShare.value;
        var acceptedBurden = mobileBurden.value;
        var boundHumansPercent = 100 - remotePercent;
        /* Humans who cannot leave, as a percentage of all activity. Also the state's take from the full burden. */
        var boundOfAllPercent = (100 - aiPercent) * boundHumansPercent / 100;
        /* Integer comparisons: the state cuts the burden only if that takes strictly more. */
        var sameRulesCut = (100 - aiPercent) * boundHumansPercent < 100 * acceptedBurden;
        var separateRulesCut = boundHumansPercent < acceptedBurden;
        var sameRulesBurden = sameRulesCut ? acceptedBurden : FULL_BURDEN;
        var separateRulesBurden = separateRulesCut ? acceptedBurden : FULL_BURDEN;
        var aiThreshold = 100 - 100 * acceptedBurden / boundHumansPercent;

        plot.clear();
        plot.domain([0, 100], [0, 110]);
        plot.axes({
            xTicks: [0, 25, 50, 75, 100], xFormat: function (tick) { return tick + "%"; },
            yTicks: [0, 25, 50, 75, 100],
            xLabel: "share of economic activity conducted by agentic AIs", yLabel: "burden on a human who cannot leave"
        });
        var sameRulesLine = aiThreshold > 0
            ? [[0, FULL_BURDEN], [aiThreshold, FULL_BURDEN], [aiThreshold, acceptedBurden], [100, acceptedBurden]]
            : [[0, acceptedBurden], [100, acceptedBurden]];
        plot.line(sameRulesLine, { color: colors.green, width: 2.5 });
        plot.line([[0, separateRulesBurden], [100, separateRulesBurden]], { color: colors.cyan, width: 2.5, dash: "5 5" });
        if (aiThreshold > 0) {
            var labelOnLeft = aiThreshold > 70;
            plot.label(aiThreshold, (FULL_BURDEN + acceptedBurden) / 2, "cut above " + trim(aiThreshold) + "%", {
                anchor: labelOnLeft ? "end" : "start", dx: labelOnLeft ? -6 : 6, dy: 4, color: colors.green, size: 11.5
            });
        }
        plot.vline(aiPercent, { color: colors.muted, dash: "2 3" });
        plot.dot(aiPercent, separateRulesBurden, { color: colors.cyan, radius: 5, hollow: true });
        plot.dot(aiPercent, sameRulesBurden, { color: colors.green, radius: 4 });

        var text;
        if (separateRulesCut) {
            text = remotePercent + "% of human jobs can be done remotely. Even a state that regulates humans separately takes more from a burden of " +
                acceptedBurden + " on all humans (" + acceptedBurden + ") than from " + FULL_BURDEN + " on the " + boundHumansPercent +
                "% who cannot leave (" + boundHumansPercent + "). Human mobility alone lowers the burden, whatever the AI share.";
        } else if (sameRulesCut) {
            text = "Humans who cannot leave are " + trim(boundOfAllPercent) + "% of all activity. Holding the burden at " + FULL_BURDEN + " takes " + trim(boundOfAllPercent) +
                "; cutting it to " + acceptedBurden + " keeps everyone and takes " + acceptedBurden + ". A state with the same rules for humans and AIs cuts, and the humans who cannot leave get the lower burden too. A state that regulates humans separately still holds " +
                FULL_BURDEN + " on them: " + boundHumansPercent + "% of human jobs are bound, and " + boundHumansPercent + " beats " + acceptedBurden + ".";
        } else {
            text = "Humans who cannot leave are " + trim(boundOfAllPercent) + "% of all activity. Holding the burden at " + FULL_BURDEN + " on them takes " + trim(boundOfAllPercent) +
                "; cutting it to " + acceptedBurden + " to keep everyone takes " + acceptedBurden + ". The state holds" +
                (boundOfAllPercent === acceptedBurden ? " (a tie)" : "") + ", and the mobile activity leaves. With the same rules for humans and AIs it would cut once AIs conduct more than " +
                trim(aiThreshold) + "% of activity.";
        }
        message.set(text);
        stats.set([
            { label: "burden, same rules", value: String(sameRulesBurden), tone: sameRulesCut ? "good" : "warn" },
            { label: "burden, separate rules", value: String(separateRulesBurden), tone: separateRulesCut ? "good" : "warn" },
            { label: "same rules cut when AI share exceeds", value: aiThreshold > 0 ? trim(aiThreshold) + "%" : "0%", tone: "accent" }
        ]);
    });

    figure.note("Model: a state sets the burden that maximises its take, the burden times the activity that stays. It cannot tell a remote worker from a bound one, so all humans get one burden. AIs and remote workers accept the same burden before relocating. The post expects the remote share to rise with AI activity; here the two are set separately.");
});
