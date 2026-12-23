/* Section 5: one small picture per finding, two values on one scale.
 * The numbers come from the same files as the charts they summarise.
 */

function drawPair(id, { from, to, domain, format, label }) {
    const width = 360, height = 112, y = 62;
    const x = d3.scaleLinear().domain(domain).range([14, width - 14]);
    const svg = makeSvg(id, width, height, label);

    svg.append("line").attr("class", "pair-track").attr("x1", x(domain[0])).attr("x2", x(domain[1])).attr("y1", y).attr("y2", y);
    svg.append("rect").attr("class", "pair-link").attr("x", x(from.value)).attr("width", x(to.value) - x(from.value))
        .attr("y", y - 5).attr("height", 10).call(animate, "right", () => 300);

    [from, to].forEach((d, i) => {
        const side = i ? "start" : "end", nudge = i ? -9 : 9; // text runs outwards, so the two never meet
        svg.append("circle").attr("class", `dot ${d.cls}`).attr("r", 10).attr("cx", x(d.value)).attr("cy", y)
            .call(animate, "pop", () => i * 800);
        svg.append("text").attr("class", "pair-value").attr("x", x(d.value) + nudge).attr("y", y - 22)
            .attr("text-anchor", side).text(format(d.value)).call(animate, "fade", () => 100 + i * 800);
        svg.append("text").attr("class", "pair-name").attr("x", x(d.value) + nudge).attr("y", y + 34)
            .attr("text-anchor", side).text(d.name).call(animate, "fade", () => 100 + i * 800);
    });
}

whenTabOpens("conclusion", () => Promise.all([
    d3.json("data/grades_by_year.json"),
    d3.json("data/gpa_by_year.json"),
    d3.json("data/degree_by_state.json"),
]).then(([grades, averages, degrees]) => {
    const at = (rows, year) => rows.find(d => d.year === year);
    const state = name => degrees.states.find(d => d.state === name).bachelor_or_higher_pct;
    const whole = v => `${Math.round(v)}%`;

    drawPair("#chart-sum-grades", {
        from: { value: at(grades, 2006).A, name: "2006", cls: "fill-early" },
        to: { value: at(grades, 2025).A, name: "2025", cls: "fill-2025" },
        domain: [0, 100], format: whole,
        label: "Share of A grades on a scale from 0 to 100%: 46% in 2006, 71% in 2025",
    });
    drawPair("#chart-sum-averages", {
        from: { value: at(averages, 2006).p50, name: "2006", cls: "fill-early" },
        to: { value: at(averages, 2025).p50, name: "2025", cls: "fill-2025" },
        domain: [2, 4], format: gpa,
        label: "Typical course average on a scale from 2.0 to 4.0: 3.26 in 2006, 3.65 in 2025",
    });
    drawPair("#chart-sum-degrees", {
        from: { value: state("West Virginia"), name: "West Virginia", cls: "map-1" },
        to: { value: state("Massachusetts"), name: "Massachusetts", cls: "map-5" },
        domain: [0, 100], format: whole,
        label: "Adults with a degree on a scale from 0 to 100%: 24% in West Virginia, 48% in Massachusetts",
    });
}).catch(err => console.error(err))); // the text of each finding already states its numbers
