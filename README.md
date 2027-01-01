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

Tectonic plate boundaries: Bird (2003), [PB2002](https://github.com/fraxen/tectonicplates), by Hugo Ahlenius and Peter Bird, under the Open Data Commons Attribution License. Globe: globe.gl. Mapped geology: [Macrostrat](https://macrostrat.org/).

## 2D and 3D

The toolbar on the map works the same in both views:

- **Specimens** opens the catalogue. Each rock's exhibit shows its notes, coordinates, accuracy and photo, plus the mapped geology at the pin from Macrostrat. That describes the area, not the specimen. Rocks without a photo get an illustrative 3D model, not a scan.
- **Plates** draws tectonic plate boundaries.
- **2D** and **3D** switch between the flat map and the globe, and keep your place, selection, search and filters.

`index.html` owns the rocks, filters, pins, accuracy circles, terrain tiles, zoom buttons and credit. It shares them as `window.RocksMap`. The globe in `atlas.js` is a second backdrop for the same pins: it supplies the same functions as `RocksMap.flat` (`place`, `reach`, `ring`, `fit`, `home`, `fly`, `area`, `zoomBy`, `size`). Add a feature there once and both views get it.

Rocks with identical coordinates fan out around their shared spot when you zoom in, so each can be opened.

Region names, rivers and coastlines are drawn on the flat map only.
