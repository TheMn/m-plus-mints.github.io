/* Section 4 map: "Where a degree is common, and where it is rare"
 * Choropleth of the share of adults (25+) with a bachelor's degree or
 * higher, by U.S. state. Data: data/degree_by_state.json, built by
 * scripts/prepare_map_data.py from U.S. Census Bureau ACS 2024 1-year,
 * table B15003 (via Census Reporter).
 *
 * Projection: Albers USA (d3.geoAlbersUsa), an equal-area conic
 * projection made for the United States. Equal-area matters for a
 * choropleth: states keep their true relative areas, so big states do
 * not look more important than they are, and Alaska/Hawaii are shown
 * as insets. Colours come from CSS classes in style.css (map-0..5):
 * yellow-orange, because this is a different measure from the purple A-grade
 * share in section 2. No inline styles.
 * Shared helpers (tip, showTip, moveTip, hideTip, makeSvg, hoverOn,
 * hoverOff, pct) come from js/charts.js, loaded before this file.
 */

const MAP_BINS = [28, 32, 36, 40, 44]; // thresholds -> map-0 … map-5
const moe = row => `± ${row.moe_90_pct_points.toFixed(1)} pts`;
const mapClass = v => `map-${MAP_BINS.filter(t => v >= t).length}`;

function buildMapLegend() {
    const labels = ["under 28%", "28–32%", "32–36%", "36–40%", "40–44%", "44% or more"];
    drawLegend(document.querySelector('[data-legend="map"]'), labels.map((label, i) => ({ cls: `map-${i}`, label })));
}

async function drawMap() {
    const [us, data] = await Promise.all([
        d3.json("https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json"),
        d3.json("data/degree_by_state.json"),
    ]);
    const byFips = new Map(data.states.map(d => [d.fips, d]));
    const states = topojson.feature(us, us.objects.states).features;
    const borders = topojson.mesh(us, us.objects.states, (a, b) => a !== b);

    const width = 820, height = 500;
    const svg = makeSvg("#chart-map", width, height,
        "Map of the United States: share of adults aged 25 and over with a bachelor's degree or higher, by state, 2024");
    const projection = d3.geoAlbersUsa().fitExtent([[8, 40], [width - 8, height - 8]],
        { type: "FeatureCollection", features: states });
    const path = d3.geoPath(projection);

    const marks = svg.append("g").selectAll("path").data(states).join("path")
        .attr("class", d => {
            const row = byFips.get(d.id);
            return `mark ${row ? mapClass(row.bachelor_or_higher_pct) : "map-nodata"}`;
        })
        .attr("d", path)
        .call(animate, "fade", d => {  // from the lowest share to the highest
            const row = byFips.get(d.id);
            return row ? Math.max(0, row.bachelor_or_higher_pct - 24) * 45 : 0;
        });

    // A thin outer edge keeps the palest states distinct from the card.
    svg.append("path").attr("class", "map-coast").attr("d", path(topojson.mesh(us, us.objects.states, (a, b) => a === b)));
    svg.append("path").attr("class", "map-borders").attr("d", path(borders));

    // Outline and label Illinois, the state sections 2–3 are about. The label sits off the map, in clear space.
    const illinois = states.find(d => d.properties.name === "Illinois");
    const [ix, iy] = path.centroid(illinois);
    svg.append("path").attr("class", "map-outline").attr("d", path(illinois));
    svg.append("line").attr("class", "map-leader").attr("x1", ix).attr("x2", ix).attr("y1", 34).attr("y2", path.bounds(illinois)[0][1]);
    svg.append("text").attr("class", "value-label").attr("x", ix).attr("y", 26).attr("text-anchor", "middle")
        .text(`Illinois ${pct(byFips.get(illinois.id).bachelor_or_higher_pct)}`);

    marks
        .on("mousemove", (event, d) => {
            const row = byFips.get(d.id);
            hoverOn(svg, marks.filter(m => m === d));
            showTip(event, `<div class="tt-title">${d.properties.name}</div>` +
                (row
                    ? `<div class="tt-row">Bachelor's degree or higher (25+)<span class="tt-value">${pct(row.bachelor_or_higher_pct)}</span></div>` +
                      `<div class="tt-row">Margin of error (90% confidence)<span class="tt-value">${moe(row)}</span></div>`
                    : `<div class="tt-row">No data</div>`));
        })
        .on("mouseleave", () => hoverOff(svg));

    addTable("#chart-map", ["State", "Bachelor's degree or higher, age 25+", "Margin of error (90% confidence)"],
        data.states.map(d => [d.state, pct(d.bachelor_or_higher_pct), moe(d)]));
}

buildMapLegend();
whenTabOpens("map", () => drawMap().catch(err => {
    console.error(err);
    d3.select("#chart-map").append("p").attr("class", "chart-note")
        .text("The map could not be loaded. If you opened this file directly, serve the folder over HTTP instead.");
}));
