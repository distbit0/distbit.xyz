/* Post: learning-as-adding-new-functions-to-a-concept-network. Idea: an idea stored in a concept network does
   nothing until it is linked in both directions: to the concepts it depends on, so it can read its input, and from
   an idea that depends on it, so that something calls it. */
DistbitViz.register("concept-network-integration", function (figure) {
    "use strict";
    var colors = DistbitViz.colors;
    var INPUT_TEXT = "\"Bob is living with a serial killer\"";
    var NEW_IDEA_OUTPUT = "\"Bob's living situation is risky\"";
    var NETWORK_OUTPUT = "\"Bob should move out\"";

    figure.title("An idea is learned when it is linked in both directions");
    figure.lede("The network holds a new idea, the post's example. Untick a link and follow where the input stops.");

    var dependencyLink = figure.toggle({ id: "dependencies", label: "the new idea is linked to the concepts it depends on", value: true });
    var dependentLink = figure.toggle({ id: "dependent", label: "an existing idea has the new idea as a dependency", value: true });

    var plot = figure.plot({ width: 380, height: 312, label: "An input passing through a small concept network" });
    var message = figure.message();
    var stats = figure.stats();

    function ideaBox(left, top, boxWidth, boxHeight, caption, content, borderColor) {
        plot.el("rect", { x: left, y: top, width: boxWidth, height: boxHeight, rx: 4, fill: "#111", stroke: borderColor, "stroke-width": 1.5 });
        plot.text(left + boxWidth / 2, top + 16, caption, { anchor: "middle", color: colors.muted, size: 11 });
        plot.text(left + boxWidth / 2, top + 34, content, { anchor: "middle", color: colors.strong, size: 12.5 });
    }

    function missingLink(x, top, bottom) {
        plot.el("line", { x1: x, y1: top, x2: x, y2: bottom, stroke: colors.faint, "stroke-width": 1.5, "stroke-dasharray": "3 4" });
    }

    figure.draw(function () {
        var canReadInput = dependencyLink.value;
        var isCalled = dependentLink.value;
        var producesOutput = canReadInput && isCalled;
        var newIdeaColor = producesOutput ? colors.green : (canReadInput || isCalled ? colors.amber : colors.faint);

        plot.clear();

        /* Input and output of the whole network. */
        plot.text(14, 15, "1 input: " + INPUT_TEXT, { color: colors.ink, size: 12 });
        plot.arrow(58, 21, 58, 56, { color: colors.ink });
        plot.text(366, 38, producesOutput ? "5 output: " + NETWORK_OUTPUT : "output: none", {
            anchor: "end", color: producesOutput ? colors.green : colors.red, size: 12, weight: 600
        });
        if (producesOutput) {
            plot.arrow(322, 56, 322, 44, { color: colors.green });
        }

        ideaBox(40, 58, 300, 46, "existing idea", "leave risky living situations", colors.line);

        /* Link from the existing idea down to the new idea. */
        if (isCalled) {
            plot.arrow(58, 104, 58, 166, { color: colors.ink });
            plot.text(66, 131, "2 calls it", { color: colors.ink, size: 11.5 });
            plot.text(66, 146, "with the input", { color: colors.ink, size: 11.5 });
            if (canReadInput) {
                plot.arrow(322, 166, 322, 106, { color: colors.green });
                plot.text(314, 131, "4 returns", { anchor: "end", color: colors.green, size: 11.5 });
                plot.text(314, 146, NEW_IDEA_OUTPUT, { anchor: "end", color: colors.green, size: 11.5 });
            } else {
                plot.text(314, 131, "4 returns nothing", { anchor: "end", color: colors.red, size: 11.5, weight: 600 });
            }
        } else {
            missingLink(58, 106, 164);
            plot.text(66, 138, "no link: nothing calls the new idea", { color: colors.red, size: 11.5, weight: 600 });
        }

        ideaBox(40, 168, 300, 46, "new idea", "living with serial killers is risky", newIdeaColor);

        /* Links from the new idea down to the concepts it depends on. */
        if (canReadInput) {
            plot.arrow(72, 214, 72, 258, { color: isCalled ? colors.ink : colors.muted });
            plot.arrow(308, 214, 308, 258, { color: isCalled ? colors.ink : colors.muted });
            plot.text(190, 240, isCalled ? "3 reads the input through" : "depends on", { anchor: "middle", color: isCalled ? colors.ink : colors.muted, size: 11.5 });
        } else {
            missingLink(72, 216, 256);
            missingLink(308, 216, 256);
            plot.text(190, 240, (isCalled ? "3 " : "") + "no link: cannot read the input", { anchor: "middle", color: colors.red, size: 11.5, weight: 600 });
        }

        ideaBox(40, 260, 145, 46, "existing concept", "serial killer", colors.line);
        ideaBox(195, 260, 145, 46, "existing concept", "risk", colors.line);

        var text;
        if (producesOutput) {
            text = "The existing idea receives the input and calls the new idea, which is its dependency. The new idea reads the input through the two concepts it depends on and returns " +
                NEW_IDEA_OUTPUT + ". The existing idea turns that into " + NETWORK_OUTPUT + ". Linked in both directions, the idea is learned.";
        } else if (canReadInput) {
            text = "The new idea is linked to the concepts it depends on, so it could turn the input into " + NEW_IDEA_OUTPUT +
                ". But no other idea has it as a dependency, so nothing calls it and the network gives no output. The idea is understood but its function is inaccessible to the rest of the network.";
        } else if (isCalled) {
            text = "The existing idea calls the new idea, but the new idea is not linked to \"serial killer\" or \"risk\". It cannot make sense of the input and returns nothing, so the network gives no output. The idea is referred to but its meaning is unrealised.";
        } else {
            text = "The new idea is stored in the network but linked to nothing. Nothing calls it, and it could not read the input if something did. It exists within the network, but its meaning and function are unrealised and inaccessible to the rest of it.";
        }
        message.set(text);
        stats.set([
            { label: "comprehension: linked to its dependencies", value: canReadInput ? "yes" : "no", tone: canReadInput ? "good" : "bad" },
            { label: "utilisation: a dependency of another idea", value: isCalled ? "yes" : "no", tone: isCalled ? "good" : "bad" }
        ]);
    });

    figure.note("The new idea, its input and its output are the post's example. The existing idea and its output are added here so that something depends on the new idea.");
});
