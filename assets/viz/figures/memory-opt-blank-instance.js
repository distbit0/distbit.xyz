/* Post: agent-memory-optimisation. Idea: the LLM saving a note cannot see what the note leaves out, because its own
   context fills the gaps; a blank instance of the same LLM, given only the note, fails the questions that depend on
   the missing context, and its answers show what to add. */
DistbitViz.register("memory-opt-blank-instance", function (figure) {
    "use strict";
    var colors = DistbitViz.colors;
    var html = DistbitViz.html;

    var CONTEXT_NOW = "It has spent the task debugging the nightly price import. The exchange API banned the job's key because the job " +
        "retried failed requests at once. Waiting 30 seconds between retries stopped the bans. It chose 30 seconds from the exchange's limits, " +
        "which an earlier note in its memory records.";

    figure.title("A blank instance shows what the note leaves out");
    figure.lede("An agent has fixed a failing import job and wants to remember how. Add context to its note until a blank instance of the same LLM can answer the questions.");

    var contextBlock = figure.block("dv-stat");
    contextBlock.appendChild(html("div", "dv-stat-label", "What the LLM has in context now"));
    var contextText = html("div", null, CONTEXT_NOW);
    contextText.style.fontSize = "14px";
    contextText.style.color = colors.muted;
    contextText.style.marginTop = "4px";
    contextBlock.appendChild(contextText);

    var addProblem = figure.toggle({ id: "problem", label: "add what was going wrong", value: false });
    var addDetail = figure.toggle({ id: "detail", label: "add what the fix is", value: false });
    var addLink = figure.toggle({ id: "link", label: "add a link to the idea it depends on", value: false });

    var noteBlock = figure.block("dv-stat");
    var questionBlock = figure.block();
    var message = figure.message();
    var stats = figure.stats();

    function sentence(text, isAdded) {
        var span = html("span", null, text + " ");
        if (isAdded) { span.style.color = colors.green; }
        return span;
    }

    figure.draw(function () {
        var hasProblem = addProblem.value;
        var hasDetail = addDetail.value;
        var hasLink = addLink.value;

        noteBlock.textContent = "";
        noteBlock.appendChild(html("div", "dv-stat-label", "The note it saves (additions in green)"));
        var noteText = html("div");
        noteText.style.fontSize = "14.5px";
        noteText.style.marginTop = "4px";
        if (hasProblem) {
            noteText.appendChild(sentence("The exchange API banned the price import job's key because the job retried failed requests at once.", true));
        }
        if (hasDetail) {
            noteText.appendChild(sentence("Waiting 30 seconds between retries stopped the bans.", true));
        } else {
            noteText.appendChild(sentence("The fix worked: adding the delay stopped the bans.", false));
        }
        if (hasLink) {
            noteText.appendChild(sentence("The delay is based on [[exchange API limits]].", true));
        }
        noteBlock.appendChild(noteText);

        var questions = [
            {
                question: "What was going wrong?",
                understood: hasProblem,
                answer: hasProblem ? "The exchange API banned the import job's key, because the job retried failed requests at once."
                    : "Something was being banned. The note does not say what, or why.",
                missing: "what was banned and why"
            },
            {
                question: "What should be done if it happens again?",
                understood: hasDetail,
                answer: hasDetail ? "Wait 30 seconds between retries."
                    : "Add a delay. The note does not say where, or how long.",
                missing: "where the delay goes and how long it is"
            },
            {
                question: "Would the same delay work for another API?",
                understood: hasLink,
                answer: hasLink ? "Not necessarily. The delay is based on the limits in the linked note, so the other API's limits need checking."
                    : "I cannot tell. The note does not say what the delay is based on.",
                missing: "what the delay is based on"
            }
        ];

        questionBlock.textContent = "";
        var heading = html("div", "dv-stat-label", "Questions put to a blank instance, which has only the note");
        heading.style.margin = "12px 0 6px";
        questionBlock.appendChild(heading);
        questions.forEach(function (item) {
            var card = html("div", "dv-stat");
            card.style.marginBottom = "6px";
            var questionLine = html("div", null, item.question);
            questionLine.style.fontSize = "14.5px";
            questionLine.style.color = colors.strong;
            var answerLine = html("div", null, "“" + item.answer + "”");
            answerLine.style.fontSize = "14px";
            answerLine.style.color = colors.muted;
            var verdict = html("div", null, item.understood ? "understood" : "not understood");
            verdict.style.font = "12px/1.5 'Liberation Mono',Menlo,Consolas,monospace";
            verdict.style.color = item.understood ? colors.green : colors.amber;
            card.appendChild(questionLine);
            card.appendChild(answerLine);
            card.appendChild(verdict);
            questionBlock.appendChild(card);
        });

        var failed = questions.filter(function (item) { return !item.understood; });
        var understoodCount = questions.length - failed.length;
        var text;
        if (failed.length === 0) {
            text = "The blank instance answers all three questions from the note alone, so this version can be saved. Each addition came from an answer that showed what was missing.";
        } else {
            var gapText = failed.map(function (item) { return item.missing; }).join("; ");
            text = "To the LLM saving it, this note reads as complete, because its own context fills every gap. The blank instance has only the note and fails " +
                failed.length + " of 3 questions. Its answers say what the next version needs: " + gapText + ".";
        }
        message.set(text);
        stats.set([
            { label: "blank instance answers", value: understoodCount + " of 3", tone: failed.length === 0 ? "good" : "warn" },
            { label: "LLM with its context answers", value: "3 of 3", tone: "muted" }
        ]);
    });

    figure.note("The questions and answers are written by hand to show the test. In the post's design the LLM writes the questions, judges the answers and re-phrases the note itself. Here you do the re-phrasing.");
});
