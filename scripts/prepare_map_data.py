#!/usr/bin/env python3
"""Build data/degree_by_state.json for Section 4 (the map).

Source: U.S. Census Bureau, American Community Survey 2024 1-year estimates,
table B15003 (Educational Attainment for the Population 25 Years and Over).
Retrieved via the Census Reporter API:
https://api.censusreporter.org/1.0/data/show/latest?table_ids=B15003&geo_ids=040|01000US
Census table: https://data.census.gov/table/ACSDT1Y2024.B15003

Bachelor's degree or higher = B15003_022E (bachelor's) + _023E (master's)
+ _024E (professional) + _025E (doctorate), divided by _001E (total 25+).

Margins of error are the published ones (90% confidence), combined with the
Census Bureau's formulas for derived estimates: the margin of a sum is the
root of the summed squares; for a proportion p = A / B it is
sqrt(moe_A^2 - p^2 * moe_B^2) / B, with a plus sign if the root is negative.
No numbers are invented: every value is computed from that download.
"""
import json
import math
import subprocess
from pathlib import Path

URL = ("https://api.censusreporter.org/1.0/data/show/latest"
       "?table_ids=B15003&geo_ids=040|01000US")


def main():
    # Census Reporter rejects some HTTP clients with 403; curl works.
    text = subprocess.run(
        ["curl", "-sL", "--max-time", "60", URL],
        capture_output=True, text=True, check=True).stdout
    payload = json.loads(text)
    release = payload["release"]["name"]  # e.g. "ACS 2024 1-year"
    rows = []
    for geoid, tables in payload["data"].items():
        if not geoid.startswith("04000US"):
            continue
        est = tables["B15003"]["estimate"]
        total = est["B15003001"]
        degree = sum(est[f"B150030{n}"] for n in (22, 23, 24, 25))
        err = tables["B15003"]["error"]
        p = degree / total
        var_degree = sum(err[f"B150030{n}"] ** 2 for n in (22, 23, 24, 25))
        var_total = (p * err["B15003001"]) ** 2
        var = var_degree - var_total if var_degree >= var_total else var_degree + var_total
        rows.append({
            "state": payload["geography"][geoid]["name"],
            "fips": geoid[-2:],
            "bachelor_or_higher_pct": round(100 * p, 1),
            "moe_90_pct_points": round(100 * math.sqrt(var) / total, 2),
        })
    rows.sort(key=lambda r: -r["bachelor_or_higher_pct"])
    out = {
        "release": release,
        "measure": "Percent of population 25+ with a bachelor's degree or higher",
        "source": "U.S. Census Bureau, ACS 2024 1-year, table B15003, via Census Reporter API",
        "source_url": "https://data.census.gov/table/ACSDT1Y2024.B15003",
        "states": rows,
    }
    path = Path(__file__).resolve().parent.parent / "data" / "degree_by_state.json"
    path.parent.mkdir(exist_ok=True)
    path.write_text(json.dumps(out, indent=2) + "\n")
    print(f"Wrote {path} ({len(rows)} states, {release})")
    print("Top:", rows[0], "Bottom:", rows[-1])
    print("Illinois:", next(r for r in rows if r["state"] == "Illinois"))


if __name__ == "__main__":
    main()
