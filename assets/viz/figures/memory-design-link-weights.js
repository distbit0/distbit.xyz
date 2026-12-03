/* Post: ai-agent-memory-optimisation-design. Idea: every less useful idea stored adds a link that can lead retrieval
   to a dead end; rating each retrieved idea and moving the weight of the link travelled makes those links fade, so
   later retrievals reach the useful ideas more often. */
DistbitViz.register("memory-design-link-weights", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;

    var START_WEIGHT = 0.5;
    var RATING_STEP = 0.3;
    var MAX_RETRIEVALS = 40;
    /* Row order of the linked ideas. Both useful ideas are always stored; the slider sets how many of the less
       useful ones are. */
    var ROW_PATTERN = ["less", "useful", "less", "less", "useful", "less", "less", "less"];
    var runNumber = 1;

    /* Small seeded generator (mulberry32) so a run can be replayed and checked. */
    function createRandom(seed) {
        var state = seed >>> 0;
        return function () {
            state = (state + 0x6D2B79F5) >>> 0;
            var mixed = Math.imul(state ^ (state >>> 15), state | 1);
            mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
            return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
        };
    }

    function buildLinks(lessUsefulCount) {
        var links = [];
        var lessUsefulAdded = 0;
        ROW_PATTERN.forEach(function (kind) {
            if (kind === "useful") {
                links.push({ useful: true, weight: START_WEIGHT });
            } else if (lessUsefulAdded < lessUsefulCount) {
                links.push({ useful: false, weight: START_WEIGHT });
                lessUsefulAdded += 1;
            }
        });
        return links;
    }

    function deadEndChance(links) {
        var total = 0;
        var lessUseful = 0;
        links.forEach(function (link) {
            total += link.weight;
            if (!link.useful) { lessUseful += link.weight; }
        });
        return lessUseful / total;
    }

    /* Each retrieval travels one link, chosen with chance in proportion to weight. The rating then moves that
       link's weight part of the way to 1 (useful) or to 0 (not useful). */
    function simulate(lessUsefulCount, retrievalCount, seed) {
        var random = createRandom(seed);
        var links = buildLinks(lessUsefulCount);
        var history = [];
        for (var retrieval = 0; retrieval < retrievalCount; retrieval += 1) {
            var totalWeight = links.reduce(function (sum, link) { return sum + link.weight; }, 0);
            var draw = random() * totalWeight;
            var cumulative = 0;
            var pickedIndex = links.length - 1;
            for (var index = 0; index < links.length; index += 1) {
                cumulative += links[index].weight;
                if (draw < cumulative) { pickedIndex = index; break; }
            }
            var picked = links[pickedIndex];
            var before = picked.weight;
            picked.weight = picked.useful ? before + RATING_STEP * (1 - before) : before - RATING_STEP * before;
            history.push({ index: pickedIndex, useful: picked.useful, before: before, after: picked.weight });
        }
        return { links: links, history: history };
    }

    figure.title("Usefulness ratings fade the links to less useful ideas");
    figure.lede("Each retrieval travels one link, and the LLM rates the idea it reaches. Move through the retrievals, then store more or fewer of the less useful ideas.");

    var retrievals = figure.slider({
        id: "retrievals", label: "retrievals rated so far", min: 0, max: MAX_RETRIEVALS, step: 1, value: 20,
        format: function (value) { return String(value); }
    });
    var stored = figure.slider({
        id: "stored", label: "less useful ideas stored", min: 0, max: 6, step: 1, value: 4,
        format: function (value) { return String(value); }
    });
    figure.button("another run", function () { runNumber += 1; });

    var plot = figure.plot({ width: 380, height: 306, label: "Links from the idea the agent is at, drawn by weight, and the outcome of each retrieval so far" });
    figure.legend([
        { label: "link to a useful idea", color: colors.green },
        { label: "link to a less useful idea", color: colors.amber },
        { label: "travelled in the latest retrieval", color: colors.strong, dash: true }
    ]);
    var message = figure.message();
    var stats = figure.stats();

    figure.draw(function () {
        var lessUsefulCount = stored.value;
        var retrievalCount = retrievals.value;
        var run = simulate(lessUsefulCount, retrievalCount, runNumber);
        var links = run.links;
        var latest = run.history.length ? run.history[run.history.length - 1] : null;
        var chanceBefore = deadEndChance(buildLinks(lessUsefulCount));
        var chanceNow = deadEndChance(links);
        var deadEnds = run.history.filter(function (entry) { return !entry.useful; }).length;

        plot.clear();
        var rowGap = 27;
        var boxHeight = 22;
        /* Centre the rows in the space above the two lanes, which fits all eight rows. */
        var rowTop = 22 + (ROW_PATTERN.length - links.length) * rowGap / 2;
        var firstCentre = rowTop + boxHeight / 2;
        var lastCentre = rowTop + (links.length - 1) * rowGap + boxHeight / 2;
        var hubCentre = (firstCentre + lastCentre) / 2;
        plot.text(374, rowTop - 8, "linked ideas, with link weight", { anchor: "end", color: colors.muted, size: 11 });

        links.forEach(function (link, index) {
            var centre = rowTop + index * rowGap + boxHeight / 2;
            var isLatest = latest !== null && latest.index === index;
            plot.el("line", {
                x1: 98, y1: hubCentre, x2: 250, y2: centre,
                stroke: link.useful ? colors.green : colors.amber, "stroke-width": (0.8 + 9 * link.weight).toFixed(2), "stroke-linecap": "butt",
                opacity: 0.9
            });
            if (isLatest) {
                plot.el("line", { x1: 98, y1: hubCentre, x2: 250, y2: centre, stroke: colors.strong, "stroke-width": 1.4, "stroke-dasharray": "5 4" });
            }
            plot.el("rect", {
                x: 250, y: centre - boxHeight / 2, width: 124, height: boxHeight, rx: 4,
                fill: "#111", stroke: isLatest ? colors.strong : colors.line, "stroke-width": isLatest ? 2 : 1.2
            });
            plot.text(257, centre + 4, link.useful ? "useful" : "less useful", { color: link.useful ? colors.green : colors.amber, size: 11.5 });
            plot.text(368, centre + 4, format.number(link.weight, 2), { anchor: "end", color: colors.strong, size: 11.5, mono: true });
        });
        plot.box(6, hubCentre - 20, 92, 40, "idea the agent is at", { color: colors.muted, size: 11.5 });

        /* One mark per retrieval so far, on the lane for its outcome. */
        var lanes = [
            { label: "retrievals that reached a useful idea", y: 264, useful: true },
            { label: "retrievals that hit a dead end", y: 294, useful: false }
        ];
        lanes.forEach(function (lane) {
            plot.text(6, lane.y - 9, lane.label, { color: colors.muted, size: 11 });
            plot.el("line", { x1: 6, y1: lane.y, x2: 374, y2: lane.y, stroke: colors.grid, "stroke-width": 1 });
        });
        run.history.forEach(function (entry, index) {
            var lane = entry.useful ? lanes[0] : lanes[1];
            var isLatest = index === run.history.length - 1;
            plot.el("rect", {
                x: 8 + index * 9.2, y: lane.y - 3.5, width: 7, height: 7,
                fill: entry.useful ? colors.green : colors.panel,
                stroke: isLatest ? colors.strong : (entry.useful ? colors.green : colors.amber), "stroke-width": 1.6
            });
        });

        var text;
        if (lessUsefulCount === 0) {
            text = "No less useful ideas are stored, so every link leads to a useful idea and no retrieval hits a dead end.";
        } else if (latest === null) {
            text = "Before any rating every link has the same weight. " + lessUsefulCount + " of the " + links.length + " links lead to less useful ideas, so a retrieval hits a dead end " +
                format.percent(chanceBefore) + " of the time. Each less useful idea stored adds another such link.";
        } else {
            var weightBefore = format.number(latest.before, 2);
            var weightAfter = format.number(latest.after, 2);
            var weightChange = weightBefore === weightAfter ?
                ", which leaves that link's weight at about " + weightAfter + ", close to the limit of " + (latest.useful ? "1" : "0") :
                ", so that link's weight went from " + weightBefore + " to " + weightAfter;
            text = "Retrieval " + retrievalCount + " travelled a link to a " + (latest.useful ? "useful" : "less useful") + " idea. The LLM rated the idea " +
                (latest.useful ? "useful" : "not useful") + weightChange +
                ". After " + retrievalCount + " rated " + (retrievalCount === 1 ? "retrieval" : "retrievals") + ", the chance that the next one hits a dead end is " +
                format.percent(chanceNow) + ", against " + format.percent(chanceBefore) + " before any rating.";
        }
        message.set(text);
        stats.set([
            { label: "chance the next retrieval hits a dead end", value: format.percent(chanceNow), tone: lessUsefulCount === 0 ? "muted" : "warn" },
            { label: "before any rating", value: format.percent(chanceBefore), tone: "muted" },
            { label: "dead ends so far, run " + runNumber, value: deadEnds + " of " + retrievalCount }
        ]);
    });

    figure.note("One simulated run of an illustrative model, not data. The agent travels a link with a chance in proportion to its weight. Every weight starts at 0.5, and each rating moves the travelled link's weight 30% of the way to 1 (useful) or to 0 (not useful). An idea here is useful or not in every context. The post does not fix these rules.");
});
