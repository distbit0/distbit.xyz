/* Post: risks-associated-with-centralised-price-oracles. Idea: who can cause a bad or missing price depends on the
   oracle's legal status. If it is illegal or may become illegal, the risks come from its data providers and the state;
   if it is legal, five of the six come from the oracle company itself and the sixth is a hack. Every risk, and the
   actor it names, is taken from the post's list. */
DistbitViz.register("oracle-risks-legal-status", function (figure) {
    "use strict";
    var colors = DistbitViz.colors;

    var ACTORS = [
        { key: "providers", name: "data providers", color: colors.amber },
        { key: "state", name: "the state", color: colors.pink },
        { key: "company", name: "the oracle company", color: colors.cyan },
        { key: "attackers", name: "attackers", color: colors.red }
    ];
    /* The post's nine risks, shortened, each with the case it belongs to and the actor it names. */
    var RISKS = [
        { status: "illegal", actor: "providers", text: "Data providers collude, because they are no longer subject to legal accountability." },
        { status: "illegal", actor: "state", text: "The state arrests data providers or forces them to report incorrect data." },
        { status: "illegal", actor: "state", text: "Other state actions disrupt the oracle protocol, leading to incorrect reports." },
        { status: "legal", actor: "company", text: "The oracle goes out of business." },
        { status: "legal", actor: "attackers", text: "The oracle is hacked, because of its centralised design." },
        { status: "legal", actor: "company", text: "The oracle takes advantage of its position without technically violating its contract, so it cannot be sued." },
        { status: "legal", actor: "company", text: "The oracle demands a payment or bribe from platforms that depend on it, or threatens to cut them off." },
        { status: "legal", actor: "company", text: "The oracle stops offering some price sources after a change in its business model." },
        { status: "legal", actor: "company", text: "The oracle changes the parameters of its price feeds, not out of malice, and degrades their security." }
    ];
    var ACTOR_BOX = { top: 8, width: 86, height: 40, gap: 8 };
    var ORACLE_BOX = { x: 90, y: 104, width: 200, height: 34 };
    var PLATFORM_BOX = { x: 90, y: 166, width: 200, height: 34 };

    function actorByKey(key) {
        return ACTORS.filter(function (actor) { return actor.key === key; })[0];
    }

    figure.title("Who can break the price feed depends on the oracle's legal status");
    figure.lede("Switch the oracle's legal status and see which risks apply and who causes them.");
    var status = figure.choice({
        id: "status", label: "the centralised price oracle is",
        options: [
            { value: "illegal", label: "illegal, or at risk of it" },
            { value: "legal", label: "legal, and not at risk" }
        ],
        value: "illegal"
    });
    var plot = figure.plot({ width: 380, height: 208, label: "Who causes each risk, the oracle, and the platforms that depend on it" });
    var message = figure.message();
    var list = figure.block("dv-risk-list");
    var stats = figure.stats();

    figure.draw(function () {
        var risks = RISKS.filter(function (risk) { return risk.status === status.value; });
        var counts = {};
        ACTORS.forEach(function (actor) { counts[actor.key] = 0; });
        risks.forEach(function (risk) { counts[risk.actor] += 1; });

        plot.clear();
        ACTORS.forEach(function (actor, index) {
            var x = 4 + index * (ACTOR_BOX.width + ACTOR_BOX.gap);
            var active = counts[actor.key] > 0;
            if (active) {
                plot.arrow(x + ACTOR_BOX.width / 2, ACTOR_BOX.top + ACTOR_BOX.height + 19,
                    ORACLE_BOX.x + ORACLE_BOX.width / 2 + (index - 1.5) * 30, ORACLE_BOX.y - 2, { color: actor.color, width: 2 });
            }
            plot.el("rect", {
                x: x, y: ACTOR_BOX.top, width: ACTOR_BOX.width, height: ACTOR_BOX.height, rx: 4, fill: "#111",
                stroke: active ? actor.color : colors.faint, "stroke-width": active ? 2 : 1, "stroke-dasharray": active ? null : "4 3"
            });
            plot.textBlock(x + ACTOR_BOX.width / 2, ACTOR_BOX.top + 16, actor.name, { width: ACTOR_BOX.width - 8, size: 11, color: active ? colors.strong : colors.muted });
            plot.text(x + ACTOR_BOX.width / 2, ACTOR_BOX.top + ACTOR_BOX.height + 13, active ? counts[actor.key] + (counts[actor.key] === 1 ? " risk" : " risks") : "none",
                { anchor: "middle", size: 11, color: active ? actor.color : colors.muted });
        });
        plot.box(ORACLE_BOX.x, ORACLE_BOX.y, ORACLE_BOX.width, ORACLE_BOX.height, "centralised price oracle", { color: colors.ink, textColor: colors.strong });
        plot.arrow(ORACLE_BOX.x + ORACLE_BOX.width / 2, ORACLE_BOX.y + ORACLE_BOX.height, PLATFORM_BOX.x + PLATFORM_BOX.width / 2, PLATFORM_BOX.y - 2,
            { color: colors.muted, width: 2 });
        plot.text(ORACLE_BOX.x + ORACLE_BOX.width / 2 + 8, ORACLE_BOX.y + ORACLE_BOX.height + 17, "prices", { size: 11, color: colors.muted });
        plot.box(PLATFORM_BOX.x, PLATFORM_BOX.y, PLATFORM_BOX.width, PLATFORM_BOX.height, "platforms that depend on it", { color: colors.line, textColor: colors.ink });

        list.textContent = "";
        risks.forEach(function (risk) {
            var actor = actorByKey(risk.actor);
            var item = DistbitViz.html("div", null);
            item.style.borderLeft = "3px solid " + actor.color;
            item.style.padding = "2px 0 2px 10px";
            item.style.margin = "8px 0";
            var who = DistbitViz.html("div", null, actor.name);
            who.style.font = "11px/1.4 'Liberation Mono', Menlo, Consolas, monospace";
            who.style.color = actor.color;
            var what = DistbitViz.html("div", null, risk.text);
            what.style.fontSize = "14px";
            what.style.lineHeight = "1.45";
            what.style.color = colors.ink;
            item.appendChild(who);
            item.appendChild(what);
            list.appendChild(item);
        });

        if (status.value === "illegal") {
            message.set("If the oracle is illegal or may become illegal, the three risks come from its data providers and the state. The providers may collude once they are no longer legally accountable, and the state may arrest or coerce them, or disrupt the protocol so that it reports incorrect prices.");
        } else {
            message.set("If the oracle is legal, five of the six risks come from the oracle company itself: it goes out of business, exploits its position within its contract, demands payment, drops price sources, or changes its feeds. The sixth is a hack, made possible by its centralised design.");
        }
        stats.set([
            { label: "risks in this case", value: risks.length + " of " + RISKS.length },
            { label: "from the oracle company itself", value: String(counts.company), tone: counts.company > 0 ? "accent" : "muted" },
            { label: "from data providers or the state", value: String(counts.providers + counts.state), tone: counts.providers + counts.state > 0 ? "warn" : "muted" }
        ]);
    });

    figure.note("The risks and the actor each one names are the post's own, shortened. The figure groups them only by who causes them. It does not rank them or estimate how likely each is.");
});
