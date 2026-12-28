// The look of the 3D city: a clean scale model, not a street atlas. Data: OpenStreetMap through OpenFreeMap's vector tiles.
// Drawn at half scale (see GLK in app.js), so widths and text here are twice what shows on screen.
const cityStyle = dark => {
  const P = dark ? { land: '#1a1f24', green: '#22332a', water: '#16404f', bank: '#2a5b6b', road: '#2f373f', main: '#46515b', b: ['#333c45', '#42505c', '#5d7080'], name: '#aeb8c1', halo: '#1a1f24', sky: '#10151a', fog: '#1a1f24' }
    : { land: '#e3e9e4', green: '#b9d8a8', water: '#74b9d0', bank: '#a9d6e3', road: '#f6f8f6', main: '#ffffff', b: ['#fdfcf8', '#f3efe6', '#ecd9a8'], name: '#4d5a55', halo: '#f3f6f3', sky: '#a9d3e4', fog: '#e3e9e4' };
  const src = { source: 'openmaptiles' }, z = (...s) => ['interpolate', ['exponential', 1.5], ['zoom'], ...s], cls = (...c) => ['match', ['get', 'class'], c, true, false];
  const h = ['max', 5, ['coalesce', ['get', 'render_height'], 7]], b0 = ['coalesce', ['get', 'render_min_height'], 0];
  const grow = v => ['interpolate', ['linear'], ['zoom'], 13, 0, 13.6, ['*', v, 3.2], 15, ['*', v, 2], 17, ['*', v, 1.25]]; // taller when seen from far, close to true size near by
  const road = (id, c, col, w, min) => ({ id, type: 'line', ...src, 'source-layer': 'transportation', minzoom: min, filter: ['all', cls(...c), ['!=', ['get', 'brunnel'], 'tunnel']], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': col, 'line-width': w } });
  const words = { 'text-font': ['Noto Sans Regular'], 'text-field': ['coalesce', ['get', 'name:latin'], ['get', 'name']] };
  return { version: 8, glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf', sources: { openmaptiles: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
    light: { anchor: 'viewport', position: [1.3, 320, 42], intensity: dark ? .28 : .34, color: dark ? '#dbe9ff' : '#fff6e0' },
    sky: { 'sky-color': P.sky, 'horizon-color': P.fog, 'fog-color': P.fog, 'fog-ground-blend': .55, 'horizon-fog-blend': .7, 'sky-horizon-blend': .8, 'atmosphere-blend': 0 },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': P.land } },
      { id: 'wood', type: 'fill', ...src, 'source-layer': 'landcover', filter: cls('grass', 'wood', 'farmland', 'wetland'), paint: { 'fill-color': P.green, 'fill-opacity': ['match', ['get', 'class'], 'farmland', .35, 'wetland', .5, .9] } },
      { id: 'park', type: 'fill', ...src, 'source-layer': 'park', paint: { 'fill-color': P.green } },
      { id: 'pitch', type: 'fill', ...src, 'source-layer': 'landuse', filter: cls('pitch', 'cemetery', 'stadium', 'track'), paint: { 'fill-color': P.green } },
      { id: 'stream', type: 'line', ...src, 'source-layer': 'waterway', paint: { 'line-color': P.water, 'line-width': z(11, 1.5, 16, 12) } },
      { id: 'bank', type: 'line', ...src, 'source-layer': 'water', paint: { 'line-color': P.bank, 'line-width': z(11, 2, 16, 14) } },
      { id: 'water', type: 'fill', ...src, 'source-layer': 'water', paint: { 'fill-color': P.water } },
      road('lane', ['minor', 'service', 'track', 'path'], P.road, z(13, .8, 15, 5, 18, 40), 13.4),
      road('street', ['secondary', 'tertiary'], P.main, z(11, 1.2, 14, 6, 18, 60), 11),
      road('avenue', ['motorway', 'trunk', 'primary'], P.main, z(9, 1.2, 12, 4, 14, 10, 18, 84), 9),
      { id: 'b3d', type: 'fill-extrusion', ...src, 'source-layer': 'building', minzoom: 13, filter: ['!=', ['get', 'hide_3d'], true], paint: { 'fill-extrusion-color': ['interpolate', ['linear'], h, 5, P.b[0], 25, P.b[1], 90, P.b[2]], 'fill-extrusion-height': grow(h), 'fill-extrusion-base': grow(b0), 'fill-extrusion-opacity': 1, 'fill-extrusion-vertical-gradient': true } },
      { id: 'street_name', type: 'symbol', ...src, 'source-layer': 'transportation_name', minzoom: 15.6, filter: cls('motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor'), layout: { ...words, 'symbol-placement': 'line', 'text-size': 23 }, paint: { 'text-color': P.name, 'text-halo-color': P.halo, 'text-halo-width': 3 } },
      { id: 'poi_name', type: 'symbol', ...src, 'source-layer': 'poi', minzoom: 15.5, layout: { ...words, 'text-size': 23, visibility: 'none' }, paint: { 'text-color': P.name, 'text-halo-color': P.halo, 'text-halo-width': 3 } } // shown only while placing stops
    ] };
};
