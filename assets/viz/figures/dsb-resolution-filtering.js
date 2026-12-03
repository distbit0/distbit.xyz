/* Post: impossibility-of-robustly-detecting-strategic-dsb. Idea: the accept market settles only in worlds that reach
   acceptance, so when a favorable audit makes acceptance more likely the accept-side price puts more weight on
   good-audit worlds than those worlds have before the audit is revealed. */
DistbitViz.register("dsb-resolution-filtering", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var BAR_LEFT = 14;
    var BAR_RIGHT = 366;
    var BAR_WIDTH = BAR_RIGHT - BAR_LEFT;
    var BAR_HEIGHT = 22;

    figure.title("The accept-side price only counts worlds that reach acceptance");
    figure.lede("The proposal is valuable only if a private audit is favorable. Set how often each audit result leads to acceptance, then make the two chances equal.");

    var favorableChance = figure.slider({
        id: "favorable", label: "chance the audit is favorable", min: 5, max: 95, step: 5, value: 40,
        format: function (value) { return value + "%"; }
    });
    var acceptAfterFavorable = figure.slider({
        id: "accept-favorable", label: "chance of acceptance after a favorable audit", min: 0, max: 100, step: 5, value: 90,
        format: function (value) { return value + "%"; }
    });
    var acceptAfterUnfavorable = figure.slider({
        id: "accept-unfavorable", label: "chance of acceptance after an unfavorable audit", min: 0, max: 100, step: 5, value: 10,
        format: function (value) { return value + "%"; }
    });

    var plot = figure.plot({ width: 380, height: 206, label: "All worlds, the worlds that reach acceptance, and their weights in the accept-side price" });
    figure.legend([
        { label: "favorable audit", color: colors.green },
        { label: "unfavorable audit", color: colors.amber },
        { label: "rejected: the accept market is refunded", color: colors.faint, dash: true }
    ]);
    var message = figure.message();
    var stats = figure.stats();

    function percentText(fraction) {
        var digits = Math.abs(fraction * 100 - Math.round(fraction * 100)) < 1e-9 ? 0 : 1;
        return format.percent(fraction, digits);
    }

    function solidSegment(left, top, width, color) {
        if (width <= 0) { return; }
        plot.el("rect", { x: left, y: top, width: width, height: BAR_HEIGHT, fill: color });
    }

    function hollowSegment(left, top, width) {
        if (width <= 0) { return; }
        plot.el("rect", {
            x: left + 0.5, y: top + 0.5, width: Math.max(0, width - 1), height: BAR_HEIGHT - 1,
            fill: "none", stroke: colors.faint, "stroke-width": 1, "stroke-dasharray": "3 3"
        });
    }

    function rowLabels(baseline, leftText, rightText) {
        plot.text(BAR_LEFT, baseline, leftText, { color: colors.green, size: 11.5 });
        plot.text(BAR_RIGHT, baseline, rightText, { anchor: "end", color: colors.amber, size: 11.5 });
    }

    figure.draw(function () {
        var favorableShare = favorableChance.value / 100;
        var unfavorableShare = 1 - favorableShare;
        var acceptRateFavorable = acceptAfterFavorable.value / 100;
        var acceptRateUnfavorable = acceptAfterUnfavorable.value / 100;
        var favorableAccepted = favorableShare * acceptRateFavorable;
        var unfavorableAccepted = unfavorableShare * acceptRateUnfavorable;
        var acceptedTotal = favorableAccepted + unfavorableAccepted;
        var neverAccepted = acceptedTotal === 0;
        /* The proposal is worth 1 after a favorable audit and 0 otherwise, so the accept-side price is the
           weight of favorable worlds among accepted worlds. */
        var acceptSidePrice = neverAccepted ? null : favorableAccepted / acceptedTotal;
        var valueOverAllWorlds = favorableShare;
        var selectionPremium = neverAccepted ? null : acceptSidePrice - valueOverAllWorlds;
        var splitX = BAR_LEFT + favorableShare * BAR_WIDTH;

        plot.clear();

        plot.text(BAR_LEFT, 13, "All worlds, before the audit is revealed", { color: colors.ink, size: 12 });
        solidSegment(BAR_LEFT, 20, favorableShare * BAR_WIDTH, colors.green);
        solidSegment(splitX, 20, unfavorableShare * BAR_WIDTH, colors.amber);
        rowLabels(56, "favorable " + percentText(favorableShare), "unfavorable " + percentText(unfavorableShare));

        plot.text(BAR_LEFT, 83, "Worlds where the proposal is accepted", { color: colors.ink, size: 12 });
        solidSegment(BAR_LEFT, 90, favorableAccepted * BAR_WIDTH, colors.green);
        hollowSegment(BAR_LEFT + favorableAccepted * BAR_WIDTH, 90, (favorableShare - favorableAccepted) * BAR_WIDTH);
        solidSegment(splitX, 90, unfavorableAccepted * BAR_WIDTH, colors.amber);
        hollowSegment(splitX + unfavorableAccepted * BAR_WIDTH, 90, (unfavorableShare - unfavorableAccepted) * BAR_WIDTH);
        rowLabels(126, "favorable and accepted " + percentText(favorableAccepted), "unfavorable and accepted " + percentText(unfavorableAccepted));

        plot.text(BAR_LEFT, 153, "The same worlds as weights in the accept-side price", { color: colors.ink, size: 12 });
        if (neverAccepted) {
            hollowSegment(BAR_LEFT, 160, BAR_WIDTH);
            plot.text(BAR_LEFT + BAR_WIDTH / 2, 175, "never accepted, so no price", { anchor: "middle", color: colors.muted, size: 11.5 });
        } else {
            solidSegment(BAR_LEFT, 160, acceptSidePrice * BAR_WIDTH, colors.green);
            solidSegment(BAR_LEFT + acceptSidePrice * BAR_WIDTH, 160, (1 - acceptSidePrice) * BAR_WIDTH, colors.amber);
            rowLabels(196, "favorable " + percentText(acceptSidePrice), "unfavorable " + percentText(1 - acceptSidePrice));
        }

        var text;
        if (neverAccepted) {
            text = "The proposal is never accepted, so the accept market never settles and has no price.";
        } else if (acceptRateFavorable === acceptRateUnfavorable) {
            text = "Acceptance does not depend on the audit, so the accepted worlds have the same mix as all worlds. The accept-side price is " +
                format.number(acceptSidePrice, 2) + " and there is no selection premium.";
        } else if (acceptRateFavorable > acceptRateUnfavorable) {
            text = "Favorable audits are " + percentText(favorableShare) + " of all worlds but " + percentText(acceptSidePrice) +
                " of the worlds where the accept market settles, because acceptance follows " + percentText(acceptRateFavorable) +
                " of favorable audits and " + percentText(acceptRateUnfavorable) + " of unfavorable ones. The accept-side price is " +
                format.number(acceptSidePrice, 2) + ", against an expected value of " + format.number(valueOverAllWorlds, 2) + " over all worlds.";
        } else {
            text = "Here an unfavorable audit leads to acceptance more often, so the filter runs the other way. Favorable audits are " +
                percentText(favorableShare) + " of all worlds and " + percentText(acceptSidePrice) +
                " of accepted worlds, and the accept-side price sits below the expected value over all worlds.";
        }
        message.set(text);

        var premiumText = "none";
        var premiumTone = "muted";
        if (neverAccepted) {
            premiumText = "no price";
        } else if (Math.abs(selectionPremium) > 1e-9) {
            premiumText = (selectionPremium > 0 ? "+" : "-") + format.number(Math.abs(selectionPremium), 2);
            premiumTone = "warn";
        }
        stats.set([
            { label: "expected value over all worlds", value: format.number(valueOverAllWorlds, 2) },
            { label: "accept-side price", value: neverAccepted ? "no price" : format.number(acceptSidePrice, 2), tone: neverAccepted ? "muted" : "good" },
            { label: "selection premium", value: premiumText, tone: premiumTone }
        ]);
    });

    figure.note("The proposal is taken to be worth 1 after a favorable audit and 0 after an unfavorable one, and the accept market is refunded when the proposal is rejected. The price is an expected payout before the audit is revealed; fees and risk premia are left out.");
});
