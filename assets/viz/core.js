/* Shared helpers and styles for the interactive figures on distbit.xyz posts.
   A figure file calls DistbitViz.register(name, render). See _viz-dev/README.md. */
(function () {
    "use strict";
    if (window.DistbitViz) { return; }

    var SVG_NAMESPACE = "http://www.w3.org/2000/svg";

    var colors = {
        ink: "#ededed",
        strong: "#ffffff",
        muted: "#a0a0a0",
        faint: "#6a6a6a",
        grid: "#242424",
        line: "#3a3a3a",
        panel: "#0b0b0b",
        green: "#00ff00",
        cyan: "#00d5ff",
        amber: "#ffb400",
        pink: "#ff5fa2",
        violet: "#b18cff",
        red: "#ff5252"
    };

    var STYLE = [
        ".dv{box-sizing:border-box;max-width:680px;margin:34px auto;padding:18px 16px 16px;border:1px solid " + colors.line + ";border-radius:6px;background:" + colors.panel + ";color:" + colors.ink + ";font:15px/1.5 'Helvetica Neue',Helvetica,Arial,sans-serif;letter-spacing:0;text-align:left}",
        ".dv *{box-sizing:border-box}",
        ".dv-title{font-size:16px;font-weight:600;color:" + colors.strong + ";margin:0 0 4px;line-height:1.35}",
        ".dv-lede{font-size:14px;color:" + colors.muted + ";margin:0 0 12px;line-height:1.5}",
        ".dv-controls{display:grid;gap:12px;margin:12px 0}",
        ".dv-control-head{display:flex;justify-content:space-between;align-items:baseline;gap:12px;font:13px/1.4 'Liberation Mono',Menlo,Consolas,monospace;color:" + colors.muted + "}",
        ".dv-control-head output{color:" + colors.green + ";white-space:nowrap}",
        ".dv input[type=range]{width:100%;height:30px;margin:0;accent-color:" + colors.green + ";background:transparent;cursor:pointer}",
        ".dv-choice{display:flex;flex-wrap:wrap;gap:6px;margin-top:5px}",
        ".dv button{font:13px/1.3 'Liberation Mono',Menlo,Consolas,monospace;color:" + colors.ink + ";background:transparent;border:1px solid " + colors.line + ";border-radius:4px;padding:7px 10px;cursor:pointer;min-height:34px}",
        ".dv button:hover{border-color:" + colors.muted + "}",
        ".dv button[aria-pressed=true]{color:#000;background:" + colors.green + ";border-color:" + colors.green + "}",
        ".dv button:disabled{color:" + colors.faint + ";cursor:default;border-color:" + colors.grid + "}",
        ".dv button:focus-visible,.dv input:focus-visible{outline:2px solid " + colors.cyan + ";outline-offset:2px}",
        ".dv-toggle{display:flex;align-items:center;gap:8px;font:13px/1.4 'Liberation Mono',Menlo,Consolas,monospace;color:" + colors.muted + ";cursor:pointer}",
        ".dv-toggle input{width:18px;height:18px;accent-color:" + colors.green + "}",
        ".dv-stepper{display:flex;align-items:center;gap:8px;margin-top:5px}",
        ".dv-stepper-label{flex:1;min-width:0;font-size:14px;color:" + colors.ink + "}",
        ".dv-svg{display:block;width:100%;max-width:540px;height:auto;margin:8px auto;overflow:visible}",
        ".dv-svg text{font-family:'Helvetica Neue',Helvetica,Arial,sans-serif}",
        ".dv-svg text.dv-mono{font-family:'Liberation Mono',Menlo,Consolas,monospace}",
        ".dv-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:8px;margin:10px 0}",
        ".dv-stat{border:1px solid " + colors.grid + ";border-radius:4px;padding:8px 10px;min-width:0}",
        ".dv-stat-label{font:11px/1.35 'Liberation Mono',Menlo,Consolas,monospace;letter-spacing:.03em;color:" + colors.muted + "}",
        ".dv-stat-value{font:17px/1.4 'Liberation Mono',Menlo,Consolas,monospace;color:" + colors.strong + ";overflow-wrap:anywhere}",
        ".dv-stat-value.dv-good{color:" + colors.green + "}.dv-stat-value.dv-bad{color:" + colors.red + "}.dv-stat-value.dv-accent{color:" + colors.cyan + "}.dv-stat-value.dv-warn{color:" + colors.amber + "}.dv-stat-value.dv-muted{color:" + colors.muted + "}",
        ".dv-message{font-size:14.5px;line-height:1.55;color:" + colors.ink + ";margin:10px 0;padding:9px 11px;border-left:2px solid " + colors.green + ";background:#111}",
        ".dv-note{font-size:13px;line-height:1.5;color:" + colors.muted + ";margin:10px 0 0}",
        ".dv-legend{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:13px;color:" + colors.muted + ";margin:6px 0}",
        ".dv-legend span{display:inline-flex;align-items:center;gap:6px}",
        ".dv-legend i{display:inline-block;width:14px;height:3px;border-radius:1px}",
        ".dv-error{font-size:13px;color:" + colors.red + ";margin-top:8px}",
        ".dv-table{width:100%;border-collapse:collapse;font:13px/1.4 'Liberation Mono',Menlo,Consolas,monospace;margin:8px 0}",
        ".dv-table th,.dv-table td{padding:6px 8px;border-top:1px solid " + colors.grid + ";text-align:right;color:" + colors.ink + "}",
        ".dv-table th{color:" + colors.muted + ";font-weight:400;border-top:0}",
        ".dv-table th:first-child,.dv-table td:first-child{text-align:left}",
        ".dv-scroll{overflow-x:auto}",
        "@media (max-width:480px){.dv{padding:14px 12px 12px;margin:26px auto}}"
    ].join("\n");

    function injectStyle() {
        if (document.getElementById("dv-style")) { return; }
        var style = document.createElement("style");
        style.id = "dv-style";
        style.textContent = STYLE;
        document.head.appendChild(style);
    }

    function htmlElement(tag, className, text) {
        var element = document.createElement(tag);
        if (className) { element.className = className; }
        if (text !== undefined && text !== null) { element.textContent = text; }
        return element;
    }

    function svgElement(tag, attributes, text) {
        var element = document.createElementNS(SVG_NAMESPACE, tag);
        Object.keys(attributes || {}).forEach(function (key) {
            if (attributes[key] !== undefined && attributes[key] !== null) {
                element.setAttribute(key, attributes[key]);
            }
        });
        if (text !== undefined && text !== null) { element.textContent = text; }
        return element;
    }

    /* Round half away from zero on the number's shortest decimal form, so 0.045 shows as 0.05 rather than the 0.04
       that its binary value would round to. */
    function roundDecimal(value, places) {
        var shifted = Number(Math.abs(value) + "e" + places);
        if (!isFinite(shifted)) {
            return value;
        }
        var rounded = Number(Math.round(shifted) + "e-" + places);
        return value < 0 ? -rounded : rounded;
    }

    var format = {
        number: function (value, digits) {
            var places = digits === undefined ? 0 : digits;
            return roundDecimal(Number(value), places).toLocaleString("en-US", { minimumFractionDigits: places, maximumFractionDigits: places });
        },
        money: function (value, digits) {
            var sign = value < 0 ? "-" : "";
            return sign + "$" + format.number(Math.abs(value), digits);
        },
        signedMoney: function (value, digits) {
            var sign = value < 0 ? "-" : "+";
            return sign + "$" + format.number(Math.abs(value), digits);
        },
        percent: function (fraction, digits) {
            return format.number(fraction * 100, digits) + "%";
        }
    };

    function clamp(value, minimum, maximum) {
        return Math.min(maximum, Math.max(minimum, value));
    }

    /* Evenly spaced values from start to stop inclusive. */
    function range(start, stop, count) {
        var values = [];
        for (var index = 0; index < count; index += 1) {
            values.push(start + (stop - start) * index / (count - 1));
        }
        return values;
    }

    function createPlot(figure, options) {
        var settings = options || {};
        var width = settings.width || 380;
        var height = settings.height || 230;
        var margin = { top: 26, right: 14, bottom: 38, left: 46 };
        Object.keys(settings.margin || {}).forEach(function (side) { margin[side] = settings.margin[side]; });
        var svg = svgElement("svg", {
            viewBox: "0 0 " + width + " " + height,
            "class": "dv-svg",
            role: "img",
            "aria-label": settings.label || figure.name
        });
        figure.root.appendChild(svg);
        var xDomain = [0, 1];
        var yDomain = [0, 1];

        var plot = {
            svg: svg,
            width: width,
            height: height,
            margin: margin,
            clear: function () {
                while (svg.firstChild) { svg.removeChild(svg.firstChild); }
            },
            /* Set the data ranges that px() and py() map onto the plot area. */
            domain: function (xRange, yRange) {
                xDomain = xRange;
                yDomain = yRange;
            },
            px: function (value) {
                return margin.left + (value - xDomain[0]) / (xDomain[1] - xDomain[0]) * (width - margin.left - margin.right);
            },
            py: function (value) {
                return height - margin.bottom - (value - yDomain[0]) / (yDomain[1] - yDomain[0]) * (height - margin.top - margin.bottom);
            },
            /* Append any SVG element in raw viewBox coordinates. */
            el: function (tag, attributes, text) {
                var element = svgElement(tag, attributes, text);
                svg.appendChild(element);
                return element;
            },
            /* Raw-coordinate text. style: anchor, color, size, weight, mono. */
            text: function (x, y, content, style) {
                var look = style || {};
                return plot.el("text", {
                    x: x, y: y,
                    "text-anchor": look.anchor || "start",
                    fill: look.color || colors.ink,
                    "font-size": look.size || 12,
                    "font-weight": look.weight || 400,
                    "class": look.mono ? "dv-mono" : null
                }, content);
            },
            /* Raw-coordinate wrapped text, centred on x. Returns the number of lines. */
            textBlock: function (x, y, content, style) {
                var look = style || {};
                var size = look.size || 12;
                var maxWidth = look.width || 120;
                var lineHeight = look.lineHeight || size * 1.3;
                var maxChars = Math.max(4, Math.floor(maxWidth / (size * 0.54)));
                var lines = [];
                var current = "";
                String(content).split(/\s+/).forEach(function (word) {
                    var candidate = current ? current + " " + word : word;
                    if (candidate.length > maxChars && current) {
                        lines.push(current);
                        current = word;
                    } else {
                        current = candidate;
                    }
                });
                if (current) { lines.push(current); }
                lines.forEach(function (line, index) {
                    plot.text(x, y + index * lineHeight, line, {
                        anchor: look.anchor || "middle", color: look.color, size: size, weight: look.weight, mono: look.mono
                    });
                });
                return lines.length;
            },
            /* Axes, grid and tick labels in data coordinates. Call after domain(). */
            axes: function (axisOptions) {
                var axis = axisOptions || {};
                var left = margin.left;
                var right = width - margin.right;
                var top = margin.top;
                var bottom = height - margin.bottom;
                (axis.yTicks || []).forEach(function (tick) {
                    var y = plot.py(tick);
                    if (axis.grid !== false) {
                        plot.el("line", { x1: left, y1: y, x2: right, y2: y, stroke: colors.grid, "stroke-width": 1 });
                    }
                    plot.text(left - 6, y + 4, axis.yFormat ? axis.yFormat(tick) : String(tick), { anchor: "end", color: colors.muted, size: 11, mono: true });
                });
                (axis.xTicks || []).forEach(function (tick) {
                    var x = plot.px(tick);
                    plot.el("line", { x1: x, y1: bottom, x2: x, y2: bottom + 4, stroke: colors.line, "stroke-width": 1 });
                    plot.text(x, bottom + 16, axis.xFormat ? axis.xFormat(tick) : String(tick), { anchor: "middle", color: colors.muted, size: 11, mono: true });
                });
                plot.el("line", { x1: left, y1: bottom, x2: right, y2: bottom, stroke: colors.line, "stroke-width": 1 });
                plot.el("line", { x1: left, y1: top, x2: left, y2: bottom, stroke: colors.line, "stroke-width": 1 });
                if (axis.xLabel) {
                    plot.text((left + right) / 2, height - 5, axis.xLabel, { anchor: "middle", color: colors.muted, size: 11.5 });
                }
                if (axis.yLabel) {
                    plot.text(4, 12, axis.yLabel, { anchor: "start", color: colors.muted, size: 11.5 });
                }
            },
            /* points: array of [x, y] in data coordinates. style: color, width, dash, opacity. */
            line: function (points, style) {
                var look = style || {};
                var path = points.map(function (point, index) {
                    return (index === 0 ? "M" : "L") + plot.px(point[0]).toFixed(1) + "," + plot.py(point[1]).toFixed(1);
                }).join(" ");
                return plot.el("path", {
                    d: path, fill: "none",
                    stroke: look.color || colors.green,
                    "stroke-width": look.width || 2,
                    "stroke-dasharray": look.dash || null,
                    "stroke-linejoin": "round",
                    opacity: look.opacity === undefined ? 1 : look.opacity
                });
            },
            /* Filled area between the points and a baseline y value. */
            area: function (points, baseline, style) {
                var look = style || {};
                if (!points.length) { return null; }
                var path = points.map(function (point, index) {
                    return (index === 0 ? "M" : "L") + plot.px(point[0]).toFixed(1) + "," + plot.py(point[1]).toFixed(1);
                }).join(" ");
                path += " L" + plot.px(points[points.length - 1][0]).toFixed(1) + "," + plot.py(baseline).toFixed(1);
                path += " L" + plot.px(points[0][0]).toFixed(1) + "," + plot.py(baseline).toFixed(1) + " Z";
                return plot.el("path", { d: path, fill: look.color || colors.green, opacity: look.opacity === undefined ? 0.18 : look.opacity, stroke: "none" });
            },
            dot: function (x, y, style) {
                var look = style || {};
                return plot.el("circle", {
                    cx: plot.px(x), cy: plot.py(y), r: look.radius || 4,
                    fill: look.hollow ? colors.panel : (look.color || colors.green),
                    stroke: look.color || colors.green, "stroke-width": look.hollow ? 2 : 0
                });
            },
            /* Text at data coordinates. style adds dx, dy offsets in viewBox units. */
            label: function (x, y, content, style) {
                var look = style || {};
                return plot.text(plot.px(x) + (look.dx || 0), plot.py(y) + (look.dy || 0), content, look);
            },
            hline: function (y, style) {
                var look = style || {};
                return plot.el("line", {
                    x1: margin.left, x2: width - margin.right, y1: plot.py(y), y2: plot.py(y),
                    stroke: look.color || colors.muted, "stroke-width": look.width || 1, "stroke-dasharray": look.dash || "4 4"
                });
            },
            vline: function (x, style) {
                var look = style || {};
                return plot.el("line", {
                    x1: plot.px(x), x2: plot.px(x), y1: margin.top, y2: height - margin.bottom,
                    stroke: look.color || colors.muted, "stroke-width": look.width || 1, "stroke-dasharray": look.dash || "4 4"
                });
            },
            /* Rectangle between two data-coordinate corners. */
            rect: function (x0, y0, x1, y1, style) {
                var look = style || {};
                var left = Math.min(plot.px(x0), plot.px(x1));
                var top = Math.min(plot.py(y0), plot.py(y1));
                return plot.el("rect", {
                    x: left, y: top,
                    width: Math.max(0, Math.abs(plot.px(x1) - plot.px(x0))),
                    height: Math.max(0, Math.abs(plot.py(y1) - plot.py(y0))),
                    fill: look.color || colors.green,
                    opacity: look.opacity === undefined ? 1 : look.opacity,
                    stroke: look.stroke || "none",
                    rx: look.radius || 0
                });
            },
            /* Raw-coordinate box with centred wrapped text, for diagrams. */
            box: function (x, y, boxWidth, boxHeight, content, style) {
                var look = style || {};
                var size = look.size || 12;
                plot.el("rect", {
                    x: x, y: y, width: boxWidth, height: boxHeight, rx: 4,
                    fill: look.fill || "#111", stroke: look.color || colors.line, "stroke-width": look.strokeWidth || 1.2
                });
                var maxChars = Math.max(4, Math.floor((boxWidth - 10) / (size * 0.54)));
                var lineCount = Math.max(1, Math.ceil(String(content).length / maxChars));
                var words = String(content).split(/\s+/);
                var lines = [];
                var current = "";
                words.forEach(function (word) {
                    var candidate = current ? current + " " + word : word;
                    if (candidate.length > maxChars && current) { lines.push(current); current = word; } else { current = candidate; }
                });
                if (current) { lines.push(current); }
                lineCount = lines.length;
                var lineHeight = size * 1.3;
                var firstBaseline = y + boxHeight / 2 - (lineCount - 1) * lineHeight / 2 + size * 0.35;
                lines.forEach(function (line, index) {
                    plot.text(x + boxWidth / 2, firstBaseline + index * lineHeight, line, {
                        anchor: "middle", color: look.textColor || colors.ink, size: size, weight: look.weight
                    });
                });
            },
            /* Raw-coordinate arrow from (x1, y1) to (x2, y2). */
            arrow: function (x1, y1, x2, y2, style) {
                var look = style || {};
                var color = look.color || colors.muted;
                var angle = Math.atan2(y2 - y1, x2 - x1);
                var headLength = look.head || 7;
                plot.el("line", {
                    x1: x1, y1: y1,
                    x2: x2 - Math.cos(angle) * headLength * 0.8, y2: y2 - Math.sin(angle) * headLength * 0.8,
                    stroke: color, "stroke-width": look.width || 1.5, "stroke-dasharray": look.dash || null
                });
                var leftX = x2 - headLength * Math.cos(angle - 0.45);
                var leftY = y2 - headLength * Math.sin(angle - 0.45);
                var rightX = x2 - headLength * Math.cos(angle + 0.45);
                var rightY = y2 - headLength * Math.sin(angle + 0.45);
                plot.el("polygon", {
                    points: x2 + "," + y2 + " " + leftX.toFixed(1) + "," + leftY.toFixed(1) + " " + rightX.toFixed(1) + "," + rightY.toFixed(1),
                    fill: color
                });
            }
        };
        return plot;
    }

    var instanceCounts = {};

    function createFigure(host, name) {
        var fallbackText = host.textContent;
        host.textContent = "";
        host.classList.add("dv");
        host.setAttribute("role", "group");
        instanceCounts[name] = (instanceCounts[name] || 0) + 1;
        var idPrefix = "dv-" + name + (instanceCounts[name] > 1 ? "-" + instanceCounts[name] : "") + "-";
        var drawFunction = null;
        var controlsContainer = null;

        function controlsHost() {
            if (!controlsContainer) {
                controlsContainer = htmlElement("div", "dv-controls");
                host.appendChild(controlsContainer);
            }
            return controlsContainer;
        }

        var figure = {
            name: name,
            root: host,
            fallbackText: fallbackText,
            redraw: function () {
                if (drawFunction) { drawFunction(); }
            },
            /* Register the function that redraws everything from the current control values. */
            draw: function (drawCallback) {
                drawFunction = drawCallback;
            },
            title: function (text) {
                var element = htmlElement("div", "dv-title", text);
                host.appendChild(element);
                return element;
            },
            /* One sentence under the title telling the reader what to try. */
            lede: function (text) {
                var element = htmlElement("div", "dv-lede", text);
                host.appendChild(element);
                return element;
            },
            /* Small print at the bottom: assumptions and what the model leaves out. */
            note: function (text) {
                var element = htmlElement("div", "dv-note", text);
                host.appendChild(element);
                return element;
            },
            /* Start a new block of controls below whatever was added last. */
            controls: function () {
                controlsContainer = htmlElement("div", "dv-controls");
                host.appendChild(controlsContainer);
                return controlsContainer;
            },
            /* options: id, label, min, max, step, value, format(value). Returns { value, set(value) }. */
            slider: function (options) {
                var wrapper = htmlElement("div", "dv-control");
                var head = htmlElement("div", "dv-control-head");
                var label = htmlElement("label", null, options.label);
                var output = htmlElement("output");
                var input = htmlElement("input");
                input.type = "range";
                input.id = idPrefix + options.id;
                input.min = options.min;
                input.max = options.max;
                input.step = options.step === undefined ? 1 : options.step;
                input.value = options.value;
                label.htmlFor = input.id;
                var formatValue = options.format || function (value) { return String(value); };
                function refresh() { output.textContent = formatValue(Number(input.value)); }
                input.addEventListener("input", function () { refresh(); figure.redraw(); });
                refresh();
                head.appendChild(label);
                head.appendChild(output);
                wrapper.appendChild(head);
                wrapper.appendChild(input);
                controlsHost().appendChild(wrapper);
                return {
                    input: input,
                    get value() { return Number(input.value); },
                    set: function (value) { input.value = value; refresh(); }
                };
            },
            /* options: id, label, options: [{ value, label }], value. Returns { value, set(value) }. */
            choice: function (options) {
                var wrapper = htmlElement("div", "dv-control");
                wrapper.setAttribute("data-control", options.id);
                if (options.label) {
                    var head = htmlElement("div", "dv-control-head");
                    head.appendChild(htmlElement("span", null, options.label));
                    wrapper.appendChild(head);
                }
                var group = htmlElement("div", "dv-choice");
                group.setAttribute("role", "group");
                var selected = options.value === undefined ? options.options[0].value : options.value;
                var buttons = [];
                function refresh() {
                    buttons.forEach(function (button) {
                        button.setAttribute("aria-pressed", String(button.getAttribute("data-value") === String(selected)));
                    });
                }
                options.options.forEach(function (option) {
                    var button = htmlElement("button", null, option.label);
                    button.type = "button";
                    button.setAttribute("data-value", String(option.value));
                    button.addEventListener("click", function () {
                        selected = option.value;
                        refresh();
                        figure.redraw();
                    });
                    buttons.push(button);
                    group.appendChild(button);
                });
                refresh();
                wrapper.appendChild(group);
                controlsHost().appendChild(wrapper);
                return {
                    get value() { return selected; },
                    set: function (value) { selected = value; refresh(); }
                };
            },
            /* options: id, label, value. Returns { value } as a boolean. */
            toggle: function (options) {
                var label = htmlElement("label", "dv-toggle");
                var input = htmlElement("input");
                input.type = "checkbox";
                input.id = idPrefix + options.id;
                input.checked = Boolean(options.value);
                input.addEventListener("change", function () { figure.redraw(); });
                label.appendChild(input);
                label.appendChild(htmlElement("span", null, options.label));
                controlsHost().appendChild(label);
                return {
                    input: input,
                    get value() { return input.checked; }
                };
            },
            /* options: id, labels: [text per step], value. Previous and Next buttons. Returns { value } as a step index. */
            stepper: function (options) {
                var wrapper = htmlElement("div", "dv-control");
                wrapper.setAttribute("data-control", options.id);
                var row = htmlElement("div", "dv-stepper");
                var previous = htmlElement("button", null, "◀ Back");
                var next = htmlElement("button", null, "Next ▶");
                var text = htmlElement("div", "dv-stepper-label");
                previous.type = "button";
                next.type = "button";
                previous.setAttribute("data-value", "back");
                next.setAttribute("data-value", "next");
                var index = options.value || 0;
                var total = options.labels.length;
                function refresh() {
                    text.textContent = "Step " + (index + 1) + " of " + total + ": " + options.labels[index];
                    previous.disabled = index === 0;
                    next.disabled = index === total - 1;
                }
                previous.addEventListener("click", function () { index = Math.max(0, index - 1); refresh(); figure.redraw(); });
                next.addEventListener("click", function () { index = Math.min(total - 1, index + 1); refresh(); figure.redraw(); });
                refresh();
                row.appendChild(previous);
                row.appendChild(text);
                row.appendChild(next);
                wrapper.appendChild(row);
                controlsHost().appendChild(wrapper);
                return {
                    get value() { return index; },
                    set: function (value) { index = clamp(value, 0, total - 1); refresh(); }
                };
            },
            /* A plain button. The figure redraws after the handler runs. */
            button: function (label, handler) {
                var button = htmlElement("button", null, label);
                button.type = "button";
                button.addEventListener("click", function () { handler(); figure.redraw(); });
                controlsHost().appendChild(button);
                return button;
            },
            /* Key numbers as tiles. Returns { set([{ label, value, tone }]) }; tone is good, bad, accent, warn or muted. */
            stats: function () {
                var container = htmlElement("div", "dv-stats");
                host.appendChild(container);
                controlsContainer = null;
                return {
                    element: container,
                    set: function (items) {
                        container.textContent = "";
                        items.forEach(function (item) {
                            var tile = htmlElement("div", "dv-stat");
                            tile.appendChild(htmlElement("div", "dv-stat-label", item.label));
                            tile.appendChild(htmlElement("div", "dv-stat-value" + (item.tone ? " dv-" + item.tone : ""), item.value));
                            container.appendChild(tile);
                        });
                    }
                };
            },
            /* A sentence that explains the current state. Returns { set(text) }. */
            message: function () {
                var element = htmlElement("div", "dv-message");
                element.setAttribute("aria-live", "polite");
                host.appendChild(element);
                controlsContainer = null;
                return {
                    element: element,
                    set: function (text) { element.textContent = text; }
                };
            },
            /* items: [{ label, color, dash }]. */
            legend: function (items) {
                var container = htmlElement("div", "dv-legend");
                items.forEach(function (item) {
                    var entry = htmlElement("span");
                    var swatch = htmlElement("i");
                    if (item.dash) {
                        swatch.style.background = "repeating-linear-gradient(90deg," + item.color + " 0 4px,transparent 4px 7px)";
                    } else {
                        swatch.style.background = item.color;
                    }
                    entry.appendChild(swatch);
                    entry.appendChild(document.createTextNode(item.label));
                    container.appendChild(entry);
                });
                host.appendChild(container);
                controlsContainer = null;
                return container;
            },
            /* An SVG drawing surface. options: width, height, margin, label. */
            plot: function (options) {
                controlsContainer = null;
                return createPlot(figure, options);
            },
            /* A plain container for custom HTML such as a table (use class dv-table). */
            block: function (className) {
                var element = htmlElement("div", className || null);
                host.appendChild(element);
                controlsContainer = null;
                return element;
            },
            fail: function (error) {
                host.textContent = fallbackText;
                host.appendChild(htmlElement("div", "dv-error", "This figure could not load."));
                if (window.console && console.error) { console.error("DistbitViz figure " + name + " failed", error); }
            }
        };
        return figure;
    }

    function register(name, render) {
        injectStyle();
        var hosts = document.querySelectorAll('[data-viz="' + name + '"]');
        Array.prototype.forEach.call(hosts, function (host) {
            if (host.getAttribute("data-viz-mounted")) { return; }
            host.setAttribute("data-viz-mounted", "1");
            var figure = createFigure(host, name);
            try {
                render(figure);
                figure.redraw();
            } catch (error) {
                figure.fail(error);
            }
        });
    }

    window.DistbitViz = {
        register: register,
        colors: colors,
        format: format,
        clamp: clamp,
        range: range,
        html: htmlElement,
        svg: svgElement
    };
})();
