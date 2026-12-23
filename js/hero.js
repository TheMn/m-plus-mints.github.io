/* Hero picture: 100 squares, one per 100 letter grades, filled for every A.
 * Same data as the first stacked bar chart (data/grades_by_year.json).
 */

d3.json("data/grades_by_year.json").then(data => {
    const step = 22, size = 19;
    const slider = document.getElementById("hero-year");
    const play = document.getElementById("hero-play");
    const cells = d3.select("#chart-hero").append("svg")
        .attr("viewBox", `0 0 ${step * 10 - 3} ${step * 10 - 3}`)
        .attr("role", "img").attr("aria-label", "100 squares, one for every 100 grades; the filled squares are A grades")
        .selectAll("rect").data(d3.range(100)).join("rect")
        .attr("class", "hero-cell")
        .attr("x", i => (i % 10) * step).attr("y", i => (9 - Math.floor(i / 10)) * step) // fills from the bottom up
        .attr("width", size).attr("height", size).attr("rx", 4);

    function show(year) {
        const share = Math.round(data.find(d => d.year === year).A);
        slider.value = year;
        cells.classed("is-a", i => i < share);
        document.getElementById("hero-count").textContent = share;
        document.getElementById("hero-year-label").textContent = year;
        document.getElementById("hero-note").textContent =
            year < 2020 ? "Before the pandemic, before ChatGPT"
                : year === 2020 ? "The pandemic year: the biggest single jump"
                    : year < 2023 ? "ChatGPT launches at the end of 2022"
                        : "After the launch of ChatGPT";
    }

    let timer = null;
    function stop() {
        if (timer) timer.stop();
        timer = null;
        play.textContent = "Replay";
    }
    function start() {
        let year = 2006;
        show(year);
        play.textContent = "Pause";
        timer = d3.interval(() => {
            year += 1;
            show(year);
            if (year === 2025) stop();
        }, 300);
    }

    play.addEventListener("click", () => (timer ? stop() : start()));
    slider.addEventListener("input", () => { stop(); show(+slider.value); });

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || !document.getElementById("introduction").classList.contains("is-active")) show(2025);
    else start();
}).catch(err => console.error(err));
