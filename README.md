# Rock collection map

An interactive web map of where each rock in the collection comes from. It is a static page with no build step.

## Add rocks

1. Put your list in `private/my_rocks.csv`. Git ignores that folder, so exact coordinates stay off GitHub.
2. Run `python3 add_rocks.py private/my_rocks.csv`.
3. Commit the updated `rocks.csv`.

```csv
name,type,place,lat,lon,precision,acquired,notes,photo
Vesicular basalt,igneous,"Example Quarry, FL",29.0000,-82.0000,site,Collected 2025,Olivine visible,photos/basalt.jpg
```

- `type`: igneous, sedimentary, metamorphic, mineral, fossil or other; leave blank if not identified yet (shows as Unsorted)
- `precision`: `site` for exact coordinates, which are shifted 250–750 m in a random direction to allow for inaccuracy in the recorded spot; `area` for a town or region center, which is kept as given and drawn as a ring
- `photo`: optional, a file in `photos/`

Coordinates typed straight into `rocks.csv` are published as they are, without the shift.

## View it locally

Run `python3 -m http.server`, then open http://localhost:8000.

## Host it

In the repository, open Settings, then Pages, and deploy from the `main` branch root.

## Map styles

The Political and Physical buttons switch the background. Physical downloads open elevation tiles for the area in view and shades them in the browser, so it stays sharp when you zoom in. If those tiles cannot load, it falls back to the picture in `data/relief/`. River and region names come from `data/physical.json`.

## Credits

Elevation: [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) by Tilezen. See its [required attributions](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).

Relief, rivers, lakes and region names: Natural Earth (public domain).

Outlines: Natural Earth, through `world-atlas`, and US Census Bureau, through `us-atlas`. Map code: D3.
