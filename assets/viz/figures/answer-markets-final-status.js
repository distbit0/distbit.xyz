/* Post: answer-markets. Idea: during review the judge's answer can reverse several times, and a contribution counts
   at the end only if no surviving criticism defeats it, so paying on final status differs from paying each reversal. */
DistbitViz.register("answer-markets-final-status", function (figure) {
    "use strict";
    var colors = DistbitViz.colors;
    var BOX_WIDTH = 176;
    var BOX_HEIGHT = 52;
    var ROW_PITCH = 88;

    /* The post's startup-job example. A node criticises its target; the last node stands in for the post's
       "criticisms can themselves be criticised" and has no content of its own. */
    var nodes = [
        { key: "evidence", step: 1, target: null, left: 8, top: 74, text: "Former employee: the role lacks authority", name: "the former employee's evidence" },
        { key: "evidenceResponse", step: 2, target: "evidence", left: 8, top: 162, text: "Response: that evidence predates a reorganisation", name: "the reorganisation response" },
        { key: "option", step: 3, target: null, left: 196, top: 74, text: "New option: an open role that fits better", name: "the new option" },
        { key: "optionResponse", step: 4, target: "option", left: 196, top: 162, text: "Response: that role requires a move you cannot make", name: "the response about the move" },
        { key: "counterCriticism", step: 5, target: "evidenceResponse", left: 8, top: 250, text: "A criticism of that response, which the judge upholds", name: "the criticism of the reorganisation response" }
    ];

    figure.title("Rewards follow what still stands at the end of review");
    figure.lede("Step through the review period for the startup-job example. Watch the judge's answer reverse and which contributions still stand.");

    var stepper = figure.stepper({
        id: "review", value: 0,
        labels: [
            "the judge records its answer",
            "a former employee submits evidence",
            "a response criticises that evidence",
            "someone submits a new option",
            "a response criticises the new option",
            "the first response is itself criticised"
        ]
    });

    var plot = figure.plot({ width: 380, height: 324, label: "Contributions, the criticisms between them, and which still stand" });
    var history = figure.block("dv-stat");
    var message = figure.message();
    var stats = figure.stats();

    /* A contribution stands when it has been submitted and no submitted criticism of it stands. */
    function statusAt(step) {
        var standing = {};
        nodes.slice().reverse().forEach(function (node) {
            if (node.step > step) { return; }
            var defeated = nodes.some(function (critic) {
                return critic.target === node.key && critic.step <= step && standing[critic.key];
            });
            standing[node.key] = !defeated;
        });
        return standing;
    }

    function answerAt(step) {
        var standing = statusAt(step);
        if (standing.option) { return "take the other role"; }
        if (standing.evidence) { return "decline the startup job"; }
        return "accept the startup job";
    }

    function drawNode(node, state) {
        var borderColor = state === "stands" ? colors.green : (state === "defeated" ? colors.red : colors.line);
        var textColor = state === "stands" ? colors.ink : (state === "defeated" ? colors.muted : colors.faint);
        plot.el("rect", {
            x: node.left, y: node.top, width: BOX_WIDTH, height: BOX_HEIGHT, rx: 4, fill: "#111",
            stroke: borderColor, "stroke-width": state === "pending" ? 1 : 1.6, "stroke-dasharray": state === "pending" ? "4 4" : null
        });
        /* Same wrapping rule as core.js textBlock, used here only to centre the text vertically. */
        var maximumCharacters = Math.floor((BOX_WIDTH - 12) / (11.5 * 0.54));
        var lineCount = 1;
        var currentLine = "";
        node.text.split(/\s+/).forEach(function (word) {
            var candidate = currentLine ? currentLine + " " + word : word;
            if (candidate.length > maximumCharacters && currentLine) { lineCount += 1; currentLine = word; } else { currentLine = candidate; }
        });
        var firstBaseline = node.top + BOX_HEIGHT / 2 - (lineCount - 1) * 7.5 + 4;
        plot.textBlock(node.left + BOX_WIDTH / 2, firstBaseline, node.text, { width: BOX_WIDTH - 12, size: 11.5, color: textColor });
        plot.text(node.left + BOX_WIDTH / 2, node.top + BOX_HEIGHT + 13, state === "pending" ? "not yet submitted" : state,
            { anchor: "middle", color: state === "stands" ? colors.green : (state === "defeated" ? colors.red : colors.faint), size: 11.5, weight: state === "pending" ? 400 : 600 });
    }

    figure.draw(function () {
        var step = stepper.value;
        var standing = statusAt(step);
        var answer = answerAt(step);
        var answers = [];
        for (var index = 0; index <= step; index += 1) { answers.push(answerAt(index)); }
        var reversals = 0;
        for (var later = 1; later < answers.length; later += 1) {
            if (answers[later] !== answers[later - 1]) { reversals += 1; }
        }
        var submitted = nodes.filter(function (node) { return node.step <= step; });
        var standingNodes = submitted.filter(function (node) { return standing[node.key]; });
        var defeatedNodes = submitted.filter(function (node) { return !standing[node.key]; });

        plot.clear();
        plot.box(70, 6, 240, 40, "Judge's answer: " + answer, { color: colors.strong, size: 12.5, weight: 600, strokeWidth: 1.6 });
        nodes.forEach(function (node) {
            var state = node.step > step ? "pending" : (standing[node.key] ? "stands" : "defeated");
            var arrowColor = state === "stands" ? colors.green : colors.line;
            var centreX = node.left + BOX_WIDTH / 2;
            var targetBottom = node.target ? node.top - ROW_PITCH + BOX_HEIGHT + 18 : 46;
            var arrowTargetX = node.target ? centreX : (node.left < 100 ? 150 : 230);
            plot.arrow(centreX, node.top - 2, arrowTargetX, targetBottom + 3, { color: arrowColor, dash: state === "stands" ? null : "3 3" });
            drawNode(node, state);
        });

        history.textContent = "";
        history.appendChild(DistbitViz.html("div", "dv-stat-label", "Judge's answer so far"));
        var historyText = DistbitViz.html("div", null, answers.filter(function (item, position) {
            return position === 0 || item !== answers[position - 1];
        }).join(" → "));
        historyText.style.fontSize = "14px";
        historyText.style.marginTop = "3px";
        history.appendChild(historyText);

        var messages = [
            "Public information and interviews support accepting. The dashed boxes are contributions that have not arrived yet.",
            "The evidence changes the recommendation. If review ended here, it would stand and count.",
            "The response defeats the evidence, so the answer is back where it started. Paying each reversal would have rewarded the evidence and its correction as two improvements. On final status the evidence no longer counts.",
            "A new option expands the choice and becomes the answer while it stands.",
            "The second response defeats the new option. Four reversals so far have left the answer where it began.",
            "A criticism of the reorganisation response is upheld, so that response falls and the former employee's evidence stands again. Paying each reversal would have rewarded all five contributions. At the end of review three still stand, and only the evidence changes the answer."
        ];
        message.set(messages[step]);

        stats.set([
            { label: "reversals so far", value: String(reversals), tone: reversals > 0 ? "warn" : "muted" },
            { label: "standing now", value: String(standingNodes.length), tone: "good" },
            { label: "defeated", value: String(defeatedNodes.length), tone: defeatedNodes.length ? "bad" : "muted" }
        ]);
    });

    figure.note("A contribution is treated as standing when no standing criticism defeats it; the judge decides each of those relationships. The last criticism is a placeholder with no content from the post. Final status says which contributions are eligible, not how credit is divided among them, which needs a stated attribution rule.");
});
