/* Post: capital-efficiency-of-futures-and-irs. Idea: each of the three IRS margins is a rate gap times a length of
   time times the notional: the cashflows so far, the rest of the contract at the market rate, and a further move in
   the market rate before a defaulted-on party finds a new counterparty. */
DistbitViz.register("capeff-margin-areas", function (figure) {
    "use strict";
    var format = DistbitViz.format;
    var colors = DistbitViz.colors;
    var NOTIONAL = 100;
    var CONTRACT_FIXED_RATE = 1;
    var YEARS_ELAPSED = 1;
    var YEARS_REMAINING = 2;
    var CONTRACT_YEARS = YEARS_ELAPSED + YEARS_REMAINING;

    function percentText(rate) { return rate + "%"; }
    function pointsText(points) { return points + (points === 1 ? " point" : " points"); }

    figure.title("Each IRS margin is a rate gap times a length of time times the notional");
    figure.lede("A $100 contract with a 1% fixed rate, one year in, with two years left. Set the three rates. Each shaded area, times $100, is one margin.");

    var variableRate = figure.slider({
        id: "variable-rate", label: "avg variable rate so far", min: 0, max: 8, step: 0.5, value: 5, format: percentText
    });
    var marketRate = figure.slider({
        id: "market-rate", label: "market fixed rate now", min: 0, max: 6, step: 0.5, value: 3, format: percentText
    });
    var rateMove = figure.slider({
        id: "rate-move", label: "rate move before a new counterparty is found", min: 0, max: 2, step: 0.25, value: 0.5, format: pointsText
    });

    var plot = figure.plot({ width: 380, height: 262, margin: { top: 42, right: 12, bottom: 38, left: 40 }, label: "The three margins as areas between rates over the life of the contract" });
    figure.legend([
        { label: "matured cashflow margin", color: colors.cyan },
        { label: "contract NPV margin", color: colors.amber },
        { label: "default exposure margin", color: colors.pink, dash: true },
        { label: "contract fixed rate", color: colors.strong }
    ]);
    var message = figure.message();
    var stats = figure.stats();

    figure.draw(function () {
        var averageVariableRate = variableRate.value;
        var marketFixedRate = marketRate.value;
        var possibleMove = rateMove.value;
        var maturedGap = averageVariableRate - CONTRACT_FIXED_RATE;
        var marketGap = marketFixedRate - CONTRACT_FIXED_RATE;
        /* Positive amounts are owed by the fixed rate receiver, negative ones by the variable rate receiver. */
        var maturedCashflow = maturedGap / 100 * NOTIONAL * YEARS_ELAPSED;
        var contractNpv = marketGap / 100 * NOTIONAL * YEARS_REMAINING;
        var defaultExposureMargin = possibleMove / 100 * NOTIONAL * YEARS_REMAINING;
        var fixedReceiverTotal = Math.max(0, maturedCashflow) + Math.max(0, contractNpv) + defaultExposureMargin;
        var variableReceiverTotal = Math.max(0, -maturedCashflow) + Math.max(0, -contractNpv) + defaultExposureMargin;

        var lowestRate = marketFixedRate - possibleMove < 0 ? -2 : 0;
        plot.clear();
        plot.domain([0, CONTRACT_YEARS], [lowestRate, 8.5]);
        plot.axes({
            xTicks: [0, 1, 2, 3],
            xFormat: function (tick) { return tick === YEARS_ELAPSED ? tick + " (now)" : String(tick); },
            yTicks: lowestRate < 0 ? [-2, 0, 2, 4, 6, 8] : [0, 2, 4, 6, 8],
            yFormat: percentText,
            xLabel: "years since the contract began"
        });
        var elapsedCentre = plot.px(YEARS_ELAPSED / 2);
        var remainingCentre = plot.px(YEARS_ELAPSED + YEARS_REMAINING / 2);
        plot.text(elapsedCentre, 13, "so far: 1 year", { anchor: "middle", color: colors.muted, size: 11.5 });
        plot.text(elapsedCentre, 28, "avg variable " + percentText(averageVariableRate), { anchor: "middle", color: colors.cyan, size: 11.5 });
        plot.text(remainingCentre, 13, "left: 2 years", { anchor: "middle", color: colors.muted, size: 11.5 });
        plot.text(remainingCentre, 28, "market fixed " + percentText(marketFixedRate), { anchor: "middle", color: colors.amber, size: 11.5 });
        plot.text(plot.margin.left - 6, plot.py(CONTRACT_FIXED_RATE) + 4, percentText(CONTRACT_FIXED_RATE), { anchor: "end", color: colors.strong, size: 11, mono: true });

        plot.rect(0, CONTRACT_FIXED_RATE, YEARS_ELAPSED, averageVariableRate, { color: colors.cyan, opacity: 0.3 });
        plot.rect(YEARS_ELAPSED, CONTRACT_FIXED_RATE, CONTRACT_YEARS, marketFixedRate, { color: colors.amber, opacity: 0.3 });
        if (possibleMove > 0) {
            [1, -1].forEach(function (direction) {
                var movedRate = marketFixedRate + direction * possibleMove;
                plot.rect(YEARS_ELAPSED, marketFixedRate, CONTRACT_YEARS, movedRate, { color: colors.pink, opacity: 0.3 });
                plot.line([[YEARS_ELAPSED, movedRate], [CONTRACT_YEARS, movedRate]], { color: colors.pink, width: 1.5, dash: "4 3" });
            });
        }
        plot.vline(YEARS_ELAPSED, { color: colors.muted });
        plot.line([[0, CONTRACT_FIXED_RATE], [CONTRACT_YEARS, CONTRACT_FIXED_RATE]], { color: colors.strong, width: 1.5 });
        plot.line([[0, averageVariableRate], [YEARS_ELAPSED, averageVariableRate]], { color: colors.cyan, width: 2.5 });
        plot.line([[YEARS_ELAPSED, marketFixedRate], [CONTRACT_YEARS, marketFixedRate]], { color: colors.amber, width: 2.5 });

        /* Margin amounts on a dark backing, so a band edge passing behind does not strike through the number. */
        function amountLabel(yearsCentre, rateCentre, amount) {
            var centreX = plot.px(yearsCentre);
            var centreY = plot.py(rateCentre);
            plot.el("rect", { x: centreX - 24, y: centreY - 9, width: 48, height: 18, rx: 3, fill: colors.panel, opacity: 0.8 });
            plot.text(centreX, centreY + 4, format.money(amount, 2), { anchor: "middle", color: colors.strong, size: 12, weight: 600, mono: true });
        }
        if (Math.abs(maturedGap) >= 1) {
            amountLabel(YEARS_ELAPSED / 2, (averageVariableRate + CONTRACT_FIXED_RATE) / 2, Math.abs(maturedCashflow));
        }
        if (Math.abs(marketGap) >= 1) {
            amountLabel(YEARS_ELAPSED + YEARS_REMAINING / 2, (marketFixedRate + CONTRACT_FIXED_RATE) / 2, Math.abs(contractNpv));
        }

        var sentences = [];
        if (maturedGap > 0) {
            sentences.push("So far the fixed rate receiver has paid " + percentText(averageVariableRate) + " and received " + percentText(CONTRACT_FIXED_RATE) +
                " on $100 for 1 year, so owes " + format.money(maturedCashflow, 2) + " of matured cashflows.");
        } else if (maturedGap < 0) {
            sentences.push("So far the variable rate receiver has paid " + percentText(CONTRACT_FIXED_RATE) + " and received " + percentText(averageVariableRate) +
                " on $100 for 1 year, so owes " + format.money(-maturedCashflow, 2) + " of matured cashflows.");
        } else {
            sentences.push("So far both parties have paid " + percentText(CONTRACT_FIXED_RATE) + ", so neither owes matured cashflows.");
        }
        if (marketGap !== 0) {
            var npvPayer = marketGap > 0 ? "fixed rate receiver" : "variable rate receiver";
            var npvProtected = marketGap > 0 ? "variable rate receiver" : "fixed rate receiver";
            sentences.push("The market fixed rate is " + percentText(marketFixedRate) + " against the contract's " + percentText(CONTRACT_FIXED_RATE) +
                " with 2 years left, so the " + npvPayer + " posts a contract NPV margin of " + format.money(Math.abs(contractNpv), 2) +
                ". If they default, it pays for the " + npvProtected + " to take out a new contract at " + percentText(marketFixedRate) + ".");
        } else {
            sentences.push("The market fixed rate equals the contract's " + percentText(CONTRACT_FIXED_RATE) + ", so a new contract costs nothing extra and no contract NPV margin is needed.");
        }
        if (possibleMove > 0) {
            sentences.push("If the market rate moved " + pointsText(possibleMove) + " further before the new contract was found, it would cost " +
                format.money(defaultExposureMargin, 2) + " more, so each party posts " + format.money(defaultExposureMargin, 2) + " of default exposure margin.");
        } else {
            sentences.push("With no allowance for the market rate moving before a new counterparty is found, there is no default exposure margin.");
        }
        message.set(sentences.join(" "));

        stats.set([
            { label: "matured cashflow margin", value: format.money(Math.abs(maturedCashflow), 2), tone: "accent" },
            { label: "contract NPV margin", value: format.money(Math.abs(contractNpv), 2), tone: "warn" },
            { label: "default exposure margin, each party", value: format.money(defaultExposureMargin, 2) },
            { label: "fixed rate receiver posts in total", value: format.money(fixedReceiverTotal, 2) },
            { label: "variable rate receiver posts in total", value: format.money(variableReceiverTotal, 2) }
        ]);
    });

    figure.note("The post gives no formula for the default exposure margin. Here it is the contract NPV formula applied to a further move in the market fixed rate, which stands in for expected volatility over the time it takes to find a new counterparty: a rise is covered by the fixed rate receiver's margin and a fall by the variable rate receiver's. As in the post, nothing is discounted, and matured cashflows are held as margin although they could be paid out as they arise.");
});
