# Jabo Kolkata

A free trip planner and moving map for public transport in Kolkata: bus, minibus, metro, local train, ferry, tram and auto. It is a proof of concept, not an official service.

Everything runs in the browser. There is no server of its own, no account and no paid key. Two free public services add to the map when online: OpenFreeMap vector tiles for streets and 3D buildings and the FOSSGIS routing server (road lines for the bus trip on screen, at most one request a second). OpenFreeMap has no request limit; the routing server is for light use only, so a busy app would need its own. Building heights come from OpenStreetMap and many in Kolkata are not mapped, so most blocks show a default height. `docs/vendor` holds MapLibre GL JS 5.24.2 with its licence.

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
- `docs/landmarks.js`: 3D shapes of Howrah Bridge, Vidyasagar Setu, Victoria Memorial and Shaheed Minar, simplified from their published sizes
- `docs/sw.js`: offline copy
- `docs/network.json`, `docs/places.json`: route and place data
- `data/stop_fixes.csv`: hand-checked stop positions, applied by the build
- `scripts/build_data.py`: rebuilds those two files from the source dataset

`python3 tests/phone_check.py` runs the app at phone size in Chrome, including offline (its first lines say how).

When you change a file in `docs`, raise the version number in both `docs/sw.js` (`jabo-v24`) and the script tags in `docs/index.html` (`?v=24`). A test checks that they agree.

## Road names

The roads a bus ride follows come from the FOSSGIS routing service (OpenStreetMap data), asked for when a trip is opened. They are the likely roads between the stops, not a published route.

## Approximate stops

Tested on 45 stops with known positions: a stop placed halfway between its neighbours is typically 0.55 km out, and one in five is more than 1 km out. Placing it on the road between them instead is no better in practice (0.52 km), so that is not done. A person at the stop is the fix: "I am at this stop now" in the app.

## Names on the map

`docs/labels.js` holds the famous places, the kinds with their icons and colours, and how other sources map to them. Names come from that list, from `docs/places.json` (offline too) and, when zoomed in, from OpenStreetMap points in the street map. Stations always win the space.

## Not used

No Kolkata bus operator publishes timings or stop positions as open data. The Kolkata bus feed in reclaimchennai/India_GTFS comes from the Chalo app and states no licence, so nothing from it is included here.

## When a timetable changes

Edit `docs/service.json`. Each notice has a line, dates, a message in English and Bengali, and optionally the first and last departure from each end. The app reads it at every start, so no rebuild or version change is needed. Give an `end` date when one is known, and update `checked`.

## GPS

The app asks before using the phone's location. The position is used on the phone only: it is never sent anywhere or stored. "Start trip" follows the chosen trip while the app is open and warns before the stop where you get off. It cannot run with the screen off, and GPS does not work in underground metro sections.

### Learning real bus times

When a followed trip includes a bus or auto ride, the app notes how long it took between stops. The phone uses that to correct its own estimates for that route. The person can also send it as a GitHub issue: route, stops, minutes, weekday and hour, never the GPS track.

## How far to trust it

- Metro: Blue, Green, Purple and Yellow Line trains from the official timetable, one by one (`data/metro_trains.json`). Times at stations in the middle can be a minute or two out. Orange Line: official hours and intervals.
- Local trains: community copy of the timetable, not checked against the railway's own.
- Buses: 131 of 605 routes match WBTC's list. The rest are community-made. No timings are published, so bus and auto times are estimates: straight distance between stops, times 1.45 for the road (from a small sample of city routes), at 15 km/h for buses and 18 km/h for autos.
- Stops: about half the bus stops had no position in the source. Some are matched by hand, read off road crossings on the street map, or set from the post office of the same name (`data/stop_fixes.csv` says which). The rest are placed from their neighbours on each route. 1120 of 2,457 are marked approximate in the app. Where one name means two far-apart places, such as Ramnagar, the build splits it.
- Fares: rough.
- Bengali: screens are fully translated. About 280 of the busiest stops and stations have Bengali names; the rest show in English. The wording needs a check by a native speaker.

## Fixing a stop

In the app, open "Bus number or stop", then "Place stops". Drag the map until the pin is on the stop, and send the result as a GitHub issue. To accept a report, add its lines to `data/stop_fixes.csv` with basis `local` and rebuild.

Positions sent this way must be your own knowledge, or read off the OpenStreetMap map shown in the app. Do not copy them from Google Maps.

## Licence and credits

The data in `docs/network.json` and `docs/places.json` is adapted from [calcutta-transport](https://github.com/arkodeepg/calcutta-transport), © OpenStreetMap contributors and the sources in [DATA-CREDITS.md](DATA-CREDITS.md). Some stop positions come from the All India Pincode Directory (Department of Posts, data.gov.in, Government Open Data License - India). The data is under the [Open Database License 1.0](LICENSE-DATA), and adapted versions must stay under it.

No licence has been chosen for the code yet.
