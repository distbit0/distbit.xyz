/* Loads interactive figures. A post marks a figure with <div data-viz="figure-name">fallback text</div>;
   this script then loads assets/viz/core.js and assets/viz/figures/figure-name.js. */
(function () {
    "use strict";
    var hosts = document.querySelectorAll("[data-viz]");
    if (!hosts.length) { return; }
    var names = [];
    Array.prototype.forEach.call(hosts, function (host) {
        var name = host.getAttribute("data-viz");
        if (/^[a-z0-9-]+$/.test(name) && names.indexOf(name) === -1) { names.push(name); }
    });
    var sources = ["/assets/viz/core.js"].concat(names.map(function (name) {
        return "/assets/viz/figures/" + name + ".js";
    }));
    sources.forEach(function (source) {
        var script = document.createElement("script");
        script.src = source;
        script.async = false;
        document.body.appendChild(script);
    });
})();
