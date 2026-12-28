# Jabo Kolkata

A free trip planner and moving map for public transport in Kolkata: bus, minibus, metro, local train, ferry, tram and auto. It is a proof of concept, not an official service.

Everything runs in the browser. There is no server, no account and no paid key.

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
- `scripts/build_data.py`: rebuilds those two files from the source dataset

When you change a file in `docs`, raise the version name at the top of `docs/sw.js`.

## How far to trust it

- Metro: official hours and intervals.
- Local trains: community copy of the timetable, not checked against the railway's own.
- Buses: 131 of 605 routes match WBTC's list. The rest are community-made. No timings are published, so bus and auto times are estimates from distance.
- Stops: 1,185 bus stops had no position in the source and 8 more looked wrong. They are placed from their neighbours on each route and marked approximate.
- Fares: rough.
- Bengali: screens are fully translated. About 280 of the busiest stops and stations have Bengali names; the rest show in English. The wording needs a check by a native speaker.

## Licence and credits

The data in `docs/network.json` and `docs/places.json` is adapted from [calcutta-transport](https://github.com/arkodeepg/calcutta-transport), © OpenStreetMap contributors and the sources in [DATA-CREDITS.md](DATA-CREDITS.md). It is under the [Open Database License 1.0](LICENSE-DATA), and adapted versions must stay under it.

No licence has been chosen for the code yet.
