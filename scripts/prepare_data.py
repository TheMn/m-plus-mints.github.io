"""Pre-aggregate the UIUC GPA dataset into small JSON files for the D3 charts.

The raw CSV (110,326 course-section rows, ~12 MB) is far too big to ship to the
browser, so we summarise it here and the website only loads the JSON in data/.

Usage (from the repository root):
    python scripts/prepare_data.py

Source: https://github.com/wadefagen/datasets/tree/main/gpa
"""
import json
import urllib.request
from pathlib import Path

import pandas as pd

URL = "https://raw.githubusercontent.com/wadefagen/datasets/main/gpa/uiuc-gpa-dataset.csv"
ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw" / "uiuc-gpa-dataset.csv"
OUT = ROOT / "data"

# Letter grades only (W = withdrawal is not a grade, so it is left out).
GRADES = ["A+", "A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "D-", "F"]
BANDS = {
    "A": ["A+", "A", "A-"],
    "B": ["B+", "B", "B-"],
    "C": ["C+", "C", "C-"],
    "D/F": ["D+", "D", "D-", "F"],
}
BEFORE, AFTER = 2019, 2025  # last full pre-pandemic year vs. latest full year
FIRST, LAST = 2006, 2025    # years with both a Spring and a Fall term

# Schedule-type codes grouped into the course formats a reader understands.
FORMATS = {
    "Lecture": ["LEC", "LCD"],
    "Discussion": ["DIS"],
    "Lab": ["LAB", "LBD"],
    "Online": ["ONL", "OLC", "OLB", "OD", "Onl"],
}

# Twelve of the largest subjects in 2025 that also exist in 2019.
SUBJECTS = {
    "CS": "Computer Science",
    "BADM": "Business Administration",
    "CHEM": "Chemistry",
    "MATH": "Mathematics",
    "ACCY": "Accountancy",
    "FIN": "Finance",
    "ECE": "Electrical & Computer Eng.",
    "STAT": "Statistics",
    "ECON": "Economics",
    "PSYC": "Psychology",
    "MCB": "Molecular & Cellular Biology",
    "PHYS": "Physics",
}


def load() -> pd.DataFrame:
    if not RAW.exists():
        RAW.parent.mkdir(parents=True, exist_ok=True)
        print(f"Downloading {URL}")
        urllib.request.urlretrieve(URL, RAW)
    df = pd.read_csv(RAW, encoding="latin-1")
    # Spring + Fall only, so every year is comparable (summer/winter are small and irregular).
    df = df[df["Term"].isin(["Spring", "Fall"])].copy()
    df["graded"] = df[GRADES].sum(axis=1)
    # Band totals get a "band_" prefix so they never overwrite the raw "A"/"B"/"C" columns.
    for band, cols in BANDS.items():
        df[f"band_{band}"] = df[cols].sum(axis=1)
    return df


def share_a(frame: pd.DataFrame) -> float:
    return round(100 * frame["band_A"].sum() / frame["graded"].sum(), 1)


def level(number: int) -> str:
    if number >= 500:
        return "500+ (graduate)"
    return f"{number // 100}00-level"


def write(name: str, data) -> None:
    path = OUT / name
    path.write_text(json.dumps(data, indent=1))
    print(f"wrote {path.relative_to(ROOT)} ({path.stat().st_size / 1024:.1f} KB)")


def main() -> None:
    df = load()
    yrs = df[df["Year"].between(FIRST, LAST)]

    # 100% stacked bar: grade bands per year.
    by_year = yrs.groupby("Year")[[f"band_{b}" for b in BANDS] + ["graded"]].sum()
    write("grades_by_year.json", [
        {"year": int(y), "graded": int(r["graded"]),
         **{b: round(100 * r[f"band_{b}"] / r["graded"], 2) for b in BANDS}}
        for y, r in by_year.iterrows()
    ])

    # Waffle: grade bands, before vs. after.
    write("waffle.json", [
        {"year": y, **{b: round(100 * by_year.loc[y, f"band_{b}"] / by_year.loc[y, "graded"], 2) for b in BANDS}}
        for y in (BEFORE, AFTER)
    ])

    # Bar chart: share of A grades by course format, latest year.
    latest = df[df["Year"] == AFTER]
    write("a_by_format.json", [
        {"format": f, "shareA": share_a(latest[latest["Sched Type"].isin(codes)]),
         "graded": int(latest[latest["Sched Type"].isin(codes)]["graded"].sum())}
        for f, codes in FORMATS.items()
    ])

    # Grouped bar: share of A grades by course level, before vs. after.
    two = df[df["Year"].isin([BEFORE, AFTER])].copy()
    two["level"] = two["Number"].apply(level)
    write("a_by_level.json", [
        {"level": lv, **{str(y): share_a(g[g["Year"] == y]) for y in (BEFORE, AFTER)}}
        for lv, g in sorted(two.groupby("level"), key=lambda kv: kv[0])
    ])

    # Heatmap: share of A grades, subject x year.
    sub = yrs[yrs["Subject"].isin(SUBJECTS)]
    write("a_heatmap.json", [
        {"subject": SUBJECTS[s], "year": int(y), "shareA": share_a(g)}
        for (s, y), g in sub.groupby(["Subject", "Year"])
    ])

    # Dumbbell: share of A grades by subject, before vs. after.
    write("a_by_subject.json", [
        {"subject": SUBJECTS[s], **{str(y): share_a(g[g["Year"] == y]) for y in (BEFORE, AFTER)}}
        for s, g in two[two["Subject"].isin(SUBJECTS)].groupby("Subject")
    ])


if __name__ == "__main__":
    main()
