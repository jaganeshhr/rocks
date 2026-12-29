#!/usr/bin/env python3
"""Add rocks to rocks.csv, shifting exact coordinates before they are saved.

    python3 add_rocks.py private/my_rocks.csv

Input columns: name, type, place, lat, lon, precision, acquired, notes, photo
  precision "site"  exact coordinates: moved 250-750 m (about 500 m) in a random direction
  precision "area"  a town, county or region center: kept as given
  precision blank   treated as "site", so exact coordinates are never published by accident

Rocks already in rocks.csv (same name and place) are skipped. Their pins never
move again: fresh random shifts could be averaged to recover the real spot.
"""
import csv
import math
import secrets
import sys
from pathlib import Path

OUT = Path(__file__).with_name("rocks.csv")
FIELDS = ["name", "type", "place", "lat", "lon", "precision", "acquired", "notes", "photo", "sample"]
EARTH_M = 6371008.8


def shift(lat, lon):
    rng = secrets.SystemRandom()
    d = rng.uniform(250, 750) / EARTH_M
    b = rng.uniform(0, 2 * math.pi)
    p, l = math.radians(lat), math.radians(lon)
    p2 = math.asin(math.sin(p) * math.cos(d) + math.cos(p) * math.sin(d) * math.cos(b))
    l2 = l + math.atan2(math.sin(b) * math.sin(d) * math.cos(p), math.cos(d) - math.sin(p) * math.sin(p2))
    return math.degrees(p2), (math.degrees(l2) + 540) % 360 - 180


def key(row):
    return (row["name"].strip().lower(), row["place"].strip().lower())


def main(src):
    old = list(csv.DictReader(OUT.open(encoding="utf-8"))) if OUT.exists() else []
    seen = {key(r) for r in old}
    new, moved = [], {}
    with open(src, encoding="utf-8-sig", newline="") as f:
        for n, raw in enumerate(csv.DictReader(f), 2):
            row = {k: (raw.get(k) or "").strip() for k in FIELDS}
            if not row["name"] or key(row) in seen:
                print(f"line {n}: skipped (no name, or already on the map)")
                continue
            try:
                lat, lon = float(row["lat"]), float(row["lon"])
            except ValueError:
                sys.exit(f"line {n}: {row['name']} needs decimal lat and lon. Nothing was saved.")
            if not (-90 <= lat <= 90 and -180 <= lon <= 180):
                sys.exit(f"line {n}: {row['name']} has coordinates out of range. Nothing was saved.")
            if row["precision"].lower() == "area":
                row["precision"] = "area"
            else:
                row["precision"] = "site"
                # Rocks from one spot share one shift, so they stay together.
                lat, lon = moved.setdefault((lat, lon), shift(lat, lon))
            row["lat"], row["lon"] = f"{lat:.4f}", f"{lon:.4f}"
            seen.add(key(row))
            new.append(row)
    if any(not r["sample"] for r in new):  # real rocks replace the samples
        old = [r for r in old if r.get("sample") != "yes"]
    with OUT.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, FIELDS)
        w.writeheader()
        w.writerows(old + new)
    print(f"added {len(new)}; {len(old) + len(new)} rocks on the map")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
