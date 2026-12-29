# Rock collection map

An interactive web map of where each rock in the collection comes from. It is a static page with no build step.

## Add rocks

Add a row to `rocks.csv` and commit it.

```csv
name,type,place,lat,lon,radius_m,acquired,notes,photo,sample
Vesicular basalt,igneous,"Example Quarry, FL",29.0000,-82.0000,500,Collected 2025,Olivine visible,photos/basalt.jpg,
```

- `type`: igneous, sedimentary, metamorphic, mineral, fossil or other; leave blank if not identified yet (shows as Unsorted)
- `lat`, `lon`: your best estimate, in decimal degrees. The pin goes exactly there.
- `radius_m`: how far off that could be, in meters. The map draws a circle this size around the pin. Blank means 500.
- `photo`: optional, a file in `photos/`
- `sample`: leave blank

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
