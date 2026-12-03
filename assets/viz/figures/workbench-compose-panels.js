/* Post: llm-idea-workbench. Idea: a panel is a function over ideas whose output is another idea, so the output of
   one panel can be dropped into the next, and a chain that works can be saved as a new, larger panel. */
DistbitViz.register("workbench-compose-panels", function (figure) {
    "use strict";
    var colors = DistbitViz.colors;

    var IDEA_ONE = "Ask the agent which in-context ideas to store.";
    var IDEA_TWO = "An agent may not be aware of a goal that is not in context.";
    var IDEA_THREE = "The agent's memory and task list can be searched.";
    var CONTRADICTION = "The agent may leave out an idea that matters for a goal it is not aware of.";
    var NEW_IDEA = "Search memory and the task list for related goals first, then ask the agent what to store.";

    figure.title("A panel's output is an idea the next panel can take");
    figure.lede("Step through one session on the workbench: three ideas, two panels, and the chain saved as a new panel.");

    var step = figure.stepper({
        id: "step",
        labels: [
            "three ideas on the bench",
            "drop two ideas into “find contradictions”",
            "drop the output and a third idea into “combine”",
            "save the chain as a custom panel"
        ],
        value: 0
    });

    var plot = figure.plot({ width: 380, height: 384, label: "Idea cards, panels and the outputs passed between them" });
    var message = figure.message();

    function card(x, y, width, height, label, content, borderColor) {
        plot.text(x, y - 6, label, { color: colors.muted, size: 11 });
        plot.box(x, y, width, height, content, { color: borderColor, size: 11.5, strokeWidth: 1.5 });
    }
    /* state: "empty" (on the bench, nothing dropped in yet), "used" or "saved". */
    function panel(y, name, state) {
        var borderColor = colors.green;
        if (state === "empty") { borderColor = colors.faint; }
        if (state === "saved") { borderColor = colors.cyan; }
        plot.el("rect", {
            x: 110, y: y, width: 160, height: 28, rx: 14, fill: state === "empty" ? "#111" : "#001a00",
            stroke: borderColor, "stroke-width": state === "saved" ? 2.4 : 1.6, "stroke-dasharray": state === "empty" ? "4 3" : null
        });
        plot.text(190, y + 18, name, { anchor: "middle", color: state === "empty" ? colors.muted : colors.green, size: 12, mono: true });
    }

    figure.draw(function () {
        var current = step.value;
        plot.clear();

        card(6, 18, 180, 50, "idea 1", IDEA_ONE, colors.line);
        card(194, 18, 180, 50, "idea 2", IDEA_TWO, colors.line);
        card(244, 152, 130, 54, "idea 3", IDEA_THREE, colors.line);

        var savedOrUsed = current >= 3 ? "saved" : "used";
        panel(92, "find contradictions", current >= 1 ? savedOrUsed : "empty");
        panel(230, "combine", current >= 2 ? savedOrUsed : "empty");
        if (current >= 1) {
            plot.arrow(96, 68, 150, 92, { color: colors.muted });
            plot.arrow(284, 68, 230, 92, { color: colors.muted });
            plot.arrow(170, 120, 130, 140, { color: colors.amber });
            card(6, 152, 230, 54, "output: a contradiction", CONTRADICTION, colors.amber);
        }
        if (current >= 2) {
            plot.arrow(121, 206, 160, 230, { color: colors.muted });
            plot.arrow(309, 206, 240, 230, { color: colors.muted });
            plot.arrow(190, 258, 190, 276, { color: colors.green });
            card(40, 290, 300, 44, "output: a new idea", NEW_IDEA, colors.green);
        }
        if (current >= 3) {
            plot.text(190, 358, "saved as one custom panel:", { anchor: "middle", color: colors.cyan, size: 11.5 });
            plot.text(190, 375, "combine(find contradictions(idea 1, idea 2), idea 3)", { anchor: "middle", color: colors.cyan, size: 11, mono: true });
        }

        var texts = [
            "Each card is one idea and each rounded box is a panel. Nothing has been dropped into a panel yet.",
            "The panel is a function: two ideas go in and one comes out. Here the output is the conflict between them, and it is a card like any other.",
            "Because the output is a card, it can be dropped into another panel. “combine” takes it with idea 3 and returns a new idea that resolves the conflict.",
            "The two panels together are a larger function of three ideas. Saved as a custom panel, the chain can be run on other ideas in one step."
        ];
        message.set(texts[current]);
    });

    figure.note("The example ideas and both outputs are taken from the post “Agents can decide what to remember” and written in by hand. In the app an LLM would produce each panel's output.");
});
