# m-plus-mints.github.io

**How AI Is Changing the Value of Grades and Degrees**: Data Visualization project, team M+Mints (University of Genoa, 2026).

Live site: https://m-plus-mints.github.io/

## Structure

| Path | What it is |
|---|---|
| `index.html` | The page: homepage (title, subtitle, introduction, footer) + section 2 |
| `style.css` | All styling, including chart colours (SVG uses CSS classes only, no inline styles) |
| `js/charts.js` | The D3.js (v7) charts |
| `data/*.json` | Small pre-aggregated data files the charts load |
| `scripts/prepare_data.py` | Builds `data/*.json` from the raw UIUC GPA dataset |

## Section 2 charts ("Comparing categories")

Waffle, 100% stacked bar, grouped bar, bar chart, heatmap (all mandatory) + dumbbell plot (extra).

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
