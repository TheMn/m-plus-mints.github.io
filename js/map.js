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
 * as insets. Colours come from CSS classes in style.css (heat-0..5),
 * the same sequential blue as the section 2 heatmap: no inline styles.
 * Shared helpers (tip, showTip, moveTip, hideTip, makeSvg, hoverOn,
 * hoverOff, pct) come from js/charts.js, loaded before this file.
 */

const MAP_BINS = [28, 32, 36, 40, 44]; // thresholds -> heat-0 … heat-5
const mapClass = v => `heat-${MAP_BINS.filter(t => v >= t).length}`;

function buildMapLegend() {
    const labels = ["under 28%", "28–32%", "32–36%", "36–40%", "40–44%", "44% or more"];
    d3.select('[data-legend="map"]').selectAll(".legend-item").data(labels).join("span")
        .attr("class", "legend-item")
        .html((label, i) => `<span class="swatch heat-${i}"></span>${label}`);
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
    const projection = d3.geoAlbersUsa().fitExtent([[8, 8], [width - 8, height - 8]],
        { type: "FeatureCollection", features: states });
    const path = d3.geoPath(projection);

    const marks = svg.append("g").selectAll("path").data(states).join("path")
        .attr("class", d => {
            const row = byFips.get(d.id);
            return `mark map-state ${row ? mapClass(row.bachelor_or_higher_pct) : "map-nodata"}` +
                (d.properties.name === "Illinois" ? " map-illinois" : "");
        })
        .attr("d", path);

    svg.append("path").attr("class", "map-borders").attr("d", path(borders));

    // Label Illinois, the state sections 2–3 are about.
    const illinois = states.find(d => d.properties.name === "Illinois");
    const [ix, iy] = path.centroid(illinois);
    svg.append("text").attr("class", "annotation map-label")
        .attr("x", ix + 10).attr("y", iy - 8)
        .text(`Illinois ${pct(byFips.get(illinois.id).bachelor_or_higher_pct)}`);

    marks
        .on("mousemove", (event, d) => {
            const row = byFips.get(d.id);
            hoverOn(svg, marks.filter(m => m === d));
            showTip(event, `<div class="tt-title">${d.properties.name}</div>` +
                (row
                    ? `<div class="tt-row">Bachelor's degree or higher (25+)<span class="tt-value">${pct(row.bachelor_or_higher_pct)}</span></div>`
                    : `<div class="tt-row">No data</div>`));
        })
        .on("mouseleave", () => hoverOff(svg));
}

buildMapLegend();
drawMap();
