/* Post: agents-can-decide-what-to-remember. Idea: an agent asked what to store keeps only the ideas relevant to
   goals it is aware of, so ideas for goals that are not in context are dropped in error unless a search of its memory
   and task list first brings the related goals into context. */
DistbitViz.register("remember-goals-in-context", function (figure) {
    "use strict";
    var colors = DistbitViz.colors;

    var GOAL_COUNT = 5;
    /* Each idea in context and the goal it is relevant to (null: relevant to no goal). */
    var IDEAS = [
        { name: "A", goal: 1 },
        { name: "B", goal: 2 },
        { name: "C", goal: 3 },
        { name: "D", goal: 5 },
        { name: "E", goal: null },
        { name: "F", goal: null }
    ];
    var GOAL_BOX = { x: 10, width: 116, height: 36, top: 24, gap: 50 };
    var IDEA_BOX = { x: 244, width: 128, height: 34, top: 24, gap: 44 };

    function joinList(items) {
        if (items.length <= 1) { return items.join(""); }
        return items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
    }
    function plural(count, word) { return word + (count === 1 ? "" : "s"); }

    figure.title("The agent only keeps ideas for goals it can see");
    figure.lede("The agent is asked which of the ideas in context to store. Change how many of its goals are in context, then let it search its memory first.");

    var goalsInContext = figure.slider({
        id: "goals", label: "goals in context", min: 1, max: GOAL_COUNT, step: 1, value: 2,
        format: function (value) { return value + " of " + GOAL_COUNT; }
    });
    var searchFirst = figure.toggle({ id: "search", label: "search memory and task list for related goals first", value: false });

    var plot = figure.plot({ width: 380, height: 286, label: "The agent's goals, the ideas in context, and which ideas it stores" });
    figure.legend([
        { label: "relevant to a goal the agent sees", color: colors.green },
        { label: "relevant to a goal it does not see", color: colors.red, dash: true }
    ]);
    var message = figure.message();
    var stats = figure.stats();

    function twoLineBox(box, top, heading, status, look) {
        plot.el("rect", {
            x: box.x, y: top, width: box.width, height: box.height, rx: 4,
            fill: "#111", stroke: look.border, "stroke-width": look.borderWidth || 1.4, "stroke-dasharray": look.dash || null
        });
        plot.text(box.x + 9, top + 15, heading, { color: look.heading, size: 12, weight: 600 });
        plot.text(box.x + 9, top + 28, status, { color: look.status, size: 11 });
    }

    figure.draw(function () {
        var inContextCount = goalsInContext.value;
        var useSearch = searchFirst.value;

        /* Goals the search brings in: those with a related idea that are not already in context. */
        var foundBySearch = {};
        if (useSearch) {
            IDEAS.forEach(function (idea) {
                if (idea.goal !== null && idea.goal > inContextCount) { foundBySearch[idea.goal] = true; }
            });
        }
        function goalIsSeen(goalNumber) { return goalNumber <= inContextCount || Boolean(foundBySearch[goalNumber]); }

        var stored = [];
        var lost = [];
        var servesNoGoal = [];
        IDEAS.forEach(function (idea) {
            if (idea.goal === null) { servesNoGoal.push(idea); } else if (goalIsSeen(idea.goal)) { stored.push(idea); } else { lost.push(idea); }
        });
        var usefulCount = stored.length + lost.length;

        plot.clear();
        plot.text(GOAL_BOX.x, 14, "the agent's goals", { color: colors.muted, size: 11.5 });
        plot.text(IDEA_BOX.x, 14, "ideas in context", { color: colors.muted, size: 11.5 });

        IDEAS.forEach(function (idea, index) {
            if (idea.goal === null) { return; }
            var seen = goalIsSeen(idea.goal);
            plot.el("line", {
                x1: GOAL_BOX.x + GOAL_BOX.width, y1: GOAL_BOX.top + (idea.goal - 1) * GOAL_BOX.gap + GOAL_BOX.height / 2,
                x2: IDEA_BOX.x, y2: IDEA_BOX.top + index * IDEA_BOX.gap + IDEA_BOX.height / 2,
                stroke: seen ? colors.green : colors.red, "stroke-width": 2, "stroke-dasharray": seen ? null : "5 4"
            });
        });

        for (var goalNumber = 1; goalNumber <= GOAL_COUNT; goalNumber += 1) {
            var goalTop = GOAL_BOX.top + (goalNumber - 1) * GOAL_BOX.gap;
            if (goalNumber <= inContextCount) {
                twoLineBox(GOAL_BOX, goalTop, "goal " + goalNumber, "in context", { border: colors.ink, heading: colors.strong, status: colors.ink });
            } else if (foundBySearch[goalNumber]) {
                twoLineBox(GOAL_BOX, goalTop, "goal " + goalNumber, "found by the search", { border: colors.cyan, heading: colors.strong, status: colors.cyan, borderWidth: 2 });
            } else {
                twoLineBox(GOAL_BOX, goalTop, "goal " + goalNumber, "in memory only", { border: colors.faint, heading: colors.muted, status: colors.muted, dash: "4 3" });
            }
        }
        IDEAS.forEach(function (idea, index) {
            var ideaTop = IDEA_BOX.top + index * IDEA_BOX.gap;
            if (idea.goal === null) {
                twoLineBox(IDEA_BOX, ideaTop, "idea " + idea.name, "not stored", { border: colors.line, heading: colors.muted, status: colors.muted });
            } else if (goalIsSeen(idea.goal)) {
                twoLineBox(IDEA_BOX, ideaTop, "idea " + idea.name, "stored", { border: colors.green, heading: colors.strong, status: colors.green, borderWidth: 2 });
            } else {
                twoLineBox(IDEA_BOX, ideaTop, "idea " + idea.name, "not stored, in error", { border: colors.red, heading: colors.strong, status: colors.red, dash: "5 4", borderWidth: 2 });
            }
        });

        var storedNames = joinList(stored.map(function (idea) { return idea.name; }));
        var lostNames = joinList(lost.map(function (idea) { return idea.name; }));
        var lostGoals = joinList(lost.map(function (idea) { return String(idea.goal); }));
        var noGoalNames = joinList(servesNoGoal.map(function (idea) { return idea.name; }));
        var foundGoals = Object.keys(foundBySearch);
        var text;
        if (useSearch && foundGoals.length > 0) {
            var foundIdeas = IDEAS.filter(function (idea) { return idea.goal !== null && foundBySearch[idea.goal]; });
            text = "Before the agent is asked, a search of its memory and task list starts from " + plural(foundIdeas.length, "idea") + " " +
                joinList(foundIdeas.map(function (idea) { return idea.name; })) + ", finds " + plural(foundGoals.length, "goal") + " " + joinList(foundGoals) +
                " and adds " + (foundGoals.length === 1 ? "it" : "them") + " to the context. The agent now stores all " + usefulCount + " ideas that serve a goal.";
            if (inContextCount < 4) { text += " Goal 4 stays out of context because no idea relates to it."; }
        } else if (useSearch) {
            text = "Every goal is already in context, so the search adds nothing and the agent stores all " + usefulCount + " ideas that serve a goal.";
        } else if (lost.length > 0) {
            text = "The agent sees " + plural(inContextCount, "goal") + " " + joinList(Array.apply(null, { length: inContextCount }).map(function (unused, index) { return String(index + 1); })) +
                ", so it stores " + plural(stored.length, "idea") + " " + storedNames + ". " + (lost.length === 1 ? "Idea " : "Ideas ") + lostNames +
                (lost.length === 1 ? " matters for goal " : " matter for goals ") + lostGoals + ", which " + (lost.length === 1 ? "is" : "are") +
                " not in context, so the agent decides not to store " + (lost.length === 1 ? "it" : "them") + ". Ideas " + noGoalNames +
                " serve no goal and are rightly left out.";
        } else {
            text = "All " + GOAL_COUNT + " goals are in context, so asking the agent is enough. It stores the " + usefulCount + " ideas that serve a goal and leaves out ideas " + noGoalNames + ".";
        }
        message.set(text);
        stats.set([
            { label: "useful ideas stored", value: stored.length + " of " + usefulCount, tone: lost.length === 0 ? "good" : "warn" },
            { label: "useful ideas not stored", value: String(lost.length), tone: lost.length === 0 ? "muted" : "bad" },
            { label: "goals in context when asked", value: String(inContextCount + foundGoals.length) }
        ]);
    });

    figure.note("Model: the agent stores an idea when it is relevant to a goal in its context. The search is assumed to find every goal an idea relates to. A real search would miss some. Each idea here relates to at most one goal.");
});
