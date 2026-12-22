/* Page behaviour: tabs, theme switch, legend filters and data tables.
 * Loaded before the chart files, which use whenTabOpens() and addTable().
 */

/* ---------- Tabs: each section of the story is one tab, addressed by its #id ---------- */

const panels = Array.from(document.querySelectorAll("main > section"));
const tabLinks = Array.from(document.querySelectorAll(".tabs a"));
const siteTitle = document.title;
const waiting = new Map(); // section id -> functions to run the first time it opens
const opened = new Set();

/* Charts are only loaded and drawn when their tab is first opened. */
function whenTabOpens(id, fn) {
    if (opened.has(id)) fn();
    else waiting.set(id, [...(waiting.get(id) || []), fn]);
}
function openCharts(id) {
    opened.add(id);
    (waiting.get(id) || []).forEach(fn => fn());
    waiting.delete(id);
}

function showTab(moveFocus) {
    const target = document.getElementById(location.hash.slice(1));
    const panel = (target && target.closest("main > section")) || panels[0];

    panels.forEach(p => p.classList.toggle("is-active", p === panel));
    tabLinks.forEach(a => {
        if (a.hash === `#${panel.id}`) {
            a.setAttribute("aria-current", "page");
            const bar = a.parentElement;
            bar.scrollLeft = a.offsetLeft - bar.offsetLeft - (bar.clientWidth - a.offsetWidth) / 2;
            document.title = panel === panels[0] ? siteTitle : `${a.textContent} | ${siteTitle}`;
        } else {
            a.removeAttribute("aria-current");
        }
    });
    d3.select(".tooltip").classed("is-visible", false);
    openCharts(panel.id);

    if (moveFocus) {
        panel.tabIndex = -1;
        panel.focus({ preventScroll: true }); // screen readers continue from the new section
    }
    if (!target || target === panel) window.scrollTo(0, 0);
    else target.scrollIntoView();
}

window.addEventListener("hashchange", () => {
    if (location.hash !== "#content") showTab(true); // #content is the skip link
});
window.addEventListener("beforeprint", () => panels.forEach(p => openCharts(p.id)));

/* ---------- Theme ---------- */

const themeButton = document.getElementById("theme-toggle");
function labelThemeButton() {
    themeButton.textContent = document.documentElement.dataset.theme === "dark" ? "Light theme" : "Dark theme";
}
themeButton.addEventListener("click", () => {
    const root = document.documentElement;
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch (e) { /* storage blocked: lasts for this visit */ }
    labelThemeButton();
});
labelThemeButton();

/* ---------- Legends: pressing an entry singles out its marks; pressing it again shows all ---------- */

function drawLegend(node, items) {
    const buttons = d3.select(node).selectAll("button").data(items).join("button")
        .attr("type", "button").attr("class", "legend-item").attr("aria-pressed", "false")
        .html(d => `<span class="swatch ${d.cls}${d.dot ? " dot" : ""}${d.line ? " line" : ""}"></span>${d.label}`);

    buttons.on("click", function (event, picked) {
        const release = this.getAttribute("aria-pressed") === "true";
        buttons.attr("aria-pressed", d => String(!release && d === picked));
        const svg = d3.select(node.closest("figure")).select(".chart svg");
        items.forEach(d => svg.selectAll(`.${d.cls}`).classed("is-dimmed", !release && d !== picked));
    });
}

/* ---------- Data tables: the numbers behind each chart, for reading without the picture ---------- */

function addTable(chart, header, rows) {
    const figure = d3.select(document.querySelector(chart).closest("figure"));
    const box = figure.append("details").attr("class", "data-table");
    box.append("summary").text("Show the numbers");
    const table = box.append("div").attr("class", "table-scroll").attr("tabindex", 0).append("table");
    table.append("thead").append("tr").selectAll("th").data(header).join("th").attr("scope", "col").text(d => d);
    table.append("tbody").selectAll("tr").data(rows).join("tr").each(function (row) {
        d3.select(this).selectAll("*").data(row).join((enter) => enter.append((d, i) => document.createElement(i ? "td" : "th")))
            .text(d => d);
    });
    table.selectAll("tbody th").attr("scope", "row");
}

/* ---------- Small screens: say so when a chart is wider than its card ---------- */

document.querySelectorAll(".chart").forEach(chart => {
    const hint = document.createElement("p");
    hint.className = "swipe-hint";
    hint.textContent = "Swipe the chart sideways to see all of it.";
    chart.after(hint);
    new ResizeObserver(() => hint.classList.toggle("is-needed", chart.scrollWidth > chart.clientWidth + 4)).observe(chart);
    new MutationObserver(() => hint.classList.toggle("is-needed", chart.scrollWidth > chart.clientWidth + 4)).observe(chart, { childList: true });
});

showTab(false);
