# m-plus-mints.github.io

**How AI Is Changing the Value of Grades and Degrees**: Data Visualization project, team M+Mints (University of Genoa, 2026).

Live site: https://m-plus-mints.github.io/

## Structure

| Path | What it is |
|---|---|
| `index.html` | The page: homepage (title, subtitle, introduction, footer), sections 2, 3 and 4 |
| `style.css` | All styling, including chart colours (SVG uses CSS classes only, no inline styles) |
| `js/charts.js` | Shared chart helpers (tooltip, hover, legends) + the section 2 charts, D3.js v7 |
| `js/distributions.js` | The section 3 charts |
| `js/map.js` | The section 4 choropleth map (Albers USA projection) |
| `scripts/prepare_map_data.py` | Builds `data/degree_by_state.json` from ACS table B15003 |
| `data/*.json` | Small pre-aggregated data files the charts load |
| `scripts/prepare_data.py` | Builds `data/*.json` from the raw UIUC GPA dataset |

## Section 2 charts ("Comparing categories")

Waffle, 100% stacked bar, grouped bar, bar chart, heatmap (all mandatory) + dumbbell plot (extra).

## Section 3 charts ("Time + distributions")

Each course section is reduced to one number, its average grade (GPA on the 0-4.0 scale), giving about 5,000 values a year.

- **Fan chart** (time, mandatory): median course GPA per year 2006-2025, with bands for the middle 50% and middle 80% of courses.
- **Split violin plot** (distribution, mandatory): course GPA by course level, 2019 vs 2025.
- **Box plot + jitter** (distribution): every course section in 12 large subjects in 2025.
- **Ridgeline plot** (time + distribution, extra): one smoothed distribution per year.

The smoothed curves are Gaussian kernel density estimates (bandwidth 0.07 GPA points), reflected at the 4.0 ceiling so no density spills past it. They are computed in `scripts/prepare_data.py`.

## Rebuilding the data

The raw dataset (~12 MB, 110,326 rows) is not committed. The script downloads it into `data/raw/` (git-ignored):

```bash
pip install pandas
python scripts/prepare_data.py
```

## Previewing locally

The charts load JSON with `fetch`, so open the site through a local server, not by double-clicking the file:

```bash
python -m http.server 8000
```

Then open http://localhost:8000.

## Section 4 map ("Where a degree is common, and where it is rare")

Choropleth map of the share of adults aged 25+ with a bachelor's degree or
higher, by U.S. state, 2024. Illinois is outlined to connect with sections
2–3. Darker (heat-0 … heat-5, same sequential blue as the section 2 heatmap)
means more graduates: Massachusetts 48.3%, Illinois 39.2%, West Virginia
24.4% (District of Columbia 65.5%, a city, not compared with states).

- **Projection:** Albers USA (`d3.geoAlbersUsa`), an equal-area conic
  projection standard for U.S. choropleths: states keep true relative
  areas, Alaska/Hawaii are insets.
- **Data:** U.S. Census Bureau, American Community Survey 2024 1-year,
  table B15003 (educational attainment, population 25+), retrieved via the
  Census Reporter API. Bachelor's or higher = B15003_022E+_023E+_024E+_025E
  over _001E. Rebuild with `python scripts/prepare_map_data.py`.
- **Shapes:** U.S. Census Bureau cartographic boundaries via the
  [us-atlas](https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json)
  package (CDN), decoded with topojson-client (CDN).
