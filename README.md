# Jabo Kolkata

A free trip planner and moving map for public transport in Kolkata: bus, minibus, metro, local train, ferry, tram and auto. It is a proof of concept, not an official service.

Everything runs in the browser. There is no server of its own, no account and no paid key. Two free public services add to the map when online: OpenStreetMap tiles (only when streets are switched on) and the FOSSGIS routing server (road lines for the bus trip on screen, at most one request a second). Both are for light use, so a busy app would need its own.

## Run it

```
python3 -m http.server --directory docs
```

Then open http://localhost:8000. The `docs` folder is the whole site, so GitHub Pages can serve it as it is.

## Test it

```
node --test
```

## What is where

- `docs/router.js`: trip search, place search, fares
- `docs/app.js`: screens and the map
- `docs/bn.js`: Bengali screen text and place names
- `docs/sw.js`: offline copy
- `docs/network.json`, `docs/places.json`: route and place data
- `data/stop_fixes.csv`: hand-checked stop positions, applied by the build
- `scripts/build_data.py`: rebuilds those two files from the source dataset

When you change a file in `docs`, raise the version number in both `docs/sw.js` (`jabo-v5`) and the script tags in `docs/index.html` (`?v=5`). A test checks that they agree.

## How far to trust it

- Metro: official hours and intervals.
- Local trains: community copy of the timetable, not checked against the railway's own.
- Buses: 131 of 605 routes match WBTC's list. The rest are community-made. No timings are published, so bus and auto times are estimates: straight distance between stops, times 1.45 for the road (from a small sample of city routes), at 15 km/h for buses and 18 km/h for autos.
- Stops: 1,185 bus stops had no position in the source and 8 more looked wrong. 69 have since been matched by hand. The rest are placed from their neighbours on each route; 1,073 are marked approximate in the app.
- Fares: rough.
- Bengali: screens are fully translated. About 280 of the busiest stops and stations have Bengali names; the rest show in English. The wording needs a check by a native speaker.

## Fixing a stop

In the app, open "Bus number or stop", then "Place stops". Drag the map until the pin is on the stop, and send the result as a GitHub issue. To accept a report, add its lines to `data/stop_fixes.csv` with basis `local` and rebuild.

Positions sent this way must be your own knowledge, or read off the OpenStreetMap map shown in the app. Do not copy them from Google Maps.

## Licence and credits

The data in `docs/network.json` and `docs/places.json` is adapted from [calcutta-transport](https://github.com/arkodeepg/calcutta-transport), © OpenStreetMap contributors and the sources in [DATA-CREDITS.md](DATA-CREDITS.md). It is under the [Open Database License 1.0](LICENSE-DATA), and adapted versions must stay under it.

No licence has been chosen for the code yet.
