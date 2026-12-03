/* Post: hurdles-to-tor-hidden-services-for-physical-goods. Idea: every relay added to the circuit makes it harder
   for the sender to identify the recipient, but in physical THS each relay can also steal the payload, so the
   protection that is nearly free in digital THS costs delivery reliability and drops. */
DistbitViz.register("tor-relay-tradeoff", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var MAX_RELAYS = 8;

    figure.title("Each relay protects the recipient and puts the payload at risk");
    figure.lede("Add relays between the sender and the recipient. Set the theft chance to zero to see the digital case, where a relay gains nothing by stealing.");

    var relayCount = figure.slider({
        id: "relays", label: "relays in the circuit", min: 0, max: MAX_RELAYS, step: 1, value: 3,
        format: function (value) { return value === 0 ? "0 (a dead drop)" : String(value); }
    });
    var colludingShare = figure.slider({
        id: "colluding", label: "share of relays that collude with the sender", min: 0, max: 90, step: 5, value: 30,
        format: function (value) { return value + "%"; }
    });
    var theftChance = figure.slider({
        id: "theft", label: "chance that a relay steals the payload", min: 0, max: 40, step: 1, value: 10,
        format: function (value) { return value + "%"; }
    });

    figure.legend([
        { label: "sender can identify the recipient", color: colors.red, dash: true },
        { label: "payload arrives", color: colors.green }
    ]);
    var plot = figure.plot({ width: 380, height: 230, margin: { top: 14, right: 16, bottom: 38, left: 46 }, label: "Chance of identification and chance of delivery against the number of relays" });
    var message = figure.message();
    var stats = figure.stats();

    function percentText(fraction) {
        var percent = fraction * 100;
        if (percent === 0 || percent === 100) { return percent + "%"; }
        if (percent < 0.01) { return "under 0.01%"; }
        return format.number(percent, percent < 1 ? 2 : 1) + "%";
    }

    figure.draw(function () {
        var relays = relayCount.value;
        var colluding = colludingShare.value / 100;
        var theft = theftChance.value / 100;
        function identifiedWith(count) { return Math.pow(colluding, count); }
        function arrivesWith(count) { return Math.pow(1 - theft, count); }
        var identified = identifiedWith(relays);
        var arrives = arrivesWith(relays);

        plot.clear();
        plot.domain([0, MAX_RELAYS], [0, 1]);
        plot.axes({
            xTicks: [0, 1, 2, 3, 4, 5, 6, 7, 8],
            yTicks: [0, 0.25, 0.5, 0.75, 1], yFormat: function (tick) { return tick * 100 + "%"; },
            xLabel: "relays in the circuit"
        });
        var identifiedPoints = [];
        var arrivesPoints = [];
        for (var count = 0; count <= MAX_RELAYS; count += 1) {
            identifiedPoints.push([count, identifiedWith(count)]);
            arrivesPoints.push([count, arrivesWith(count)]);
        }
        plot.vline(relays, { color: colors.muted, dash: "3 4" });
        plot.line(arrivesPoints, { color: colors.green, width: 2.5 });
        plot.line(identifiedPoints, { color: colors.red, width: 2.2, dash: "6 4" });
        arrivesPoints.forEach(function (point) { plot.dot(point[0], point[1], { color: colors.green, radius: point[0] === relays ? 5 : 2.5 }); });
        identifiedPoints.forEach(function (point) { plot.dot(point[0], point[1], { color: colors.red, radius: point[0] === relays ? 5 : 2.5 }); });

        var text;
        if (relays === 0) {
            text = "With no relays this is a dead drop. Nothing stands between the sender and the recipient, so a malicious or state-allied sender can identify whoever collects the payload. Nobody else handles it, so nothing is stolen on the way.";
        } else {
            var each = relays === 1 ? "the relay" : "all " + relays + " randomly selected relays";
            text = "With " + relays + (relays === 1 ? " relay" : " relays") + ", a sender who wants to identify the recipient needs " + each + " to collude: a " + percentText(identified) + " chance. ";
            if (theft === 0) {
                text += "No relay steals, as in digital THS where the payload is encrypted and of no use to a relay, so the extra relays cost only the " + (relays + 1) + " drops.";
            } else {
                text += "Each relay also holds goods it can steal, so the payload arrives " + percentText(arrives) + " of the time, after " + (relays + 1) +
                    " drops. " + (colluding > 0 ? "Another relay lowers both numbers." : "Another relay lowers the chance of delivery again.");
            }
        }
        message.set(text);
        stats.set([
            { label: "sender can identify recipient", value: percentText(identified), tone: "bad" },
            { label: "payload arrives", value: percentText(arrives), tone: "good" },
            { label: "drops needed", value: String(relays + 1) }
        ]);
    });

    figure.note("Illustrative model, not measured rates. Relays are selected at random and act independently. The sender is assumed to follow the payload hop by hop, so every relay must collude. A relay that steals ends the delivery. A web of trust reputation system, which the post suggests against theft, would act by lowering the theft chance.");
});
