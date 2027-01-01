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

## Terrain

The page downloads open elevation tiles for the area in view and shades them in the browser, so it stays sharp when you zoom in. If those tiles cannot load, it falls back to the picture in `data/relief/`. River and region names come from `data/physical.json`.

## Credits

Elevation: [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) by Tilezen. See its [required attributions](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).

Relief, rivers, lakes and region names: Natural Earth (public domain).

Coastlines: Natural Earth, through `world-atlas`. Map code: D3.

## Geological atlas features

The page also includes an interactive atlas layer:

- **Specimen exhibits** open a focused record with the collection notes, coordinates, location uncertainty, available photo, and a regional geological-context lookup from [Macrostrat](https://macrostrat.org/). Macrostrat results describe mapped geology at the pin; they are not laboratory identifications of the specimen.
- **3D specimen study** provides an illustrative, rotatable procedural rock model when no specimen photograph is available. It is not a scan or a measured reconstruction. Add a real photo in the `photo` CSV column to show that instead.
- **Compare** puts two collection records side by side, including classification, location, notes, and coordinate uncertainty.
- **3D Earth** plots the collection localities on a rotatable globe.
- **Geology layer** looks up mapped geological units and approximate ages for collection localities.
- **Tectonic boundaries** adds global plate-boundary traces to the 3D Earth view.

These additions remain static-site features: no server or build step is required. Globe rendering and external geological lookups require an internet connection and may be unavailable if a third-party service is down or blocks the request. The existing relief map and collection list remain available independently.
